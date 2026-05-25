import { type NextRequest } from "next/server";

import {
  getMidtransConfig,
  mapMidtransStatus,
  mapPaymentStatusToOrderStatus,
  type MidtransNotificationPayload,
  verifyMidtransSignature,
} from "@/lib/midtrans";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  let payload: MidtransNotificationPayload;

  try {
    payload = (await request.json()) as MidtransNotificationPayload;
  } catch {
    return Response.json({ message: "Payload webhook tidak valid." }, { status: 400 });
  }

  const { serverKey } = getMidtransConfig();
  if (!verifyMidtransSignature(payload, serverKey)) {
    return Response.json({ message: "Signature Midtrans tidak valid." }, { status: 401 });
  }

  if (!payload.order_id) {
    return Response.json({ message: "order_id webhook tidak ditemukan." }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id")
    .eq("midtrans_order_id", payload.order_id)
    .maybeSingle();

  if (orderError || !order) {
    return Response.json(
      { message: orderError?.message ?? "Order tidak ditemukan." },
      { status: 404 },
    );
  }

  const paymentStatus = mapMidtransStatus(payload);

  if (paymentStatus === "paid") {
    const { error: fulfillError } = await supabase.rpc("fulfill_paid_order", {
      target_order_id: order.id,
      p_midtrans_transaction_id: payload.transaction_id ?? null,
      p_midtrans_payment_type: payload.payment_type ?? null,
    });

    if (fulfillError) {
      return Response.json({ message: fulfillError.message }, { status: 400 });
    }
  } else {
    const { error: updateError } = await supabase
      .from("orders")
      .update({
        status: mapPaymentStatusToOrderStatus(paymentStatus),
        payment_status: paymentStatus,
        midtrans_transaction_id: payload.transaction_id ?? null,
        midtrans_payment_type: payload.payment_type ?? null,
        payment_updated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id);

    if (updateError) {
      return Response.json({ message: updateError.message }, { status: 400 });
    }
  }

  return Response.json({ received: true, paymentStatus });
}
