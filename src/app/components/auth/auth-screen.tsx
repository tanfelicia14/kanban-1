"use client";

import { useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { AlertCircle, Check, Eye, EyeOff, Loader2, RotateCcw } from "lucide-react";
import LajurLogo from "@/app/components/brand/lajur-logo";
import { authClient } from "@/lib/auth-client";
import {
  loginSchema,
  registerSchema,
  type ProvidersResponse,
  type RegisterInput,
} from "@/schemas/auth";

export type AuthMode = "login" | "register";
export type SocialProviderId = "google" | "github" | "facebook";
type SubmitStatus = "idle" | "loading" | "success" | "error";

interface AuthScreenProps {
  initialMode: AuthMode;
  configuredProviders: ProvidersResponse;
  oauthError?: string | null;
}

const PROVIDER_META: Array<{
  id: SocialProviderId;
  label: string;
}> = [
  { id: "google", label: "Google" },
  { id: "github", label: "GitHub" },
  { id: "facebook", label: "Facebook" },
];

function ProviderIcon({ provider }: { provider: SocialProviderId }) {
  if (provider === "google") {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
        <path
          fill="#EA4335"
          d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12Z"
        />
        <path
          fill="#34A853"
          d="M3.6 7.4 6.8 9.7C7.6 7.4 9.6 6 12 6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 4.9Z"
        />
        <path
          fill="#FBBC05"
          d="M12 21.5c2.5 0 4.7-.8 6.3-2.3l-2.9-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.5 3.1 4.8 5.3 8.8 5.3Z"
        />
        <path
          fill="#4285F4"
          d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.4-2.1 3.1l2.9 2.4c1.7-1.6 2.8-4 2.8-7.8Z"
        />
      </svg>
    );
  }

  if (provider === "github") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="h-4 w-4 shrink-0 text-zinc-900"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.89-.01-1.74-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.35 1.12 2.92.85.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05a9.36 9.36 0 0 1 5 0c1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.38-.01 2.49-.01 2.83 0 .27.18.59.69.49A10.22 10.22 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#1877F2"
        d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07Z"
      />
    </svg>
  );
}

function translateAuthError(message?: string, status?: number): string {
  if (status === 429) {
    return "Terlalu banyak percobaan. Tunggu sebentar sebelum mencoba lagi.";
  }
  if (!message) {
    return "Permintaan gagal diproses. Coba periksa kembali datamu.";
  }

  const lower = message.toLowerCase();
  if (lower.includes("invalid email or password")) {
    return "Email atau kata sandi salah.";
  }
  if (lower.includes("user already exists") || lower.includes("email_already_exists")) {
    return "Email ini sudah terdaftar. Silakan masuk saja.";
  }
  if (lower.includes("too many requests")) {
    return "Terlalu banyak percobaan. Tunggu sebentar sebelum mencoba lagi.";
  }
  if (lower.includes("password") && lower.includes("short")) {
    return "Kata sandi minimal 8 karakter.";
  }
  return message;
}

function translateOAuthError(errorCode?: string | null): string | null {
  if (!errorCode) return null;
  const code = errorCode.toLowerCase();

  if (code.includes("access_denied") || code.includes("cancel")) {
    return "Izin login dibatalkan. Silakan coba lagi jika ingin masuk dengan akun sosial.";
  }
  if (code.includes("email_not_found")) {
    return "Provider tidak mengirimkan alamat email (pastikan izin email diberikan atau gunakan akun yang memiliki email terverifikasi).";
  }
  if (code.includes("account_not_linked")) {
    return "Email ini sudah dipakai oleh akun lain yang belum tertaut otomatis. Masuk dengan metode sebelumnya terlebih dahulu.";
  }
  if (code.includes("email_already") || code.includes("user_already")) {
    return "Email ini sudah digunakan oleh akun lain.";
  }
  if (code.includes("unable_to_get_user_info") || code.includes("state")) {
    return "Callback autentikasi gagal atau sesi kedaluwarsa. Silakan coba lagi.";
  }
  return "Login sosial gagal diproses. Silakan coba lagi.";
}

