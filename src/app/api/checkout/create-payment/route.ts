import { type NextRequest } from "next/server";

import {
  createMidtransAuthHeader,
  getMidtransConfig,
} from "@/lib/midtrans";
import { createClient } from "@/lib/supabase/server";

type CheckoutItemInput = {
  productId: string;
  quantity: number;
};

type ProductRow = {
  id: string;
  name: string;
  price: string | number;
  stock: number;
  is_active: boolean;
  seller_id: string | null;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Terjadi error saat membuat pembayaran.";
}

export async function POST(request: NextRequest) {
  try {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ message: "Silakan login sebelum checkout." }, { status: 401 });
  }

  const body = (await request.json()) as { items?: CheckoutItemInput[] };
  const requestedItems = (body.items ?? [])
    .map((item) => ({
      productId: item.productId,
      quantity: Number(item.quantity),
    }))
    .filter((item) => item.productId && Number.isInteger(item.quantity) && item.quantity > 0);

  if (requestedItems.length === 0) {
    return Response.json({ message: "Keranjang masih kosong." }, { status: 400 });
  }

  const productIds = [...new Set(requestedItems.map((item) => item.productId))];
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, name, price, stock, is_active, seller_id")
    .in("id", productIds)
    .eq("is_active", true);

  if (productsError) {
    return Response.json({ message: productsError.message }, { status: 400 });
  }

  const productRows = (products ?? []) as ProductRow[];
  const productMap = new Map(productRows.map((product) => [product.id, product]));
  let orderItems: { product: ProductRow; quantity: number; unitPrice: number }[];

  try {
    orderItems = requestedItems.map((item) => {
      const product = productMap.get(item.productId);

      if (!product) {
        throw new Error("Salah satu produk tidak ditemukan atau tidak aktif.");
      }

      if (product.seller_id === user.id) {
        throw new Error(`Kamu tidak bisa membeli produk dari toko milik akun sendiri: ${product.name}.`);
      }

      if (product.stock < item.quantity) {
        throw new Error(`Stok ${product.name} hanya tersisa ${product.stock}.`);
      }

      return {
        product,
        quantity: item.quantity,
        unitPrice: Math.round(Number(product.price)),
      };
    });
  } catch (error) {
    return Response.json(
      { message: error instanceof Error ? error.message : "Keranjang tidak valid." },
      { status: 400 },
    );
  }

  const totalAmount = orderItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );

  if (totalAmount <= 0) {
    return Response.json({ message: "Total pembayaran tidak valid." }, { status: 400 });
  }

  const orderId = crypto.randomUUID();
  const midtransOrderId = `ECOM-${orderId.replaceAll("-", "").slice(0, 24)}`;
  const { serverKey, snapUrl } = getMidtransConfig();
  const origin = request.headers.get("origin") ?? request.nextUrl.origin;

  const midtransResponse = await fetch(snapUrl, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: createMidtransAuthHeader(serverKey),
      "Content-Type": "application/json",
      "X-Override-Notification": `${origin}/api/midtrans/webhook`,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: midtransOrderId,
        gross_amount: totalAmount,
      },
      credit_card: {
        secure: true,
      },
      customer_details: {
        email: user.email,
      },
      item_details: orderItems.map((item) => ({
        id: item.product.id,
        name: item.product.name.slice(0, 50),
        price: item.unitPrice,
        quantity: item.quantity,
      })),
      callbacks: {
        finish: `${origin}/orders?payment=finish`,
        error: `${origin}/orders?payment=error`,
        pending: `${origin}/orders?payment=pending`,
      },
    }),
  });

  const midtransData = (await midtransResponse.json()) as {
    token?: string;
    redirect_url?: string;
    error_messages?: string[];
  };

  if (!midtransResponse.ok || !midtransData.token || !midtransData.redirect_url) {
    return Response.json(
      {
        message:
          midtransData.error_messages?.join(" ") ??
          "Gagal membuat transaksi Midtrans sandbox.",
      },
      { status: 502 },
    );
  }

  const { error: orderError } = await supabase.from("orders").insert({
    id: orderId,
    user_id: user.id,
    status: "waiting_payment",
    payment_status: "pending",
    payment_provider: "midtrans",
    total_amount: totalAmount,
    midtrans_order_id: midtransOrderId,
    midtrans_token: midtransData.token,
    midtrans_redirect_url: midtransData.redirect_url,
    payment_updated_at: new Date().toISOString(),
  });

  if (orderError) {
    return Response.json({ message: orderError.message }, { status: 400 });
  }

  const { error: orderItemsError } = await supabase.from("order_items").insert(
    orderItems.map((item) => ({
      order_id: orderId,
      product_id: item.product.id,
      quantity: item.quantity,
      unit_price: item.unitPrice,
    })),
  );

  if (orderItemsError) {
    return Response.json({ message: orderItemsError.message }, { status: 400 });
  }

  return Response.json({
    orderId,
    midtransOrderId,
    token: midtransData.token,
    redirectUrl: midtransData.redirect_url,
  });
  } catch (error) {
    return Response.json({ message: getErrorMessage(error) }, { status: 500 });
  }
}
