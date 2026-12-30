export * from './types.js';
export * from './HomePage.js';
export * from './SajuPage.js';
export * from './GradeFunnelPage.js';
export * from './MaFunnelPage.js';
export * from './StoryFunnelPage.js';
export * from './GwimunFunnelPage.js';
export * from './FortunePage.js';
export * from './CareerPage.js';
export * from './WealthPage.js';
export * from './LovePage.js';
export * from './CalendarPage.js';
export * from './StorePage.js';
export * from './SubscriptionPage.js';
export * from './StudyPage.js';
export * from './AdminPage.js';
export * from './MemberDashboardPage.js';
export * from './CartPage.js';
export * from './CheckoutPage.js';
export * from './AnalyzePage.js';
export * from './ResultPage.js';
export * from './ConsultPage.js';
export * from './EbookReaderPage.js';
export * from './DestinyReportPage.js';

import { PageModule } from './types.js';
import { HomePage } from './HomePage.js';
import { SajuPage } from './SajuPage.js';
import { GradeFunnelPage } from './GradeFunnelPage.js';
import { MaFunnelPage } from './MaFunnelPage.js';
import { StoryFunnelPage } from './StoryFunnelPage.js';
import { GwimunFunnelPage } from './GwimunFunnelPage.js';
import { FortunePage } from './FortunePage.js';
import { CareerPage } from './CareerPage.js';
import { WealthPage } from './WealthPage.js';
import { LovePage } from './LovePage.js';
import { CalendarPage } from './CalendarPage.js';
import { StorePage } from './StorePage.js';
import { SubscriptionPage } from './SubscriptionPage.js';
import { StudyPage } from './StudyPage.js';
import { AdminPage } from './AdminPage.js';
import { MemberDashboardPage } from './MemberDashboardPage.js';
import { CartPage } from './CartPage.js';
import { CheckoutPage } from './CheckoutPage.js';
import { AnalyzePage } from './AnalyzePage.js';
import { ResultPage } from './ResultPage.js';
import { ConsultPage } from './ConsultPage.js';
import { EbookReaderPage } from './EbookReaderPage.js';
import { DestinyReportPage } from './DestinyReportPage.js';

export const PAGE_REGISTRY: Record<string, PageModule> = {
  '/': HomePage,
  '/saju': SajuPage,
  '/grade': GradeFunnelPage,
  '/ma': MaFunnelPage,
  '/story': StoryFunnelPage,
  '/gwimun': GwimunFunnelPage,
  '/fortune': FortunePage,
  '/career': CareerPage,
  '/wealth': WealthPage,
  '/love': LovePage,
  '/calendar': CalendarPage,
  '/store': StorePage,
  '/subscription': SubscriptionPage,
  '/study': StudyPage,
  '/admin': AdminPage,
  '/member-dashboard': MemberDashboardPage,
  '/mypage': MemberDashboardPage,
  '/cart': CartPage,
  '/checkout': CheckoutPage,
  '/analyze': AnalyzePage,
  '/result': ResultPage,
  '/report': ResultPage,
  '/consult': ConsultPage,
  '/reader': EbookReaderPage,
  '/r': DestinyReportPage,
};

export function getPageByPathname(pathname: string): PageModule {
  const pathOnly = pathname.split('?')[0].replace(/\/+$/, '') || '/';
  if (pathOnly === '/r' || pathOnly.startsWith('/r/')) {
    return DestinyReportPage;
  }
  return PAGE_REGISTRY[pathOnly] || HomePage;
}
