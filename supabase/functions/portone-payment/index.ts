import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { GUEST_PRODUCTS, handleGuestOrder, isGuestAction, type GuestOrderBody, type GuestOrderRow } from './guest-order.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface PortOneActionPayload {
  action: 'verify' | 'cancel' | 'list_payments';
  paymentId?: string;
  orderId?: string;
  reason?: string;
  amount?: number;
  pageSize?: number;
  orderSnapshot?: {
    productId?: string;
    productTitle?: string;
    category?: string;
    amount?: number;
    buyerName?: string;
    buyerEmail?: string;
    buyerPhone?: string;
    deliveryType?: string;
    paymentMethod?: string;
  };
}

const ALLOWED_PAYMENT_METHODS = new Set([
  'bank_transfer',
  'toss_card',
  'card',
  'portone_card',
  'kakaopay',
  'tosspay',
  'transfer',
  'voucher',
  'free',
]);

function resolvePortOnePaymentMethod(
  existingMethod: string | null | undefined,
  snapshotMethod: string | undefined,
  portoneData: any
): string {
  if (existingMethod && ALLOWED_PAYMENT_METHODS.has(existingMethod)) {
    return existingMethod;
  }
  if (snapshotMethod && ALLOWED_PAYMENT_METHODS.has(snapshotMethod)) {
    return snapshotMethod;
  }
  const provider = String(portoneData?.method?.provider || '').toUpperCase();
  if (provider.includes('KAKAO')) return 'kakaopay';
  if (provider.includes('TOSS')) return 'tosspay';
  return 'card';
}

const GUEST_ORDER_COLUMNS =
  'id, user_id, product_id, product_title, category, amount, buyer_name, buyer_email, buyer_phone, payment_method, payment_key, status, delivery_type, report_tier, saju_input, paid_at';

