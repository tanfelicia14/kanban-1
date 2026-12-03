export default function ProfileLoading() {
  return (
    <div aria-busy="true" aria-label="Memuat profil pengguna">
      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-6">
            <div className="h-9 w-24 animate-pulse rounded-lg bg-zinc-200" />
            <div className="flex gap-2">
              <div className="h-10 w-28 animate-pulse rounded-lg bg-zinc-100" />
              <div className="h-10 w-20 animate-pulse rounded-lg bg-zinc-200" />
            </div>
          </div>
          <div className="h-10 w-24 animate-pulse rounded-lg bg-zinc-200" />
        </div>
      </div>

      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <div className="animate-pulse rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-6">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-zinc-200" />
              <div className="space-y-2">
                <div className="h-5 w-40 rounded bg-zinc-200" />
                <div className="h-4 w-52 rounded bg-zinc-100" />
              </div>
            </div>
            <div className="h-10 w-32 rounded-xl bg-zinc-200" />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="h-24 rounded-xl bg-zinc-100" />
            <div className="h-24 rounded-xl bg-zinc-100" />
          </div>

          <div className="mt-6 space-y-2.5">
            <div className="h-4 w-44 rounded bg-zinc-200" />
            <div className="h-8 w-36 rounded-lg bg-zinc-100" />
          </div>
        </div>
      </main>
    </div>
  );
}
