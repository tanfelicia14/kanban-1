"use client";

import dynamic from "next/dynamic";
import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertCircle, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import LajurLogo from "@/app/components/brand/lajur-logo";
import { authClient } from "@/lib/auth-client";
import { loginSchema, registerSchema } from "@/lib/validations/auth";

export type AuthMode = "login" | "register";
export type SocialProviderId = "google" | "github" | "facebook";
type SubmitStatus = "idle" | "loading" | "success" | "error";

export interface ConfiguredProviders {
  google: boolean;
  github: boolean;
  facebook: boolean;
}

interface AuthScreenProps {
  initialMode: AuthMode;
  configuredProviders: ConfiguredProviders;
  oauthError?: string | null;
}

const AuthCanvas = dynamic(() => import("./auth-canvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col justify-between bg-[#16191d] bg-[radial-gradient(circle_at_24%_22%,rgba(194,65,12,0.22),transparent_56%)] p-11 text-zinc-100">
      <LajurLogo tone="light" />
      <div className="max-w-md space-y-2">
        <h2 className="text-2xl font-bold tracking-tight text-white">
          Susun prioritas tanpa kehilangan jejak.
        </h2>
        <p className="text-sm leading-relaxed text-zinc-300">
          Setiap papan tugas terhubung langsung ke akunmu.
        </p>
      </div>
    </div>
  ),
});

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

