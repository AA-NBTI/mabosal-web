import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/**
 * 무료 일일 한도(RPD 500+ ~ 대용량) 우선 다중 모델 폴백 루프 체인
 * - 429(할당량 소진) / 503(혼잡) / 500 발생 시 다음 모델로 자동 전환
 * - 환경변수 GEMINI_MODEL_CHAIN="model1,model2,..." 으로 순서 커스텀 가능
 */
const DEFAULT_MODEL_CHAIN = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash-lite',
  'gemma-4-31b-it',
  'gemma-4-26b-a4b-it',
  'gemini-2.5-flash',
];

type PartKey = 'part1' | 'part2' | 'part3' | 'part4';

interface SajuFactSummary {
  userName: string;
  gender: 'female' | 'male';
  birthDate: string;
  birthTime: string | null;
  dayPillar: string;
  fourPillarsText: string;
  dayElementKor: string;
  strongestElementKor: string;
  weakestElementKor: string;
  strengthLabel: string;
  gradeCode: string;
  gradeTitle: string;
  topPercent: number;
  dominantMaName: string;
  cautionMaName: string;
  nobleActivated: boolean;
}

interface GeneratePayload {
  action: 'health' | 'generate_part' | 'generate_all';
  token?: string;
  part?: PartKey;
  fact?: SajuFactSummary;
}

