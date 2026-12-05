import { Suspense } from "react";
import { redirect } from "next/navigation";
import AuthScreen from "@/app/components/auth/auth-screen";
import { configuredSocialProviders } from "@/lib/auth";
import { getServerSession } from "@/lib/session";

async function RegisterContent() {
  const session = await getServerSession();
  if (session) {
    redirect("/board");
  }

  return (
    <AuthScreen
      initialMode="register"
      configuredProviders={configuredSocialProviders}
    />
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f5f0] text-sm text-zinc-600">
          Menyiapkan halaman daftar...
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