const PROVIDER_META: Array<{
  id: SocialProviderId;
  label: string;
  envHint: string;
}> = [
  {
    id: "google",
    label: "Google",
    envHint: "GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET",
  },
  {
    id: "github",
    label: "GitHub",
    envHint: "GITHUB_CLIENT_ID dan GITHUB_CLIENT_SECRET",
  },
  {
    id: "facebook",
    label: "Facebook",
    envHint: "FACEBOOK_CLIENT_ID dan FACEBOOK_CLIENT_SECRET",
  },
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
  if (lower.includes("user already exists")) {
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

export default function AuthScreen({
  initialMode,
  configuredProviders,
  oauthError,
}: AuthScreenProps) {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(
    oauthError
      ? "Login sosial dibatalkan atau gagal diproses. Silakan coba lagi."
      : null,
  );
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>("idle");
  const [loadingProvider, setLoadingProvider] =
    useState<SocialProviderId | null>(null);

  const passwordRules = useMemo(
    () => [
      { label: "Minimal 8 karakter", met: password.length >= 8 },
      { label: "Mengandung huruf", met: /[A-Za-z]/.test(password) },
      { label: "Mengandung angka", met: /[0-9]/.test(password) },
    ],
    [password],
  );

  const switchMode = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setFieldErrors({});
    setFormError(null);
    setSubmitStatus("idle");
  };

  const resetErrorOnEdit = () => {
    if (submitStatus === "error") {
      setSubmitStatus("idle");
    }
    if (formError) {
      setFormError(null);
    }
  };

  const handleEmailSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    if (mode === "register") {
      const parsed = registerSchema.safeParse({ name, email, password });
      if (!parsed.success) {
        const nextErrors: FieldErrors = {};
        for (const issue of parsed.error.issues) {
          const field = issue.path[0] as keyof FieldErrors | undefined;
          if (field && !nextErrors[field]) {
            nextErrors[field] = issue.message;
          }
        }
        setFieldErrors(nextErrors);
        setSubmitStatus("error");
        return;
      }

      setSubmitStatus("loading");
      try {
        const { error } = await authClient.signUp.email({
          name: parsed.data.name,
          email: parsed.data.email,
          password: parsed.data.password,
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
        setFormError("Tidak bisa terhubung ke server. Periksa koneksi atau database.");
        setSubmitStatus("error");
      }
      return;
    }

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof FieldErrors | undefined;
        if (field && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setSubmitStatus("error");
      return;
    }

    setSubmitStatus("loading");
    try {
      const { error } = await authClient.signIn.email({
        email: parsed.data.email,
        password: parsed.data.password,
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
      setFormError("Tidak bisa terhubung ke server. Periksa koneksi atau database.");
      setSubmitStatus("error");
    }
  };

  const handleSocialLogin = async (provider: SocialProviderId) => {
    setFormError(null);
    const meta = PROVIDER_META.find((item) => item.id === provider);

    if (!configuredProviders[provider]) {
      setFormError(
        `Login ${meta?.label ?? provider} belum aktif. Isi ${meta?.envHint ?? "kredensial OAuth"} di file .env.local lalu restart server.`,
      );
      return;
    }

    setLoadingProvider(provider);
    try {
      const { error } = await authClient.signIn.social({
        provider,
        callbackURL: "/board",
        errorCallbackURL: "/login?error=oauth",
      });

      if (error) {
        setFormError(translateAuthError(error.message, error.status));
        setLoadingProvider(null);
      }
    } catch {
      setFormError(
        `Gagal memulai login ${meta?.label ?? provider}. Coba beberapa saat lagi.`,
      );
      setLoadingProvider(null);
    }
  };

  const isBusy = submitStatus === "loading" || loadingProvider !== null;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#f7f5f0] lg:grid lg:grid-cols-[1.08fr_1fr]">
      <aside className="hidden lg:block lg:min-h-screen">
        <AuthCanvas />
      </aside>

      <main className="flex min-h-screen flex-col justify-center px-5 py-8 sm:px-8 lg:px-14">
        <motion.div
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : { opacity: 0, y: 12, filter: "blur(6px)" }
          }
          animate={
            shouldReduceMotion
              ? { opacity: 1 }
              : { opacity: 1, y: 0, filter: "blur(0px)" }
          }
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[440px]"
        >
          <div className="mb-6 lg:hidden">
            <LajurLogo tone="dark" size="sm" />
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6">
              <div
                role="tablist"
                aria-label="Pilih mode autentikasi"
                className="mb-5 grid grid-cols-2 rounded-xl bg-zinc-100 p-1"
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
                      className={`relative min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                        active
                          ? "text-zinc-900"
                          : "text-zinc-600 hover:text-zinc-900"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="auth-mode-pill"
                          transition={
                            shouldReduceMotion
                              ? { duration: 0 }
                              : { type: "spring", stiffness: 380, damping: 32 }
                          }
                          className="absolute inset-0 rounded-lg bg-white shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
                {mode === "login"
                  ? "Masuk ke papan kerjamu"
                  : "Buat akun Lajur baru"}
              </h1>
              <p className="mt-1.5 text-sm text-zinc-600">
                {mode === "login"
                  ? "Lanjutkan tugas yang sudah tersimpan di lajurmu."
                  : "Atur daftar tugas pribadi dalam satu papan kerja."}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {PROVIDER_META.map((provider) => {
                const isProviderLoading = loadingProvider === provider.id;
                return (
                  <button
                    key={provider.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSocialLogin(provider.id)}
                    className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isProviderLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-zinc-700" />
                    ) : (
                      <ProviderIcon provider={provider.id} />
                    )}
                    <span>{provider.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-zinc-200" />
              <span className="text-xs font-medium text-zinc-600">
                atau pakai email
              </span>
              <div className="h-px flex-1 bg-zinc-200" />
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleEmailSubmit} noValidate className="space-y-4">
              <AnimatePresence initial={false}>
                {mode === "register" && (
                  <motion.div
                    key="name-field"
                    initial={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, height: 0 }
                    }
                    animate={
                      shouldReduceMotion
                        ? { opacity: 1 }
                        : { opacity: 1, height: "auto" }
                    }
                    exit={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, height: 0 }
                    }
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <div className="pb-1">
                      <label
                        htmlFor="auth-name"
                        className="mb-1.5 block text-sm font-medium text-zinc-800"
                      >
                        Nama lengkap
                      </label>
                      <input
                        id="auth-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          setFieldErrors((prev) => ({
                            ...prev,
                            name: undefined,
                          }));
                          resetErrorOnEdit();
                        }}
                        aria-invalid={Boolean(fieldErrors.name)}
                        aria-describedby={
                          fieldErrors.name ? "auth-name-error" : undefined
                        }
                        placeholder="Fabian Syah"
                        className="min-h-[44px] w-full rounded-xl border border-zinc-400 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-[#c2410c]"
                      />
                      {fieldErrors.name && (
                        <p
                          id="auth-name-error"
                          className="mt-1.5 text-xs font-medium text-red-700"
                        >
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-sm font-medium text-zinc-800"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    resetErrorOnEdit();
                  }}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    fieldErrors.email ? "auth-email-error" : undefined
                  }
                  placeholder="nama@email.com"
                  className="min-h-[44px] w-full rounded-xl border border-zinc-400 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-[#c2410c]"
                />
                {fieldErrors.email && (
                  <p
                    id="auth-email-error"
                    className="mt-1.5 text-xs font-medium text-red-700"
                  >
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-sm font-medium text-zinc-800"
                >
                  Kata sandi
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((prev) => ({
                        ...prev,
                        password: undefined,
                      }));
                      resetErrorOnEdit();
                    }}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password ? "auth-password-error" : undefined
                    }
                    placeholder="Minimal 8 karakter"
                    className="min-h-[44px] w-full rounded-xl border border-zinc-400 bg-white py-2 pr-12 pl-3.5 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-[#c2410c]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    className="absolute top-1/2 right-1 flex h-[40px] w-[40px] -translate-y-1/2 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p
                    id="auth-password-error"
                    className="mt-1.5 text-xs font-medium text-red-700"
                  >
                    {fieldErrors.password}
                  </p>
                )}

                <AnimatePresence initial={false}>
                  {mode === "register" && password.length > 0 && (
                    <motion.ul
                      key="password-rules"
                      initial={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, height: 0 }
                      }
                      animate={
                        shouldReduceMotion
                          ? { opacity: 1 }
                          : { opacity: 1, height: "auto" }
                      }
                      exit={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, height: 0 }
                      }
                      className="mt-2.5 space-y-1 overflow-hidden text-xs"
                    >
                      {passwordRules.map((rule) => (
                        <li
                          key={rule.label}
                          className={`flex items-center gap-1.5 ${
                            rule.met ? "text-emerald-700" : "text-zinc-600"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{rule.label}</span>
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>

              <motion.button
                type="submit"
                disabled={isBusy}
                animate={
                  submitStatus === "error" && !shouldReduceMotion
                    ? { x: [0, -6, 6, -4, 4, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.35 }}
                className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${
                  submitStatus === "success"
                    ? "bg-emerald-700"
                    : submitStatus === "error"
                      ? "bg-red-700 hover:bg-red-800"
                      : "bg-[#c2410c] hover:bg-[#9a3412]"
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {submitStatus === "loading" && (
                    <motion.span
                      key="loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="inline-flex items-center gap-2"
                    >
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Memproses...</span>
                    </motion.span>
                  )}
                  {submitStatus === "success" && (
                    <motion.span
                      key="success"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="inline-flex items-center gap-2"
                    >
                      <Check className="h-4 w-4" />
                      <span>
                        {mode === "login"
                          ? "Berhasil masuk, membuka papan..."
                          : "Akun dibuat, membuka papan..."}
                      </span>
                    </motion.span>
                  )}
                  {(submitStatus === "idle" || submitStatus === "error") && (
                    <motion.span
                      key={submitStatus}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      {submitStatus === "error"
                        ? "Periksa data dan coba lagi"
                        : mode === "login"
                          ? "Masuk ke Lajur"
                          : "Buat Akun Lajur"}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </form>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
