import { Resend } from "resend";

let resendClient: Resend | null = null;

function getResendClient() {
  if (resendClient) return resendClient;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("Resend API key is not configured. Order confirmation emails will not be sent.");
    return null;
  }

  resendClient = new Resend(apiKey);
  return resendClient;
}

export async function sendOrderConfirmationEmail(to: string, orderId: string, totalAmount: number) {
  const client = getResendClient();
  if (!client) return false;

  try {
    const { error } = await client.emails.send({
      from: "Ecommerce <noreply@yourdomain.com>", // Replace with your verified domain
      to: [to],
      subject: "Order Confirmation - Payment Successful",
      html: `
        <h1>Thank you for your purchase!</h1>
        <p>Your order has been successfully paid.</p>
        <p><strong>Order ID:</strong> ${orderId}</p>
        <p><strong>Total Amount:</strong> Rp ${totalAmount.toLocaleString()}</p>
        <p>You can view your order details in your account.</p>
        <br>
        <p>Best regards,<br>Ecommerce Team</p>
      `,
    });

    if (error) {
      console.error("Failed to send email:", error);
      return false;
    }

    return true;
  } catch (emailError) {
    console.error("Email sending error:", emailError);
    return false;
  }
}