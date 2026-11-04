"use client";

import { useState, useEffect } from "react";
import type { BaseSyntheticEvent } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "./login.schema";
import type { LoginInput } from "./login.schema";
import { apiFetch } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";
import { useAuth, resolvePostLoginDestination } from "@/hooks/use-auth";
import type { Role } from "@terral/shared";

type LoginUser = {
  id: string;
  name: string;
  username: string;
  role: Role;
};

export type LoginPresenter = {
  form: UseFormReturn<LoginInput>;
  showPassword: boolean;
  isLoading: boolean;
  isSubmitting: boolean;
  togglePasswordVisibility: () => void;
  onSubmit: (e?: BaseSyntheticEvent) => Promise<void>;
};

export function useLoginPresenter(): LoginPresenter {
  const router = useRouter();
  const { toast } = useToast();
  const { user, isLoading, login } = useAuth();

  useEffect(() => {
    if (isLoading || user === null) return;
    router.replace(resolvePostLoginDestination(user.role));
  }, [isLoading, user, router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("reason") === "session_revoked") {
      toast.error("Sesi berakhir karena akun Anda login di perangkat lain");
    }
  }, [toast]);

  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const togglePasswordVisibility = (): void => setShowPassword((prev) => !prev);

  const onSubmit = async (data: LoginInput): Promise<void> => {
    setIsSubmitting(true);

    try {
      const res = await apiFetch<{
        access_token: string;
        expires_in: number;
        user: LoginUser;
      }>("/auth/login", {
        method: "POST",
        body: data,
      });

      if (res.ok && res.data) {
        toast.success("Login Berhasil");
        login(res.data.access_token, res.data.user);
      } else if (!res.ok) {
        toast.error(
          res.error.code === "RATE_LIMITED"
            ? res.error.message
            : "Username atau Password Anda Salah",
        );
      } else {
        toast.error("Username atau Password Anda Salah");
      }
    } catch {
      toast.error("Username atau Password Anda Salah");
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    form,
    showPassword,
    isLoading,
    isSubmitting,
    togglePasswordVisibility,
    onSubmit: form.handleSubmit(onSubmit),
  };
}
