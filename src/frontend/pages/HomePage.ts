import { PageModule, PageContext } from './types.js';
import { MainStoryPage } from './GradeFunnelPage.js';
import { AbTestService } from '../modules/ab-test/ab-test-service.js';

/**
 * 메인 홈(/) — 이야기 웹툰 한 편에서 결제까지 한 줄로 이어지는 입구
 */
export const HomePage: PageModule = {
  id: 'home',
  render(ctx: PageContext): string {
    AbTestService.trackEvent('visit');
    return MainStoryPage.render(ctx);
  },
  onMount(container: HTMLElement, ctx: PageContext): void {
    MainStoryPage.onMount?.(container, ctx);
  },
  onDestroy(): void {
    MainStoryPage.onDestroy?.();
  },
};
