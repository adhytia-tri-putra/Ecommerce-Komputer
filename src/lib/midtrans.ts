import { createHash } from "crypto";

export type MidtransPaymentStatus = "unpaid" | "pending" | "paid" | "failed";

export type MidtransNotificationPayload = {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  fraud_status?: string;
  transaction_id?: string;
  payment_type?: string;
};

export function getMidtransConfig() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";

  if (!serverKey) {
    throw new Error("MIDTRANS_SERVER_KEY belum dikonfigurasi.");
  }

  if (isProduction) {
    throw new Error("Project ini dikunci ke Midtrans sandbox/payment simulator.");
  }

  return {
    serverKey,
    clientKey,
    isProduction: false,
    snapUrl: "https://app.sandbox.midtrans.com/snap/v1/transactions",
    statusUrl: "https://api.sandbox.midtrans.com/v2",
  };
}

export function createMidtransAuthHeader(serverKey: string) {
  return `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;
}

export function verifyMidtransSignature(
  payload: MidtransNotificationPayload,
  serverKey: string,
) {
  if (
    !payload.order_id ||
    !payload.status_code ||
    !payload.gross_amount ||
    !payload.signature_key
  ) {
    return false;
  }

  const signature = createHash("sha512")
    .update(`${payload.order_id}${payload.status_code}${payload.gross_amount}${serverKey}`)
    .digest("hex");

  return signature === payload.signature_key;
}

export function mapMidtransStatus(payload: MidtransNotificationPayload): MidtransPaymentStatus {
  const transactionStatus = payload.transaction_status;
  const fraudStatus = payload.fraud_status;

  if (transactionStatus === "capture") {
    return fraudStatus === "accept" ? "paid" : "pending";
  }

  if (transactionStatus === "settlement") {
    return "paid";
  }

  if (transactionStatus === "pending" || transactionStatus === "challenge") {
    return "pending";
  }

  if (
    transactionStatus === "deny" ||
    transactionStatus === "cancel" ||
    transactionStatus === "expire" ||
    transactionStatus === "failure"
  ) {
    return "failed";
  }

  return "pending";
}

export function mapPaymentStatusToOrderStatus(status: MidtransPaymentStatus) {
  if (status === "paid") return "success";
  if (status === "failed") return "payment_failed";
  if (status === "pending") return "waiting_payment";
  return "pending";
}
