import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export default function ResetPasswordPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Reset Password</h1>
        <p className="text-slate-600">
          Open this page from the reset link sent to your email, then set a new password.
        </p>
        <div className="pt-4">
          <ResetPasswordForm />
        </div>
      </div>
    </main>
  );
}