interface ModelAttempt {
  model: string;
  status: number | string;
  ok: boolean;
  ms: number;
  error?: string;
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function getModelChain(): string[] {
  const custom = Deno.env.get('GEMINI_MODEL_CHAIN')?.trim();
  if (!custom) return DEFAULT_MODEL_CHAIN;
  const list = custom
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  return list.length > 0 ? list : DEFAULT_MODEL_CHAIN;
}

function buildSystemInstruction(): string {
  return [
    '당신은 정통 명리학 대가 "마보살"입니다.',
    '반드시 제공된 만세력 원국(4주 8자, 일간, 오행, 신강/신약, 마기 신호) Fact JSON만을 근거로 해석하며, 사주팔자 글자를 임의로 바꾸거나 지어내지 마세요.',
    '서술 원칙:',
    '1. 각 소제목마다 정통 명리학 용어(일주, 오행, 십성, 합·충, 마기 신호)를 먼저 근거로 제시한 뒤, 누구나 공감할 수 있는 생생한 일상 한국어(경어체)로 깊이 있게 풀이하세요.',
    '2. 공포 조장이나 단정적 불행 예언을 금지하고, 반드시 현실적인 행동 전략과 방비 처방을 함께 제시하세요.',
    '3. Markdown 소제목(###)과 문단으로 가독성 높게 작성하고, 최소 1,800자 이상 풍부하게 서술하세요.',
  ].join('\n');
}

function buildPartPrompt(part: PartKey, fact: SajuFactSummary): string {
  const baseFact = [
    `[의뢰인 만세력 Fact JSON]`,
    `- 성명: ${fact.userName} (${fact.gender === 'female' ? '여성·坤命' : '남성·乾命'})`,
    `- 생년월일시: ${fact.birthDate} ${fact.birthTime || '시간 미상'}`,
    `- 사주 원국: ${fact.fourPillarsText} (일주: ${fact.dayPillar})`,
    `- 일간 오행: ${fact.dayElementKor} / 신강·신약: ${fact.strengthLabel}`,
    `- 주도 오행: ${fact.strongestElementKor} / 보완 필요 오행: ${fact.weakestElementKor}`,
    `- 희소성 등급: ${fact.gradeCode} · ${fact.gradeTitle} (상위 ${fact.topPercent}%)`,
    `- 대표 활성 신호: ${fact.dominantMaName}`,
    `- 주의·과부하 신호: ${fact.cautionMaName}`,
    `- 귀인마 활성 여부: ${fact.nobleActivated ? '활성화' : '잠재'}`,
  ].join('\n');

  const partGuide: Record<PartKey, string> = {
    part1: [
      '작성 주제: [1부 · 나라는 사람 — 일간 본원, 숨은 기질, 강점과 그림자]',
      '포함할 소제목 4개:',
      '### 1. 여덟 글자가 말하는 타고난 본원과 첫인상',
      '### 2. 남들은 모르는 내면의 기준과 자존심의 구조',
      '### 3. 상위 희소성 등급을 만드는 결정적 강점 3가지',
      '### 4. 스스로를 지치게 만드는 그림자 패턴과 다스리는 법',
    ].join('\n'),
    part2: [
      '작성 주제: [2부 · 돈과 일, 사업의 그릇 — 재물 구조와 커리어 승부처]',
      '포함할 소제목 4개:',
      '### 1. 타고난 재물 그릇과 돈이 모이는 고유 통로',
      '### 2. 직장·전문직·사업 중 나에게 가장 유리한 판',
      '### 3. 손재수와 재물 누수를 부르는 치명적 함정',
      '### 4. 향후 3년 자산과 커리어를 끌어올리는 현실 실행 전략',
    ].join('\n'),
    part3: [
      '작성 주제: [3부 · 인연·연애·귀인의 지도 — 나를 살리는 사람과 피해야 할 인연]',
      '포함할 소제목 4개:',
      '### 1. 연애와 인간관계에서 반복되는 끌림의 패턴',
      '### 2. 나를 성장시키고 운을 열어주는 귀인의 특징',
      '### 3. 에너지를 갉아먹는 피해야 할 인연의 신호',
      '### 4. 오래가는 깊은 인연을 지키는 소통과 거리 조절법',
    ].join('\n'),
    part4: [
      '작성 주제: [4부 · 올해 전환점과 마(魔) 방비 처방 — 시기별 전략과 개운 루틴]',
      '포함할 소제목 4개:',
      '### 1. 지금 원국을 가로막는 핵심 마(魔) 신호 정밀 해독',
      '### 2. 상반기·하반기 승부를 걸어야 할 시기와 지켜야 할 시기',
      '### 3. 부족한 오행을 채워 운의 균형을 잡는 생활 개운 처방',
      '### 4. 마보살이 전하는 30일 현실 행동 지침 5가지',
    ].join('\n'),
  };

  return `${baseFact}\n\n${partGuide[part]}\n\n위 Fact JSON을 정확히 반영해 정성스럽고 깊이 있게 작성해 주세요.`;
}

async function callModelWithFallbackLoop(
  apiKey: string,
  systemInstruction: string,
  userPrompt: string
): Promise<{ ok: boolean; text: string; modelUsed: string; attempts: ModelAttempt[] }> {
  const chain = getModelChain();
  const attempts: ModelAttempt[] = [];

  for (const model of chain) {
    const started = Date.now();
    const isGemma = model.startsWith('gemma-');
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const body = isGemma
      ? {
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemInstruction}\n\n---\n\n${userPrompt}` }],
            },
          ],
          generationConfig: {
            temperature: 0.78,
            maxOutputTokens: 4096,
          },
        }
      : {
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature: 0.78,
            maxOutputTokens: 4096,
          },
        };

    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const elapsed = Date.now() - started;

      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        attempts.push({
          model,
          status: resp.status,
          ok: false,
          ms: elapsed,
          error: errText.slice(0, 180),
        });
        // 429(할당량 소진), 503(혼잡), 500, 404 등은 즉시 다음 모델로 루프 전환
        continue;
      }

      const data = await resp.json();
      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || '')
          .join('\n')
          .trim() || '';

      if (!text) {
        attempts.push({
          model,
          status: 'EMPTY_TEXT',
          ok: false,
          ms: elapsed,
        });
        continue;
      }

      attempts.push({
        model,
        status: 200,
        ok: true,
        ms: elapsed,
      });

      return { ok: true, text, modelUsed: model, attempts };
    } catch (err) {
      attempts.push({
        model,
        status: 'NETWORK_ERROR',
        ok: false,
        ms: Date.now() - started,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { ok: false, text: '', modelUsed: '', attempts };
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const payload = (await req.json()) as GeneratePayload;
    const apiKey = Deno.env.get('GEMINI_API_KEY')?.trim() || '';
    const chain = getModelChain();

    if (payload.action === 'health') {
      return jsonResponse({
        ok: true,
        configured: Boolean(apiKey),
        modelChain: chain,
      });
    }

    if (!apiKey) {
      return jsonResponse({
        ok: false,
        fallbackRequired: true,
        reason: 'GEMINI_API_KEY_NOT_CONFIGURED',
        modelChain: chain,
      });
    }

    if (!payload.fact) {
      return jsonResponse({ ok: false, error: 'fact payload is required' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase =
      supabaseUrl && serviceRoleKey
        ? createClient(supabaseUrl, serviceRoleKey)
        : null;

    const systemInstruction = buildSystemInstruction();
    const partsToRun: PartKey[] =
      payload.action === 'generate_all'
        ? ['part1', 'part2', 'part3', 'part4']
        : [payload.part || 'part1'];

    const generatedSections: Record<string, string> = {};
    const modelsUsed: Record<string, string> = {};
    const allAttempts: Record<string, ModelAttempt[]> = {};

    for (const part of partsToRun) {
      const prompt = buildPartPrompt(part, payload.fact);
      const result = await callModelWithFallbackLoop(apiKey, systemInstruction, prompt);
      allAttempts[part] = result.attempts;

      if (result.ok) {
        generatedSections[part] = result.text;
        modelsUsed[part] = result.modelUsed;
      }
    }

    const generatedCount = Object.keys(generatedSections).length;

    // DB 스냅샷에 생성 결과 병합 저장
    if (supabase && payload.token && generatedCount > 0) {
      const { data: existing } = await supabase
        .from('destiny_report_snapshots')
        .select('llm_sections, generation_meta')
        .eq('token', payload.token)
        .maybeSingle();

      const mergedSections = {
        ...(existing?.llm_sections || {}),
        ...generatedSections,
      };
      const mergedMeta = {
        ...(existing?.generation_meta || {}),
        modelsUsed: {
          ...((existing?.generation_meta as any)?.modelsUsed || {}),
          ...modelsUsed,
        },
        lastGeneratedAt: new Date().toISOString(),
      };

      await supabase
        .from('destiny_report_snapshots')
        .update({
          llm_sections: mergedSections,
          generation_meta: mergedMeta,
          updated_at: new Date().toISOString(),
        })
        .eq('token', payload.token);
    }

    if (generatedCount === 0) {
      return jsonResponse({
        ok: false,
        fallbackRequired: true,
        reason: 'ALL_MODELS_EXHAUSTED',
        attempts: allAttempts,
      });
    }

    return jsonResponse({
      ok: true,
      sections: generatedSections,
      modelsUsed,
      attempts: allAttempts,
    });
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        fallbackRequired: true,
        error: err instanceof Error ? err.message : String(err),
      },
      500
    );
  }
});
