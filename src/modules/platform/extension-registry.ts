/**
 * Phase 50 Post-Calibration: 마보살 확장 플랫폼 아키텍처 (Extension Registry)
 * 
 * 기존 사주/살진단 엔진을 독립 보존하면서
 * 향후 궁합, 작명, 택일, 부적/처방, 상담(전문가/AI) 모듈을
 * 동적으로 추가/제거해도 코어 엔진이 손상되지 않는 플러그인 아키텍처.
 */

import { gunghapEngine, type PersonBirthInput } from '../chemistry/gunghap-engine.js';
import { pickPurposeDays, type TaekilPerson } from '../taekil/index.js';

export type ServiceDomainType =
  | 'saju_core'         // 사주 코어
  | 'sal_diagnosis'     // 살진단 엔진
  | 'gunghap_couple'    // 커플/연인 궁합
  | 'gunghap_marriage'  // 부부 궁합
  | 'gunghap_family'    // 자녀/부모 궁합
  | 'gunghap_business'  // 사업/동업 파트너 궁합
  | 'naming_person'     // 개인 작명/개명
  | 'naming_brand'      // 상호/브랜드명 작명
  | 'taekil_move'       // 이사 택일
  | 'taekil_business'   // 개업 택일
  | 'taekil_marriage'   // 결혼 택일
  | 'digital_remedy'    // 디지털 처방 및 보완
  | 'talisman_remedy'   // 부적/처방 물상대체
  | 'expert_consult'    // 1:1 역학 전문가 상담
  | 'ai_consultation';  // 심층 대화형 AI 상담

export interface ExtensionModule<TInput = any, TOutput = any> {
  id: string;
  domain: ServiceDomainType;
  version: string;
  name: string;
  description: string;
  isAvailable: boolean;
  execute: (input: TInput) => Promise<TOutput> | TOutput;
}

export class ExtensionRegistry {
  private modules = new Map<string, ExtensionModule>();

  public registerModule(mod: ExtensionModule): void {
    this.modules.set(mod.id, mod);
  }

  public unregisterModule(moduleId: string): boolean {
    return this.modules.delete(moduleId);
  }

  public getModule<TInput, TOutput>(moduleId: string): ExtensionModule<TInput, TOutput> | undefined {
    return this.modules.get(moduleId) as ExtensionModule<TInput, TOutput> | undefined;
  }

  public listAvailableDomains(): ServiceDomainType[] {
    return Array.from(this.modules.values())
      .filter(m => m.isAvailable)
      .map(m => m.domain);
  }

  public executeExtension<TInput, TOutput>(moduleId: string, input: TInput): Promise<TOutput> | TOutput {
    const mod = this.modules.get(moduleId);
    if (!mod) {
      throw new Error(`등록되지 않은 확장 모듈입니다: ${moduleId}`);
    }
    if (!mod.isAvailable) {
      throw new Error(`현재 비활성화된 확장 모듈입니다: ${moduleId}`);
    }
    return mod.execute(input);
  }
}

export const extensionRegistry = new ExtensionRegistry();

// 등록하는 모듈은 진짜 엔진만 잇는다. 견본 값을 돌려주는 모듈을 두지 않는다
extensionRegistry.registerModule({
  id: 'ext_gunghap_couple',
  domain: 'gunghap_couple',
  version: '2.0.0',
  name: '연인 궁합 모듈',
  description: '두 사람의 다섯 자리를 보고 돕는 자리와 부딪히는 자리를 센다',
  isAvailable: true,
  execute: (input: { person1: PersonBirthInput; person2: PersonBirthInput }) => gunghapEngine.calculate(input.person1, input.person2),
});

extensionRegistry.registerModule({
  id: 'ext_taekil_move',
  domain: 'taekil_move',
  version: '2.0.0',
  name: '이사 택일 모듈',
  description: '손 없는 날 가운데 내 사주에 맞는 날',
  isAvailable: true,
  execute: (input: { year: number; person: TaekilPerson }) => pickPurposeDays(input.year, 'moving', input.person),
});
