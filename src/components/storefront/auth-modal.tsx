"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  type ForgotPasswordInput,
  type ResetPasswordInput,
  type SignInInput,
  type SignUpInput,
} from "@/lib/validations/auth";

export type AuthMode = "signIn" | "signUp" | "forgot" | "reset";

type AuthModalProps = {
  open: boolean;
  initialMode: AuthMode;
  onClose: () => void;
  onAuthed: () => void;
};

export function AuthModal({ open, initialMode, onClose, onAuthed }: AuthModalProps) {
  const router = useRouter();
  const [authMode, setAuthMode] = useState<AuthMode>(initialMode);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  const signInForm = useForm<SignInInput>({ resolver: zodResolver(signInSchema) });
  const signUpForm = useForm<SignUpInput>({ resolver: zodResolver(signUpSchema) });
  const forgotForm = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });
  const resetForm = useForm<ResetPasswordInput>({ resolver: zodResolver(resetPasswordSchema) });

  const switchMode = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthError(null);
    setAuthSuccess(null);
  };

  const onSignIn = async (data: SignInInput) => {
    setAuthError(null);
    setAuthSuccess(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: data.email, password: data.password });
    if (error) return setAuthError(error.message);
    setAuthSuccess("Login berhasil.");
    onAuthed();
    signInForm.reset();
    router.refresh();
    setTimeout(onClose, 400);
  };

  const onSignUp = async (data: SignUpInput) => {
    setAuthError(null);
    setAuthSuccess(null);
    const supabase = createClient();
    const redirectTo = typeof window === "undefined" ? undefined : window.location.origin;
    const { error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) return setAuthError(error.message);
    setAuthSuccess("Registrasi berhasil. Cek email verifikasi kamu.");
    signUpForm.reset();
    switchMode("signIn");
  };

  const onForgot = async (data: ForgotPasswordInput) => {
    setAuthError(null);
    setAuthSuccess(null);
    const supabase = createClient();
    const redirectTo = typeof window === "undefined" ? undefined : window.location.origin;
    const { error } = await supabase.auth.resetPasswordForEmail(data.email, { redirectTo });
    if (error) return setAuthError(error.message);
    setAuthSuccess("Link reset password sudah dikirim ke email.");
    forgotForm.reset();
  };

  const onReset = async (data: ResetPasswordInput) => {
    setAuthError(null);
    setAuthSuccess(null);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: data.password });
    if (error) return setAuthError(error.message);
    setAuthSuccess("Password berhasil diperbarui. Silakan login.");
    resetForm.reset();
    switchMode("signIn");
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-semibold">
            {authMode === "signIn" && "Sign In"}
            {authMode === "signUp" && "Register"}
            {authMode === "forgot" && "Forgot Password"}
            {authMode === "reset" && "Reset Password"}
          </h3>
          <button className="text-sm text-slate-500" onClick={onClose}>Close</button>
        </div>

        {authError && <p className="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">{authError}</p>}
        {authSuccess && <p className="mb-3 rounded-lg bg-emerald-50 p-2 text-sm text-emerald-700">{authSuccess}</p>}

        {authMode === "signIn" && (
          <form className="space-y-3" onSubmit={signInForm.handleSubmit(onSignIn)}>
            <Input type="email" placeholder="Email" {...signInForm.register("email")} />
            <Input type="password" placeholder="Password" {...signInForm.register("password")} />
            <Button type="submit" className="w-full" disabled={signInForm.formState.isSubmitting}>Masuk</Button>
          </form>
        )}

        {authMode === "signUp" && (
          <form className="space-y-3" onSubmit={signUpForm.handleSubmit(onSignUp)}>
            <Input type="email" placeholder="Email" {...signUpForm.register("email")} />
            <Input type="password" placeholder="Password" {...signUpForm.register("password")} />
            <Input type="password" placeholder="Confirm Password" {...signUpForm.register("confirmPassword")} />
            <Button type="submit" className="w-full" disabled={signUpForm.formState.isSubmitting}>Daftar</Button>
          </form>
        )}

        {authMode === "forgot" && (
          <form className="space-y-3" onSubmit={forgotForm.handleSubmit(onForgot)}>
            <Input type="email" placeholder="Email" {...forgotForm.register("email")} />
            <Button type="submit" className="w-full" disabled={forgotForm.formState.isSubmitting}>Kirim Link Reset</Button>
          </form>
        )}

        {authMode === "reset" && (
          <form className="space-y-3" onSubmit={resetForm.handleSubmit(onReset)}>
            <Input type="password" placeholder="New Password" {...resetForm.register("password")} />
            <Input type="password" placeholder="Confirm New Password" {...resetForm.register("confirmPassword")} />
            <Button type="submit" className="w-full" disabled={resetForm.formState.isSubmitting}>Update Password</Button>
          </form>
        )}

        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <button className="underline" onClick={() => switchMode("signIn")}>Sign In</button>
          <button className="underline" onClick={() => switchMode("signUp")}>Register</button>
          <button className="underline" onClick={() => switchMode("forgot")}>Forgot Password</button>
          <button className="underline" onClick={() => switchMode("reset")}>Reset Password</button>
        </div>
      </div>
    </div>
  );
}
