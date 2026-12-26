/**
 * 스토어 상품 구매 후기(리뷰) 저장소 (ProductReviewStore)
 * - 실제 구매자가 남긴 후기만 표시한다 (예시·샘플 후기를 기본값으로 넣지 않는다)
 * - 실제 구매자 인증 기반 리뷰 작성 및 별점 평가
 * - 베스트 리뷰 지정, 관리자 리뷰 모니터링/삭제
 * - 리뷰 작성 시 보너스 엽전(500엽) 자동 리워드 연동
 */

import { AuthService } from './auth-service.js';
import { supabase } from '../modules/supabase/supabase-client.js';
import { isBrowserRuntime } from '../utils/runtime-env.js';

export interface ProductReview {
  id: string;               // 예: REV-20261015-4421
  productId: string;        // 상품 식별자 (예: core-lifelong-saju)
  productTitle: string;     // 상품명
  orderId?: string;         // 구매 주문번호
  userId?: string;          // 작성자 회원 ID
  authorName: string;       // 작성자 성명
  rating: number;           // 별점 (1~5)
  content: string;          // 후기 본문
  tags?: string[];          // 만족도 핵심 태그 (예: ['시기 적중', '명쾌한 해설'])
  isBest?: boolean;         // 베스트 리뷰 여부
  createdAt: string;        // 작성 일시 ISO
}

const STORAGE_KEY = 'mabosal_product_reviews_v1';

export class ProductReviewStore {
  private static reviews: ProductReview[] | null = null;

  public static getReviews(): ProductReview[] {
    if (!this.reviews) {
      this.load();
      void this.syncFromSupabase();
    }
    return [...this.reviews!];
  }

  public static getReviewsByProduct(productId: string): ProductReview[] {
    return this.getReviews().filter(r => r.productId === productId);
  }

  public static getReviewStats(productId: string): { average: number; count: number } {
    const list = this.getReviewsByProduct(productId);
    if (list.length === 0) return { average: 0, count: 0 };
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    return {
      average: Number((sum / list.length).toFixed(1)),
      count: list.length,
    };
  }

  public static hasUserReviewed(orderId: string): boolean {
    return this.getReviews().some(r => r.orderId === orderId);
  }

  public static addReview(params: Omit<ProductReview, 'id' | 'createdAt'>): ProductReview {
    const id = `REV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newReview: ProductReview = {
      ...params,
      id,
      createdAt: new Date().toISOString(),
    };

    const list = this.getReviews();
    list.unshift(newReview);
    this.reviews = list;
    this.save();

    // [Supabase DB 실시간 동기화]
    try {
      supabase.from('site_settings').select('value').eq('key', 'product_reviews_data').maybeSingle().then(({ data }) => {
        let remoteList: ProductReview[] = Array.isArray(data?.value) ? data.value : [];
        remoteList.unshift(newReview);
        supabase.from('site_settings').upsert({
          key: 'product_reviews_data',
          value: remoteList.slice(0, 200),
          updated_at: new Date().toISOString(),
        }).then(({ error }) => {
          if (error) console.warn('[ProductReviewStore] Supabase sync deferred:', error.message);
        });
      });
    } catch (e) {
      console.warn('[ProductReviewStore] Supabase save error:', e);
    }

    // [리뷰 작성 보너스 리워드] 엽전 500엽 즉시 지급
    try {
      const user = AuthService.getCurrentUser();
      if (user && user.role !== 'guest') {
        AuthService.awardYeop(500);
      }
    } catch (e) {
      console.warn('Yeop award error:', e);
    }

    return newReview;
  }

  public static toggleBestReview(id: string): boolean {
    const list = this.getReviews();
    const target = list.find(r => r.id === id);
    if (!target) return false;
    target.isBest = !target.isBest;
    this.reviews = list;
    this.save();
    return true;
  }

  public static deleteReview(id: string): boolean {
    let list = this.getReviews();
    const initialLen = list.length;
    list = list.filter(r => r.id !== id);
    if (list.length === initialLen) return false;
    this.reviews = list;
    this.save();
    return true;
  }

  public static async syncFromSupabase(): Promise<void> {
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'product_reviews_data')
        .maybeSingle();

      if (!error && data && Array.isArray(data.value)) {
        if (isBrowserRuntime()) {
          this.reviews = (data.value as ProductReview[]).sort((a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          try { localStorage.removeItem(STORAGE_KEY); } catch {}
          return;
        }
        if (data.value.length > 0) {
          const local = this.getReviews();
          const map = new Map<string, ProductReview>();
          local.forEach(r => map.set(r.id, r));
          (data.value as ProductReview[]).forEach(r => map.set(r.id, r));
          this.reviews = Array.from(map.values()).sort((a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          this.save();
        }
      }
    } catch (e) {
      console.warn('[ProductReviewStore] Supabase load deferred:', e);
    }
  }

  private static load(): void {
    if (isBrowserRuntime()) {
      this.reviews = [];
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
      void this.syncFromSupabase();
      return;
    }
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          this.reviews = JSON.parse(raw);
          return;
        }
      }
    } catch (e) {
      console.warn('ProductReviewStore load error:', e);
    }
    this.reviews = [];
    this.save();
  }

  private static save(): void {
    if (isBrowserRuntime()) return;
    try {
      if (typeof window !== 'undefined' && window.localStorage && this.reviews) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.reviews));
      }
    } catch (e) {
      console.warn('ProductReviewStore save error:', e);
    }
  }
}
