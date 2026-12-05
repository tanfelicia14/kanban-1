export default function BoardLoading() {
  return (
    <div aria-busy="true" aria-label="Memuat papan tugas">
      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-6">
            <div className="h-9 w-24 animate-pulse rounded-lg bg-zinc-200" />
            <div className="flex gap-2">
              <div className="h-10 w-28 animate-pulse rounded-lg bg-zinc-200" />
              <div className="h-10 w-20 animate-pulse rounded-lg bg-zinc-100" />
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="hidden h-10 w-36 animate-pulse rounded-lg bg-zinc-100 sm:block" />
            <div className="h-10 w-24 animate-pulse rounded-lg bg-zinc-200" />
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-6 py-6">
        <div className="mb-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <div className="h-11 w-full animate-pulse rounded-lg bg-white sm:max-w-md" />
          <div className="h-11 w-full animate-pulse rounded-lg bg-zinc-200 sm:w-32" />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[0, 1, 2].map((col) => (
            <div
              key={col}
              className="flex min-h-75 animate-pulse flex-col rounded-xl border-t-4 border-zinc-300 bg-white/80 p-3 shadow-sm"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="h-5 w-28 rounded bg-zinc-200" />
                <div className="h-9 w-24 rounded-lg bg-zinc-200" />
              </div>
              <div className="flex flex-col gap-3">
                <div className="rounded-lg border-l-4 border-l-zinc-300 bg-white p-3 shadow-xs">
                  <div className="mb-2 flex justify-between gap-2">
                    <div className="h-4 w-36 rounded bg-zinc-200" />
                    <div className="h-4 w-12 rounded-full bg-zinc-200" />
                  </div>
                  <div className="mb-3 h-3 w-48 rounded bg-zinc-100" />
                  <div className="flex gap-2">
                    <div className="h-8 w-16 rounded-lg bg-zinc-100" />
                    <div className="h-8 w-16 rounded-lg bg-zinc-100" />
                  </div>
                </div>
                <div className="rounded-lg border-l-4 border-l-zinc-300 bg-white p-3 shadow-xs">
                  <div className="mb-2 flex justify-between gap-2">
                    <div className="h-4 w-32 rounded bg-zinc-200" />
                    <div className="h-4 w-12 rounded-full bg-zinc-200" />
                  </div>
                  <div className="mb-3 h-3 w-40 rounded bg-zinc-100" />
                  <div className="flex gap-2">
                    <div className="h-8 w-16 rounded-lg bg-zinc-100" />
                    <div className="h-8 w-16 rounded-lg bg-zinc-100" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
