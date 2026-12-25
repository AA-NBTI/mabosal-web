import { PageModule, PageContext } from './types.js';
import { GradeFunnelPage } from './GradeFunnelPage.js';
import { AbTestService } from '../modules/ab-test/ab-test-service.js';

/**
 * 메인 홈(/) — 천기문식 단일 집중 사주 등급·1:1 무료 풀이 퍼널
 */
export const HomePage: PageModule = {
  id: 'home',
  render(ctx: PageContext): string {
    AbTestService.trackEvent('visit');
    return GradeFunnelPage.render(ctx);
  },
  onMount(container: HTMLElement, ctx: PageContext): void {
    GradeFunnelPage.onMount?.(container, ctx);
  },
  onDestroy(): void {
    GradeFunnelPage.onDestroy?.();
  },
};
