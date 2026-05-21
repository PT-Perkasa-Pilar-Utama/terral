"use client";

import { useState } from "react";
import type { BaseSyntheticEvent } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "./login.schema";
import type { LoginInput } from "./login.schema";
import { apiFetch, setAccessToken } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";

type LoginUser = {
  id: string;
  name: string;
  username: string;
  role: "fieldman_1" | "fieldman_2" | "super_admin";
};

export type LoginPresenter = {
  form: UseFormReturn<LoginInput>;
  showPassword: boolean;
  isSubmitting: boolean;
  globalError: string | null;
  togglePasswordVisibility: () => void;
  onSubmit: (e?: BaseSyntheticEvent) => Promise<void>;
};

export function useLoginPresenter(): LoginPresenter {
  const router = useRouter();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const togglePasswordVisibility = (): void => setShowPassword((prev) => !prev);

  const onSubmit = async (data: LoginInput): Promise<void> => {
    setIsSubmitting(true);
    setGlobalError(null);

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
        setAccessToken(res.data.access_token);
        toast.success("Login Berhasil");
        router.push("/work-orders/ongoing");
      } else {
        toast.error("Username atau Password Anda Salah");
        setGlobalError("Username atau Password Anda Salah");
      }
    } catch {
      toast.error("Username atau Password Anda Salah");
      setGlobalError("Username atau Password Anda Salah");
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    form,
    showPassword,
    isSubmitting,
    globalError,
    togglePasswordVisibility,
    onSubmit: form.handleSubmit(onSubmit),
  };
}
