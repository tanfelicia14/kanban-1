import { Suspense } from "react";
import { redirect } from "next/navigation";
import AuthScreen from "@/app/components/auth/auth-screen";
import { configuredSocialProviders } from "@/lib/auth";
import { getServerSession } from "@/lib/session";

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getServerSession();
  if (session) {
    redirect("/board");
  }

  const params = await searchParams;

  return (
    <AuthScreen
      initialMode="login"
      configuredProviders={configuredSocialProviders}
      oauthError={params.error ?? null}
    />
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f5f0] text-sm text-zinc-600">
          Menyiapkan halaman masuk...
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
