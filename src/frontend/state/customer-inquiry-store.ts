/**
 * 고객센터 1:1 온라인 문의 저장소 (CustomerInquiryStore)
 * - 사용자 문의 접수, 관리자 답변 등록, 상태 추적 (접수대기/답변완료)
 * - LocalStorage 기반 영구 보존 및 실시간 화면 반응형 연동
 */
import { supabase } from '../modules/supabase/supabase-client.js';
import { isBrowserRuntime } from '../utils/runtime-env.js';

export interface CustomerInquiry {
  id: string;               // 예: INQ-20261015-8921
  userId?: string;          // 회원 ID (게스트일 경우 undefined)
  userName: string;         // 작성자명
  replyEmail: string;       // 회신받을 이메일
  phone?: string;           // 연락처 (선택)
  orderId?: string;         // 관련 주문번호 (선택)
  category: string;         // 문의 유형
  title: string;            // 문의 제목
  content: string;          // 문의 내용
  status: 'pending' | 'answered'; // 처리 상태
  createdAt: string;        // 접수 일시 ISO
  adminAnswer?: string;     // 관리자 답변 내용
  answeredAt?: string;      // 답변 일시 ISO
}

const STORAGE_KEY = 'mabosal_customer_inquiries_v1';

export class CustomerInquiryStore {
  private static inquiries: CustomerInquiry[] | null = null;

  public static getInquiries(): CustomerInquiry[] {
    if (!this.inquiries) {
      this.load();
      void this.syncFromSupabase();
    }
    return [...this.inquiries!];
  }

  public static getPendingCount(): number {
    return this.getInquiries().filter(i => i.status === 'pending').length;
  }

  public static getInquiryById(id: string): CustomerInquiry | undefined {
    return this.getInquiries().find(i => i.id === id);
  }

  public static getInquiriesByEmail(email: string): CustomerInquiry[] {
    return this.getInquiries().filter(i => i.replyEmail.toLowerCase() === email.toLowerCase());
  }

  public static addInquiry(params: Omit<CustomerInquiry, 'id' | 'status' | 'createdAt'>): CustomerInquiry {
    const id = `INQ-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newInquiry: CustomerInquiry = {
      ...params,
      id,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const list = this.getInquiries();
    list.unshift(newInquiry);
    this.inquiries = list;
    this.save();

    // Supabase 온라인 DB 실시간 동기화
    try {
      supabase.from('customer_inquiries').insert({
        id: newInquiry.id,
        user_id: newInquiry.userId || null,
        user_name: newInquiry.userName,
        reply_email: newInquiry.replyEmail,
        phone: newInquiry.phone || null,
        order_id: newInquiry.orderId || null,
        category: newInquiry.category,
        title: newInquiry.title,
        content: newInquiry.content,
        status: newInquiry.status,
        created_at: newInquiry.createdAt,
      }).then(({ error }) => {
        if (error) console.warn('[CustomerInquiryStore] Supabase insert deferred:', error.message);
      });
    } catch (e) {
      console.warn('[CustomerInquiryStore] Supabase sync skipped:', e);
    }

    return newInquiry;
  }

  public static answerInquiry(id: string, answerText: string): boolean {
    const list = this.getInquiries();
    const target = list.find(i => i.id === id);
    if (!target) return false;

    target.adminAnswer = answerText.trim();
    target.status = 'answered';
    target.answeredAt = new Date().toISOString();
    this.inquiries = list;
    this.save();

    // Supabase 답변 동기화
    try {
      supabase.from('customer_inquiries').update({
        admin_answer: target.adminAnswer,
        status: 'answered',
        answered_at: target.answeredAt,
      }).eq('id', id).then(({ error }) => {
        if (error) console.warn('[CustomerInquiryStore] Supabase answer update deferred:', error.message);
      });
    } catch (e) {
      console.warn('[CustomerInquiryStore] Supabase answer sync skipped:', e);
    }

    return true;
  }

  /**
   * Supabase 중앙 DB로부터 최신 문의 목록을 가져와 로컬 캐시와 병합
   */
  public static async syncFromSupabase(): Promise<CustomerInquiry[]> {
    try {
      const { data, error } = await supabase
        .from('customer_inquiries')
        .select('*')
        .order('created_at', { ascending: false });

      if (error || !data) return this.getInquiries();

      const remoteInquiries: CustomerInquiry[] = data.map((row: any) => ({
        id: row.id,
        userId: row.user_id || undefined,
        userName: row.user_name || '의뢰인',
        replyEmail: row.reply_email || '',
        phone: row.phone || undefined,
        orderId: row.order_id || undefined,
        category: row.category || '기타',
        title: row.title || '문의',
        content: row.content || '',
        status: (row.status === 'answered' ? 'answered' : 'pending'),
        createdAt: row.created_at || new Date().toISOString(),
        adminAnswer: row.admin_answer || undefined,
        answeredAt: row.answered_at || undefined,
      }));

      if (isBrowserRuntime()) {
        this.inquiries = remoteInquiries.sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        try { localStorage.removeItem(STORAGE_KEY); } catch {}
        return this.inquiries;
      }

      // 로컬 항목과 병합 (원격 우선)
      const local = this.getInquiries();
      const map = new Map<string, CustomerInquiry>();
      local.forEach(item => map.set(item.id, item));
      remoteInquiries.forEach(item => map.set(item.id, item));

      this.inquiries = Array.from(map.values()).sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      this.save();
      return this.inquiries;
    } catch (e) {
      console.warn('[CustomerInquiryStore] Supabase pull deferred:', e);
      return this.getInquiries();
    }
  }

  public static deleteInquiry(id: string): boolean {
    let list = this.getInquiries();
    const initialLen = list.length;
    list = list.filter(i => i.id !== id);
    if (list.length === initialLen) return false;

    this.inquiries = list;
    this.save();
    void supabase.from('customer_inquiries').delete().eq('id', id);
    return true;
  }

  private static load(): void {
    if (isBrowserRuntime()) {
      this.inquiries = [];
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
      void this.syncFromSupabase();
      return;
    }
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          this.inquiries = JSON.parse(raw);
          return;
        }
      }
    } catch (e) {
      console.warn('CustomerInquiryStore load error:', e);
    }
    this.inquiries = [];
    this.save();
  }

  private static save(): void {
    if (isBrowserRuntime()) return;
    try {
      if (typeof window !== 'undefined' && window.localStorage && this.inquiries) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.inquiries));
      }
    } catch (e) {
      console.warn('CustomerInquiryStore save error:', e);
    }
  }
}