/** 주문번호마다 다른 열람 열쇠. 서버 비밀값으로 만들어 고객이 지어낼 수 없다 */
async function signGuestOrder(orderId: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`guest-order:${orderId}`));
  return Array.from(new Uint8Array(sig), b => b.toString(16).padStart(2, '0')).join('');
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const portoneSecret = Deno.env.get('PORTONE_API_SECRET') ?? '';

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return jsonResponse({ ok: false, error: 'Supabase server configuration missing' }, 500);
    }
    if (!portoneSecret) {
      return jsonResponse(
        { ok: false, error: 'PORTONE_API_SECRET 환경변수가 Supabase Secrets에 설정되지 않았습니다.' },
        500
      );
    }

    const body = (await req.json()) as PortOneActionPayload;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // 비회원 주문은 로그인 없이 받되, 결제사 확인·열람 열쇠·전화번호로 검사한다
    if (isGuestAction(body.action)) {
      const result = await handleGuestOrder(body as unknown as GuestOrderBody, {
        findOrder: async id => {
          const { data, error } = await adminClient.from('orders').select(GUEST_ORDER_COLUMNS).eq('id', id).maybeSingle();
          if (error) throw new Error('order lookup failed');
          return data as GuestOrderRow | null;
        },
        insertOrder: async row => {
          const save = () => adminClient.from('orders').insert(row);
          let { error } = await save();
          // 주문은 상품표에 있는 상품만 저장된다(23503). 새 상품이 아직 없으면 상점에는 숨긴 채로 올리고 다시 저장한다
          if (error?.code === '23503') {
            await adminClient.from('products').upsert(
              { id: row.product_id, title: row.product_title, category: row.category, price: GUEST_PRODUCTS[row.product_id]?.price ?? row.amount, delivery_type: row.delivery_type, status: 'hidden' },
              { onConflict: 'id', ignoreDuplicates: true }
            );
            ({ error } = await save());
          }
          if (error) console.error('[guest-order] insert failed:', error.code, error.message);
          return !error;
        },
        insertBankTransfer: async row => {
          const { error } = await adminClient.from('bank_transfers').insert({
            order_id: row.id,
            user_id: null,
            depositor_name: row.buyer_name,
            requested_amount: row.amount,
            target_product: row.product_title,
            status: 'pending',
            memo: `비회원 주문 ${row.id} 입금 확인 대기`,
          });
          if (error) console.error('[guest-order] transfer insert failed:', error.code, error.message);
          return !error;
        },
        countRecentPending: async phone => {
          const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
          const { count } = await adminClient
            .from('orders')
            .select('id', { count: 'exact', head: true })
            .eq('buyer_phone', phone)
            .eq('status', 'pending')
            .gte('created_at', since);
          return count ?? 0;
        },
        fetchPayment: async id => {
          const res = await fetch(`https://api.portone.io/payments/${encodeURIComponent(id)}`, {
            headers: { Authorization: `PortOne ${portoneSecret}` },
          });
          if (res.status === 404) return null;
          if (!res.ok) throw new Error(`PortOne lookup failed (${res.status})`);
          return await res.json();
        },
        sign: id => signGuestOrder(id, serviceRoleKey),
        now: () => new Date().toISOString(),
      });
      return jsonResponse(result);
    }

    const authHeader = req.headers.get('Authorization') || '';
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user: caller }, error: authErr } = await userClient.auth.getUser();
    if (authErr || !caller) {
      return jsonResponse({ ok: false, error: 'Unauthorized' }, 401);
    }

    if (body.action === 'list_payments') {
      const { data: callerProfile } = await adminClient
        .from('profiles')
        .select('role')
        .eq('id', caller.id)
        .maybeSingle();

      if (callerProfile?.role !== 'admin') {
        return jsonResponse({ ok: false, error: 'Forbidden: admin role required' }, 403);
      }

      const queryObj = {
        page: { number: 0, size: Math.min(Math.max(body.pageSize || 50, 1), 100) },
      };
      const url = `https://api.portone.io/payments?query=${encodeURIComponent(JSON.stringify(queryObj))}`;
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `PortOne ${portoneSecret}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return jsonResponse({ ok: false, error: data?.message || `PortOne list failed (${res.status})` }, res.status);
      }
      return jsonResponse({
        ok: true,
        items: Array.isArray(data.items) ? data.items : [],
      });
    }

    const paymentId = (body.paymentId || '').trim();
    if (!paymentId) {
      return jsonResponse({ ok: false, error: 'paymentId is required' }, 400);
    }

    if (body.action === 'verify') {
      const res = await fetch(`https://api.portone.io/payments/${encodeURIComponent(paymentId)}`, {
        method: 'GET',
        headers: {
          Authorization: `PortOne ${portoneSecret}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return jsonResponse({ ok: false, error: data?.message || `PortOne verify failed (${res.status})` }, res.status);
      }

      // 결제 완료 건이면 service_role로 Supabase orders 테이블에도 동기화
      if (data.status === 'PAID' && body.orderSnapshot?.productId) {
        const snap = body.orderSnapshot;
        const orderId = (body.orderId || paymentId).trim();
        const { data: existingOrder } = await adminClient
          .from('orders')
          .select('user_id, payment_method, status, refund_requested, refund_reason, refunded_at')
          .eq('id', orderId)
          .maybeSingle();
        // 다른 회원이나 비회원의 주문을 자기 것으로 바꾸지 못하게 한다
        if (existingOrder && existingOrder.user_id !== caller.id) {
          return jsonResponse({ ok: false, error: '본인 주문이 아닙니다.' }, 403);
        }
        const resolvedPaymentMethod = resolvePortOnePaymentMethod(
          existingOrder?.payment_method,
          snap.paymentMethod,
          data
        );

        const safeDeliveryType =
          snap.deliveryType === 'ebook'
            ? 'digital_download'
            : snap.deliveryType || 'digital_url';

        await adminClient
          .from('profiles')
          .upsert(
            {
              id: caller.id,
              email: caller.email || snap.buyerEmail || '',
              username:
                (caller.user_metadata?.username as string) ||
                (caller.email ? caller.email.split('@')[0] : '') ||
                'user',
              name: (caller.user_metadata?.name as string) || snap.buyerName || '회원',
              role: 'user',
            },
            { onConflict: 'id', ignoreDuplicates: true }
          )
          .then(() => undefined, () => undefined);

        await adminClient
          .from('products')
          .upsert(
            {
              id: snap.productId,
              title: snap.productTitle || data.orderName || '마보살 상품',
              category: snap.category || 'report',
              price: Number(data.amount?.total ?? snap.amount ?? 0),
              delivery_type: safeDeliveryType,
              status: 'active',
            },
            { onConflict: 'id', ignoreDuplicates: true }
          )
          .then(() => undefined, () => undefined);

        await adminClient
          .from('orders')
          .upsert(
            {
              id: orderId,
              user_id: caller.id,
              product_id: snap.productId,
              product_title: snap.productTitle || data.orderName || '마보살 상품',
              category: snap.category || 'report',
              amount: Number(data.amount?.total ?? snap.amount ?? 0),
              buyer_name: snap.buyerName || data.customer?.name || '구매자',
              buyer_email: snap.buyerEmail || data.customer?.email || '',
              buyer_phone: snap.buyerPhone || data.customer?.phoneNumber || '',
              payment_method: resolvedPaymentMethod,
              payment_key: paymentId,
              status: existingOrder?.status === 'refunded' ? 'refunded' : 'completed',
              refund_requested: Boolean(existingOrder?.refund_requested),
              refund_reason: existingOrder?.refund_reason || null,
              refunded_at: existingOrder?.refunded_at || null,
              delivery_type: snap.deliveryType || 'digital_url',
              paid_at: data.paidAt || new Date().toISOString(),
            },
            { onConflict: 'id' }
          )
          .then(() => undefined, () => undefined);
      }

      return jsonResponse({
        ok: true,
        status: data.status,
        amount: data.amount?.total ?? null,
        payment: data,
      });
    }

    if (body.action === 'cancel') {
      // 관리자 권한 검증
      const { data: callerProfile } = await adminClient
        .from('profiles')
        .select('role')
        .eq('id', caller.id)
        .maybeSingle();

      if (callerProfile?.role !== 'admin') {
        return jsonResponse({ ok: false, error: 'Forbidden: admin role required' }, 403);
      }

      const cancelPayload: Record<string, unknown> = {
        reason: (body.reason || '관리자 환불 승인').slice(0, 200),
      };
      if (typeof body.amount === 'number' && body.amount > 0) {
        cancelPayload.amount = body.amount;
      }

      const res = await fetch(
        `https://api.portone.io/payments/${encodeURIComponent(paymentId)}/cancel`,
        {
          method: 'POST',
          headers: {
            Authorization: `PortOne ${portoneSecret}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(cancelPayload),
        }
      );

      const data = await res.json().catch(() => ({}));
      const alreadyCancelled =
        data?.type === 'PAYMENT_ALREADY_CANCELLED' ||
        String(data?.message || '').includes('이미 취소');

      if (!res.ok && !alreadyCancelled) {
        return jsonResponse(
          { ok: false, error: data?.message || `PortOne cancel failed (${res.status})`, detail: data },
          res.status
        );
      }

      const targetOrderId = (body.orderId || paymentId).trim();
      await adminClient
        .from('orders')
        .update({ status: 'refunded' })
        .eq('id', targetOrderId)
        .then(() => undefined, () => undefined);

      await adminClient
        .from('payment_events')
        .insert({
          order_id: targetOrderId,
          provider: 'portone_v2',
          event_type: 'cancel',
          payload: data,
        })
        .then(() => undefined, () => undefined);

      return jsonResponse({
        ok: true,
        alreadyCancelled,
        cancellation: data.cancellation || data,
      });
    }

    return jsonResponse({ ok: false, error: `Unknown action: ${String(body.action)}` }, 400);
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : 'Internal server error' },
      500
    );
  }
});

