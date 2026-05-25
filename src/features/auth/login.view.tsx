"use client";

import { User, Key, Eye, EyeOff, ArrowRight } from "lucide-react";
import { useLoginPresenter } from "./login.presenter";

export default function LoginView(): React.JSX.Element {
  const {
    form,
    showPassword,
    isLoading,
    isSubmitting,
    globalError,
    togglePasswordVisibility,
    onSubmit,
  } = useLoginPresenter();

  const {
    register,
    formState: { errors },
  } = form;

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-red-600" />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50">
      {/* ── Background grid (3×5) with clean borders matching Figma ── */}
      <div className="absolute inset-0 grid grid-cols-3 grid-rows-5 bg-gray-50">
        {/* Row 1 */}
        <div className="border-b border-r border-gray-200" />
        <div className="border-b border-r border-gray-200" />
        <div className="border-b border-gray-200" />
        {/* Row 2 */}
        <div className="border-b border-r border-gray-200" />
        <div className="border-b border-r border-gray-200" />
        <div className="border-b border-gray-200" />
        {/* Row 3 (Tengah - di belakang form) */}
        <div className="border-b border-r border-gray-200" />
        <div className="border-b border-r border-gray-200" />
        <div className="border-b border-gray-200" />
        {/* Row 4 */}
        <div className="border-b border-r border-gray-200" />
        <div className="border-b border-r border-gray-200" />
        <div className="border-b border-gray-200" />
        {/* Row 5 (Paling bawah - tanpa border bottom) */}
        <div className="border-r border-gray-200" />
        <div className="border-r border-gray-200" />
        <div className="" />
      </div>

      {/* ── Card centered on top of grid ── */}
      <div className="relative z-10 flex items-center justify-center h-full p-4">
        <div className="w-full max-w-[500px] bg-white px-12 py-12 border border-red-500">
          {/* Heading */}
          <h1 className="text-[28px] font-bold text-red-600 tracking-tight mb-1">Welcome back,</h1>
          <p className="text-slate-500 text-sm mb-8">Please enter your detail to login.</p>

          {/* Global Error */}
          {globalError && (
            <div className="mb-6 p-3 bg-red-50 text-red-600 text-sm font-medium rounded border border-red-200 text-center">
              {globalError}
            </div>
          )}

          <form action="#" method="POST" onSubmit={onSubmit} className="space-y-5">
            {/* Username */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Username</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                  <User
                    className={`w-[18px] h-[18px] ${
                      errors.username ? "text-red-400" : "text-slate-400"
                    }`}
                  />
                </div>
                <input
                  type="text"
                  placeholder="Username"
                  disabled={isSubmitting}
                  {...register("username")}
                  className={`w-full pl-10 pr-4 py-3 text-sm bg-gray-50 border rounded-sm focus:outline-none focus:ring-1 transition-colors placeholder:text-slate-400 ${
                    errors.username
                      ? "border-red-400 bg-red-50/50 text-red-900 placeholder:text-red-300 focus:border-red-400 focus:ring-red-400"
                      : "border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                  }`}
                />
              </div>
              {errors.username && (
                <p className="text-[12px] text-red-500 mt-1">{errors.username.message}</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                  <Key
                    className={`w-[18px] h-[18px] ${
                      errors.password ? "text-red-400" : "text-slate-400"
                    }`}
                  />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  disabled={isSubmitting}
                  {...register("password")}
                  className={`w-full pl-10 pr-11 py-3 text-sm bg-gray-50 border rounded-sm focus:outline-none focus:ring-1 transition-colors placeholder:text-slate-400 ${
                    errors.password
                      ? "border-red-400 bg-red-50/50 text-red-900 placeholder:text-red-300 focus:border-red-400 focus:ring-red-400"
                      : "border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                  }`}
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  disabled={isSubmitting}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="w-[18px] h-[18px]" />
                  ) : (
                    <Eye className="w-[18px] h-[18px]" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-[12px] text-red-500 mt-1">{errors.password.message}</p>
              )}
            </div>

            {/* Forgot Password */}
            <div className="text-center pt-1">
              <button
                type="button"
                className="text-sm text-blue-600 underline underline-offset-2 hover:text-blue-800 font-normal transition-colors"
              >
                Forgot Password?
              </button>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-70 text-sm font-medium"
            >
              {isSubmitting ? "Loading..." : "Login"}
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
