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

type PartKey =
  | 'part1'
  | 'part2'
  | 'part3'
  | 'part4'
  | 'y27_part1'
  | 'y27_part2'
  | 'y27_part3'
  | 'y27_part4';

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

interface FreeFactMemoPayload {
  userName: string;
  gender: 'female' | 'male';
  fourPillarsText: string;
  dayPillar: string;
  primarySinsalName: string;
  primarySinsalLocationKor: string;
  naturalMaPhrase: string;
  dipMonthText: string;
  dipReason: string;
  strengthHeadline: string;
}

interface GeneratePayload {
  action: 'health' | 'generate_part' | 'generate_all' | 'generate_all_2027' | 'free_fact_memo' | 'free_webtoon_script';
  token?: string;
  part?: PartKey;
  fact?: SajuFactSummary;
  memoFact?: FreeFactMemoPayload;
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
      '### 3. 이 원국 등급을 만드는 결정적 강점 3가지',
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
    y27_part1: [
      '작성 주제: [2027 정미년(丁未年) 신년 총운 심층 첨삭 — 정화(丁火)·미토(未土)가 원국 4주 8자에 일으키는 화학 반응]',
      '포함할 소제목 4개:',
      '### 1. 2027년 정미년(丁未年) 천간 정화와 지지 미토가 내 일주에 던지는 핵심 화두',
      '### 2. 원국 지지와의 합·충·형·파·해 및 지장간 개고(開庫) 작용 정밀 해독',
      '### 3. 2026년 병오년의 흐름에서 2027년 정미년으로 넘어갈 때 반드시 바꿔야 할 태도',
      '### 4. 부족한 오행(용신)을 지렛대 삼아 2027년 판의 주도권을 쥐는 전략',
    ].join('\n'),
    y27_part2: [
      '작성 주제: [2027 정미년(丁未年) 재물 금고 & 직장·이직·사업 승부처 심층 첨삭]',
      '포함할 소제목 4개:',
      '### 1. 2027년 돈이 모이는 실질적 수익 통로와 현금 흐름 증식 전략',
      '### 2. 정미년에 특히 경계해야 할 손재수 함정과 투자·계약 방어 원칙',
      '### 3. 직장 내 승진·보직 변화 vs 이직·독립·사업 확장의 최적 판단 기준',
      '### 4. 내 몸값과 성과를 가장 비싸게 인정받는 협상 및 문서화 비책',
    ].join('\n'),
    y27_part3: [
      '작성 주제: [2027 정미년(丁未年) 연애·결혼·배우자궁 기류와 결정적 귀인 식별법]',
      '포함할 소제목 4개:',
      '### 1. 2027년 일지(배우자궁)와 미토(未土)가 만드는 사랑과 관계의 온도 변화',
      '### 2. 솔로·연애 중·기혼 상황별 2027년 인연운 극대화 및 갈등 예방법',
      '### 3. 2027년 나에게 기회와 돈을 연결해 줄 결정적 귀인의 성향과 만나는 무대',
      '### 4. 정미년에 내 에너지와 평판을 갉아먹는 피해야 할 인연의 신호',
    ].join('\n'),
    y27_part4: [
      '작성 주제: [2027 정미년(丁未年) 상·하반기 결정적 타이밍 & 마(魔) 액운 차단 개운 비책]',
      '포함할 소제목 4개:',
      '### 1. 상반기(인묘진·사오미 절기)에 씨앗을 심고 치고 나가야 할 승부 포인트',
      '### 2. 하반기(신유술·해자축 절기)에 수확을 확정 짓고 리스크를 잠그는 법',
      '### 3. 정미년 화·조토(火·燥土) 과열과 원국 주의 신호를 식혀주는 건강·멘탈 방비책',
      '### 4. 마보살이 의뢰인께 당부하는 2027년 3대 수호 계명',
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

    if (payload.action === 'free_webtoon_script') {
      const mf = payload.memoFact;
      if (!mf) {
        return jsonResponse({ ok: false, error: 'memoFact payload is required' }, 400);
      }
      const scriptSys = [
        '당신은 청담동에서 성공한 30대 초중반 여성 사주 마스터 "청담 마보살 언니"입니다.',
        '말투 규칙(절대 준수):',
        '- 아끼는 동생한테 커피잔 앞에 두고 솔직하게 말해주는 세련된 친언니 반말톤만 쓰세요. 존댓말(~요, ~습니다, ~세요, ~님) 절대 금지! 이름만 부르거나 "너"를 자연스럽게 쓰세요.',
        '- 거친 욕설/막말 금지. 시크하지만 따뜻하고 내 편인 언니 느낌("잠깐 앉아봐.", "맞지?", "여기 딱 걸리네.", "이 달엔 무조건 멈춰.", "걱정 마, 내가 다 챙겨놨어.").',
        '- 연도와 월은 반드시 아라비아 숫자로 쓰세요 (예: "2027년 2월" O, "이천이십칠년 이월" X).',
        '- 마크다운(**), 이모지 금지. 각 말풍선은 18~46자 내외로 짧고 리듬감 있게 쓰세요.',
        '출력 형식: 반드시 아래 순수 JSON 객체 하나만 출력하세요 (코드블록 백틱 없이).',
        '{"cuts": [[3줄],[3줄],[3줄],[3줄],[3줄]], "memoLines": [4줄]}',
        '- cuts[0] (제1장 · 만남/위로): "네 탓이 아니야" 관점으로, 겉과 속이 다른 이 사람의 지친 속마음을 따뜻하게 직격',
        '- cuts[1] (제2장 · 나는 어떤 사람인가): 일주의 타고난 강점과 그릇을 인정하며 "원래 괜찮은 사람인데 안 맞는 방식으로 싸웠을 뿐"이라고 풀어주기',
        '- cuts[2] (제3장 · 왜 막혔는가): 원국 [위치]의 [신살] 때문에 현실에서 돈·기회가 어떻게 새고 막히는지 생생하게 짚기',
        '- cuts[3] (제4장 · 세 가지 길 & 2027 방비월): 운명은 선택으로 바꾼다며, 2027년 최대 방비월에 계약·지출·투자 무조건 멈추라고 단호하게 경고',
        '- cuts[4] (제5장 · 아직 끝나지 않았다): "넌 네가 생각한 것보다 훨씬 괜찮은 사람이야"라는 희망 여운 + 나머지 11개월과 해법을 아래에 챙겨놨다고 안심시키기',
        '- memoLines (4줄 팩트 메모): 위 원국 기반 청담 언니의 핵심 4줄 팩트 메모 (반말톤)',
      ].join('\n');

      const scriptPrompt = [
        `이름: ${mf.userName} (${mf.gender === 'female' ? '여성' : '남성'})`,
        `4주 8자: ${mf.fourPillarsText} (일주: ${mf.dayPillar})`,
        `타고난 강점: ${mf.strengthHeadline}`,
        `검출된 핵심 신살: ${mf.primarySinsalName} (위치: ${mf.primarySinsalLocationKor})`,
        `막힘 상황: ${mf.naturalMaPhrase}`,
        `2027년 최대 방비월: ${mf.dipMonthText} (${mf.dipReason})`,
        '위 실제 원국 데이터만 근거로 JSON을 출력하세요.',
      ].join('\n');

      const result = await callModelWithFallbackLoop(apiKey, scriptSys, scriptPrompt);
      if (!result.ok) {
        return jsonResponse({
          ok: false,
          fallbackRequired: true,
          reason: 'ALL_MODELS_EXHAUSTED',
          attempts: result.attempts,
        });
      }

      try {
        const cleaned = result.text
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        const jsonStart = cleaned.indexOf('{');
        const jsonEnd = cleaned.lastIndexOf('}');
        const parsed = JSON.parse(
          jsonStart >= 0 && jsonEnd > jsonStart ? cleaned.slice(jsonStart, jsonEnd + 1) : cleaned
        ) as { cuts?: unknown; memoLines?: unknown };

        const rawCuts = Array.isArray(parsed.cuts) ? parsed.cuts : [];
        const cuts: string[][] = rawCuts
          .slice(0, 5)
          .map(c =>
            Array.isArray(c)
              ? c
                  .map(line => String(line || '').replace(/\*\*/g, '').replace(/^["“]|["”]$/g, '').trim())
                  .filter(Boolean)
                  .slice(0, 3)
              : []
          );
        const memoLines: string[] = Array.isArray(parsed.memoLines)
          ? parsed.memoLines
              .map(line => String(line || '').replace(/\*\*/g, '').replace(/^["“]|["”]$/g, '').trim())
              .filter(Boolean)
              .slice(0, 4)
          : [];

        if (cuts.length === 5 && cuts.every(c => c.length >= 2) && memoLines.length >= 2) {
          return jsonResponse({
            ok: true,
            cuts,
            memoLines,
            modelUsed: result.modelUsed,
          });
        }
      } catch {
        // JSON 파싱 실패 시 안전 폴백
      }

      return jsonResponse({
        ok: false,
        fallbackRequired: true,
        reason: 'INVALID_SCRIPT_JSON',
        modelUsed: result.modelUsed,
      });
    }

    if (payload.action === 'free_fact_memo') {
      const mf = payload.memoFact;
      if (!mf) {
        return jsonResponse({ ok: false, error: 'memoFact payload is required' }, 400);
      }
      const memoSys = [
        '당신은 청담동에서 성공한 30대 초중반 여성 사주 마스터 "청담 마보살 언니"입니다.',
        '말투 규칙: 딱딱한 보고서/설명문 절대 금지. 솔직하고 직설적이지만 결국 내 편인 친근한 해요체("맞죠?", "여기 딱 걸려요.", "무조건 멈추세요.")로 쓰세요.',
        '출력 형식: 반드시 정확히 4줄만 줄바꿈으로 출력하세요. 번호(1., -)나 마크다운(**), 이모지 금지. 각 줄은 32~60자 내외로 짧고 강렬하게 쓰세요.',
        '1줄: 겉과 속이 다른 이 사람의 현실 심리·돈 습관을 소름 돋게 짚는 질문형 문장',
        '2줄: 원국 일주와 검출된 신살이 현실에서 돈·기회를 어떻게 새게 만드는지 한 줄 팩트',
        '3줄: 2027년 최대 방비월에 절대 하면 안 되는 구체적 행동 경고 한 줄',
        '4줄: 겁주지 않고 "구멍만 막으면 되는 사주"라며 든든하게 내 편 들어주는 마무리 한 줄',
      ].join('\n');
      const memoPrompt = [
        `이름: ${mf.userName} (${mf.gender === 'female' ? '여성' : '남성'})`,
        `4주 8자: ${mf.fourPillarsText} (일주: ${mf.dayPillar})`,
        `타고난 강점: ${mf.strengthHeadline}`,
        `검출된 핵심 신살: ${mf.primarySinsalName} (위치: ${mf.primarySinsalLocationKor})`,
        `막힘 상황: ${mf.naturalMaPhrase}`,
        `2027년 최대 방비월: ${mf.dipMonthText} (${mf.dipReason})`,
        '위 원국 데이터만 근거로 청담 마보살 언니의 4줄 팩트 메모를 작성해 주세요.',
      ].join('\n');

      const result = await callModelWithFallbackLoop(apiKey, memoSys, memoPrompt);
      if (!result.ok) {
        return jsonResponse({
          ok: false,
          fallbackRequired: true,
          reason: 'ALL_MODELS_EXHAUSTED',
          attempts: result.attempts,
        });
      }
      const lines = result.text
        .split('\n')
        .map(s => s.replace(/^[-•*\d.\s]+/, '').replace(/\*\*/g, '').trim())
        .filter(Boolean)
        .slice(0, 4);

      return jsonResponse({
        ok: lines.length >= 2,
        lines,
        modelUsed: result.modelUsed,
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
        : payload.action === 'generate_all_2027'
          ? ['y27_part1', 'y27_part2', 'y27_part3', 'y27_part4']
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
