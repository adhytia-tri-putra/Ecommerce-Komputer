import { type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

type OrderRow = {
  id: string;
  user_id: string;
  status: string;
  payment_status: string | null;
};

type SellerOrderItemRow = {
  products: { seller_id: string | null } | { seller_id: string | null }[] | null;
};

function getProductSellerId(product: SellerOrderItemRow["products"]) {
  if (Array.isArray(product)) {
    return product[0]?.seller_id ?? null;
  }

  return product?.seller_id ?? null;
}

function isUnpaid(paymentStatus: string | null) {
  return paymentStatus === "pending" || paymentStatus === "unpaid" || paymentStatus === null;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ message: "Silakan login dulu." }, { status: 401 });
  }

  const body = (await request.json()) as { orderId?: string };
  const orderId = body.orderId;

  if (!orderId) {
    return Response.json({ message: "Order tidak valid." }, { status: 400 });
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id, user_id, status, payment_status")
    .eq("id", orderId)
    .single();

  if (orderError || !order) {
    return Response.json({ message: orderError?.message ?? "Order tidak ditemukan." }, { status: 404 });
  }

  const orderRow = order as OrderRow;

  if (orderRow.status === "cancelled") {
    return Response.json({ message: "Order sudah dibatalkan." }, { status: 400 });
  }

  if (orderRow.status === "completed") {
    return Response.json({ message: "Order yang sudah selesai tidak bisa dibatalkan." }, { status: 400 });
  }

  if (orderRow.payment_status === "paid") {
    return Response.json({ message: "Order yang sudah dibayar tidak bisa dibatalkan." }, { status: 400 });
  }

  const isBuyer = orderRow.user_id === user.id;
  let isSeller = false;

  if (!isBuyer) {
    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select("products(seller_id)")
      .eq("order_id", orderId);

    if (itemsError) {
      return Response.json({ message: itemsError.message }, { status: 400 });
    }

    isSeller = ((items ?? []) as SellerOrderItemRow[]).some(
      (item) => getProductSellerId(item.products) === user.id,
    );
  }

  if (!isBuyer && !isSeller) {
    return Response.json({ message: "Kamu tidak punya akses untuk membatalkan order ini." }, { status: 403 });
  }

  if (!isUnpaid(orderRow.payment_status)) {
    return Response.json({ message: "Pembayaran yang sudah selesai tidak bisa dibatalkan." }, { status: 400 });
  }

  const nextPaymentStatus = isUnpaid(orderRow.payment_status) ? "failed" : orderRow.payment_status;
  const { error: updateError } = await supabase
    .from("orders")
    .update({
      status: "cancelled",
      payment_status: nextPaymentStatus,
      payment_updated_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId);

  if (updateError) {
    return Response.json({ message: updateError.message }, { status: 400 });
  }

  return Response.json({
    message: isBuyer ? "Pembayaran berhasil dibatalkan." : "Pesanan berhasil dibatalkan.",
  });
}