export default function AuthScreen({
  initialMode,
  configuredProviders,
  oauthError,
}: AuthScreenProps) {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(() =>
    translateOAuthError(oauthError),
  );
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>("idle");
  const [loadingProvider, setLoadingProvider] =
    useState<SocialProviderId | null>(null);
  const [errorProvider, setErrorProvider] =
    useState<SocialProviderId | null>(null);

  const activeProviders = PROVIDER_META.filter(
    (provider) => configuredProviders[provider.id],
  );

  const activeResolver = (
    mode === "login" ? zodResolver(loginSchema) : zodResolver(registerSchema)
  ) as unknown as Resolver<RegisterInput>;

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: activeResolver,
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const watchedPassword = useWatch({ control, name: "password" }) ?? "";

  const passwordRules = [
    { label: "Minimal 8 karakter", met: watchedPassword.length >= 8 },
    { label: "Mengandung huruf", met: /[A-Za-z]/.test(watchedPassword) },
    { label: "Mengandung angka", met: /[0-9]/.test(watchedPassword) },
  ];

  const switchMode = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    clearErrors();
    setFormError(null);
    setErrorProvider(null);
    setSubmitStatus("idle");
  };

  const handleResetForm = () => {
    reset({ name: "", email: "", password: "" });
    clearErrors();
    setFormError(null);
    setErrorProvider(null);
    setSubmitStatus("idle");
  };

  const clearServerErrorOnEdit = () => {
    if (submitStatus === "error") {
      setSubmitStatus("idle");
    }
    if (formError) {
      setFormError(null);
    }
    if (errorProvider) {
      setErrorProvider(null);
    }
  };

  const onValidSubmit = async (values: RegisterInput) => {
    setFormError(null);
    setErrorProvider(null);
    setSubmitStatus("loading");

    try {
      if (mode === "register") {
        const { error } = await authClient.signUp.email({
          name: values.name,
          email: values.email,
          password: values.password,
          callbackURL: "/board",
        });

        if (error) {
          const translated = translateAuthError(error.message, error.status);
          if (translated.toLowerCase().includes("email")) {
            setError("email", { type: "server", message: translated });
          } else {
            setFormError(translated);
          }
          setSubmitStatus("error");
          return;
        }

        setSubmitStatus("success");
        router.push("/board");
        router.refresh();
        return;
      }

      const { error } = await authClient.signIn.email({
        email: values.email,
        password: values.password,
        callbackURL: "/board",
      });

      if (error) {
        setFormError(translateAuthError(error.message, error.status));
        setSubmitStatus("error");
        return;
      }

      setSubmitStatus("success");
      router.push("/board");
      router.refresh();
    } catch {
      setFormError(
        "Tidak bisa terhubung ke server. Periksa koneksi atau database.",
      );
      setSubmitStatus("error");
    }
  };

  const onInvalidSubmit = () => {
    setSubmitStatus("error");
  };

  const handleSocialLogin = async (provider: SocialProviderId) => {
    setFormError(null);
    setErrorProvider(null);
    const meta = PROVIDER_META.find((item) => item.id === provider);
    const currentAuthRoute = mode === "register" ? "/register" : "/login";

    setLoadingProvider(provider);
    try {
      const { error } = await authClient.signIn.social({
        provider,
        callbackURL: "/board",
        errorCallbackURL: `${currentAuthRoute}?error=oauth`,
      });

      if (error) {
        setErrorProvider(provider);
        setFormError(translateAuthError(error.message, error.status));
        setLoadingProvider(null);
      }
    } catch {
      setErrorProvider(provider);
      setFormError(
        `Gagal memulai login ${meta?.label ?? provider}. Coba beberapa saat lagi.`,
      );
      setLoadingProvider(null);
    }
  };

  const isBusy = submitStatus === "loading" || loadingProvider !== null;

  const nameField = register("name", {
    onChange: clearServerErrorOnEdit,
  });
  const emailField = register("email", {
    onChange: clearServerErrorOnEdit,
  });
  const passwordField = register("password", {
    onChange: clearServerErrorOnEdit,
  });

  const formLayoutTransition = {
    duration: 0.26,
    ease: [0.22, 1, 0.36, 1] as const,
  };

  const panelSlideTransition = {
    type: "spring" as const,
    stiffness: 280,
    damping: 30,
    mass: 0.9,
  };

  const authScopeStyle = {
    "--accent": "#1d4ed8",
  } as CSSProperties;

  return (
    <div
      style={authScopeStyle}
      className="flex min-h-screen w-full items-stretch justify-center overflow-x-hidden bg-white md:items-center md:bg-[#f3f2ee] md:p-6 lg:p-10"
    >
      <LayoutGroup id="auth-deck">
        <div className="flex w-full flex-col bg-white md:grid md:min-h-[560px] md:max-w-[940px] md:grid-cols-2 md:overflow-hidden md:rounded-xl md:border md:border-zinc-300">
          {/* Dark Brand Switch Shutter Panel */}
          <motion.aside
            layout="position"
            transition={{ layout: panelSlideTransition }}
            className={`relative z-10 order-1 flex flex-col justify-between overflow-hidden bg-[#111113] px-5 py-4 text-zinc-100 md:p-10 lg:p-12 ${
              mode === "login" ? "md:order-2" : "md:order-1"
            }`}
          >
            <div className="flex items-center justify-between">
              <LajurLogo tone="light" size="sm" />
              <button
                type="button"
                onClick={() => switchMode(mode === "login" ? "register" : "login")}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg px-3 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white md:hidden"
              >
                {mode === "login" ? "Daftar" : "Masuk"}
              </button>
            </div>

            <div className="relative z-10 my-auto hidden py-10 md:block">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={`panel-${mode}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={formLayoutTransition}
                >
                  <h2 className="text-2xl font-bold tracking-tight text-white lg:text-[1.75rem]">
                    {mode === "login"
                      ? "Belum punya akun?"
                      : "Sudah punya akun?"}
                  </h2>
                  <p className="mt-2.5 max-w-[30ch] text-sm leading-relaxed text-zinc-300">
                    {mode === "login"
                      ? "Buat akun dulu sebelum mulai menyusun papan tugasmu."
                      : activeProviders.length > 0
                        ? "Masuk pakai email atau akun sosial untuk membuka papanmu."
                        : "Masuk ke papan tugas yang sudah kamu buat."}
                  </p>
                  <motion.button
                    type="button"
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                    onClick={() =>
                      switchMode(mode === "login" ? "register" : "login")
                    }
                    className="mt-6 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-zinc-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
                  >
                    {mode === "login" ? "Daftar sekarang" : "Masuk ke akun"}
                  </motion.button>
                </motion.div>
              </AnimatePresence>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none hidden select-none md:block"
            >
              <span className="-mb-10 -ml-2 block text-[6.5rem] leading-none font-extrabold tracking-tighter text-white/[0.045]">
                Deftly
              </span>
            </div>
          </motion.aside>

          {/* White Form Panel */}
          <motion.main
            layout="position"
            transition={{ layout: panelSlideTransition }}
            className={`order-2 flex flex-1 flex-col justify-start bg-white px-5 pt-6 pb-14 md:justify-center md:p-10 lg:p-12 ${
              mode === "login" ? "md:order-1" : "md:order-2"
            }`}
          >
            <div className="mx-auto w-full max-w-[380px]">
              <motion.div
                layout="position"
                transition={{ layout: formLayoutTransition }}
                className="mb-6"
              >
                <div
                  role="tablist"
                  aria-label="Pilih mode akun"
                  className="mb-6 grid grid-cols-2 border-b border-zinc-200"
                >
                  {(
                    [
                      { id: "login", label: "Masuk" },
                      { id: "register", label: "Daftar" },
                    ] as const
                  ).map((tab) => {
                    const active = mode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => switchMode(tab.id)}
                        className={`relative min-h-[44px] cursor-pointer px-3 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#1d4ed8] ${
                          active
                            ? "font-bold text-zinc-900"
                            : "font-medium text-zinc-600 hover:text-zinc-900"
                        }`}
                      >
                        <span>{tab.label}</span>
                        {active && (
                          <motion.span
                            layoutId="auth-mode-underline"
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 34,
                            }}
                            className="absolute right-0 -bottom-px left-0 h-[2px] bg-[#1d4ed8]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="relative overflow-hidden">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={mode}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={formLayoutTransition}
                    >
                      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-[26px]">
                        {mode === "login" ? "Masuk" : "Buat akun"}
                      </h1>
                      <p className="mt-1 text-sm text-zinc-600">
                        {mode === "login"
                          ? activeProviders.length > 0
                            ? "Pakai email atau akun sosial yang terhubung."
                            : "Isi email dan kata sandi akunmu."
                          : "Isi data di bawah untuk membuat akun baru."}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>

              {activeProviders.length > 0 && (
                <motion.div
                  layout="position"
                  transition={{ layout: formLayoutTransition }}
                >
                  <div className="flex flex-col gap-2.5">
                    {activeProviders.map((provider) => {
                      const isProviderLoading = loadingProvider === provider.id;
                      const hasProviderError = errorProvider === provider.id;
                      return (
                        <motion.button
                          key={provider.id}
                          type="button"
                          disabled={isBusy}
                          whileTap={
                            shouldReduceMotion ? undefined : { scale: 0.99 }
                          }
                          onClick={() => handleSocialLogin(provider.id)}
                          className={`flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60 ${
                            hasProviderError
                              ? "border-red-600 bg-red-50 text-red-900 hover:bg-red-100"
                              : "border-zinc-500 bg-white text-zinc-900 hover:bg-zinc-50"
                          }`}
                        >
                          {isProviderLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin text-zinc-700" />
                          ) : (
                            <ProviderIcon provider={provider.id} />
                          )}
                          <span>
                            {isProviderLoading
                              ? `Menghubungkan ke ${provider.label}...`
                              : `Lanjut pakai ${provider.label}`}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>

                  <div className="my-5 flex items-center gap-3">
                    <div className="h-px flex-1 bg-zinc-200" />
                    <span className="text-xs font-medium text-zinc-600">
                      atau lewat email
                    </span>
                    <div className="h-px flex-1 bg-zinc-200" />
                  </div>
                </motion.div>
              )}

              {formError && (
                <motion.div
                  layout="position"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={formLayoutTransition}
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <span>{formError}</span>
                </motion.div>
              )}

              <form
                onSubmit={handleSubmit(onValidSubmit, onInvalidSubmit)}
                noValidate
              >
                <AnimatePresence initial={false}>
                  {mode === "register" && (
                    <motion.div
                      key="name-field"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={formLayoutTransition}
                      className="overflow-hidden"
                    >
                      <div className="pb-4">
                        <label
                          htmlFor="auth-name"
                          className="mb-1.5 block text-sm font-medium text-zinc-900"
                        >
                          Nama lengkap
                        </label>
                        <input
                          id="auth-name"
                          type="text"
                          autoComplete="name"
                          {...nameField}
                          aria-invalid={Boolean(errors.name)}
                          aria-describedby={
                            errors.name ? "auth-name-error" : undefined
                          }
                          placeholder="Nama lengkapmu"
                          className="min-h-[44px] w-full rounded-lg border border-zinc-500 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-[#1d4ed8]"
                        />
                        {errors.name?.message && (
                          <p
                            id="auth-name-error"
                            role="alert"
                            className="mt-1.5 text-xs font-medium text-red-700"
                          >
                            {errors.name.message}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.div
                  layout="position"
                  transition={{ layout: formLayoutTransition }}
                  className="mb-4"
                >
                  <label
                    htmlFor="auth-email"
                    className="mb-1.5 block text-sm font-medium text-zinc-900"
                  >
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    {...emailField}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={
                      errors.email ? "auth-email-error" : undefined
                    }
                    placeholder="nama@email.com"
                    className="min-h-[44px] w-full rounded-lg border border-zinc-500 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-[#1d4ed8]"
                  />
                  {errors.email?.message && (
                    <p
                      id="auth-email-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-700"
                    >
                      {errors.email.message}
                    </p>
                  )}
                </motion.div>

                <motion.div
                  layout="position"
                  transition={{ layout: formLayoutTransition }}
                  className="mb-5"
                >
                  <label
                    htmlFor="auth-password"
                    className="mb-1.5 block text-sm font-medium text-zinc-900"
                  >
                    Kata sandi
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={
                        mode === "login" ? "current-password" : "new-password"
                      }
                      {...passwordField}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={
                        errors.password ? "auth-password-error" : undefined
                      }
                      placeholder="Minimal 8 karakter"
                      className="min-h-[44px] w-full rounded-lg border border-zinc-500 bg-white py-2 pr-12 pl-3.5 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-[#1d4ed8]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? "Sembunyikan kata sandi"
                          : "Tampilkan kata sandi"
                      }
                      className="absolute top-1/2 right-0.5 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-[#1d4ed8]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {errors.password?.message && (
                    <p
                      id="auth-password-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-700"
                    >
                      {errors.password.message}
                    </p>
                  )}

                  <AnimatePresence initial={false}>
                    {mode === "register" && watchedPassword.length > 0 && (
                      <motion.div
                        key="password-rules"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={formLayoutTransition}
                        className="overflow-hidden"
                      >
                        <ul className="space-y-1 pt-2.5 text-xs">
                          {passwordRules.map((rule) => (
                            <li
                              key={rule.label}
                              className={`flex items-center gap-1.5 transition-colors ${
                                rule.met ? "text-emerald-800" : "text-zinc-600"
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{rule.label}</span>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>

                <motion.div
                  layout="position"
                  transition={{ layout: formLayoutTransition }}
                  className="flex gap-2"
                >
                  <motion.button
                    type="submit"
                    disabled={isBusy}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
                    animate={
                      submitStatus === "error" && !shouldReduceMotion
                        ? { x: [0, -6, 6, -4, 4, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: 0.35 }}
                    className={`relative flex min-h-[46px] flex-1 cursor-pointer items-center justify-center overflow-hidden rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-70 ${
                      submitStatus === "success"
                        ? "bg-emerald-800"
                        : submitStatus === "error"
                          ? "bg-red-700 hover:bg-red-800"
                          : "bg-[#111113] hover:bg-[#27272a]"
                    }`}
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      {submitStatus === "loading" && (
                        <motion.span
                          key="loading"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.16, ease: "easeOut" }}
                          className="inline-flex items-center gap-2"
                        >
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Memproses...</span>
                        </motion.span>
                      )}
                      {submitStatus === "success" && (
                        <motion.span
                          key={`success-${mode}`}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.16, ease: "easeOut" }}
                          className="inline-flex items-center gap-2"
                        >
                          <Check className="h-4 w-4" />
                          <span>
                            {mode === "login"
                              ? "Berhasil masuk..."
                              : "Akun dibuat..."}
                          </span>
                        </motion.span>
                      )}
                      {(submitStatus === "idle" || submitStatus === "error") && (
                        <motion.span
                          key={`${submitStatus}-${mode}`}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.16, ease: "easeOut" }}
                        >
                          {submitStatus === "error"
                            ? "Periksa lagi dan kirim ulang"
                            : mode === "login"
                              ? "Masuk"
                              : "Daftar"}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>

                  <motion.button
                    type="button"
                    disabled={isBusy}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                    onClick={handleResetForm}
                    aria-label="Reset form"
                    title="Reset form"
                    className="flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-zinc-500 bg-white px-3.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Reset</span>
                  </motion.button>
                </motion.div>
              </form>
            </div>
          </motion.main>
        </div>
      </LayoutGroup>
    </div>
  );
}
