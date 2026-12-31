export default function DashboardSkeleton() {
  return (
    <div
      className="flex min-h-screen animate-pulse bg-slate-50 motion-reduce:animate-none"
      aria-busy="true"
    >
      <p className="sr-only" role="status" aria-live="polite">
        Loading dashboard...
      </p>

      {/* Sidebar placeholder */}
      <aside
        className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-5 py-6 lg:flex"
        aria-hidden="true"
      >
        <div className="flex items-center gap-3 border-b border-slate-100 pb-7">
          <div className="h-10 w-10 rounded-xl bg-slate-200" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-28 rounded bg-slate-200" />
            <div className="h-2.5 w-20 rounded bg-slate-100" />
          </div>
        </div>

        <div className="mt-8 space-y-3">
          <div className="h-2.5 w-20 rounded bg-slate-100" />
          <div className="flex h-10 items-center gap-3 rounded-lg bg-blue-50 px-3">
            <div className="h-4 w-4 rounded bg-blue-200" />
            <div className="h-2.5 w-24 rounded bg-blue-200" />
          </div>
          <div className="flex h-10 items-center gap-3 px-3">
            <div className="h-4 w-4 rounded bg-slate-200" />
            <div className="h-2.5 w-20 rounded bg-slate-200" />
          </div>
        </div>

        <div className="mt-10 space-y-3">
          <div className="h-2.5 w-24 rounded bg-slate-100" />
          <div className="flex h-10 items-center gap-3 px-3">
            <div className="h-4 w-4 rounded bg-slate-200" />
            <div className="h-2.5 w-28 rounded bg-slate-200" />
          </div>
          <div className="flex h-10 items-center gap-3 px-3">
            <div className="h-4 w-4 rounded bg-slate-200" />
            <div className="h-2.5 w-24 rounded bg-slate-200" />
          </div>
        </div>

        <div className="mt-10 rounded-xl border border-slate-100 p-4">
          <div className="h-2.5 w-24 rounded bg-slate-200" />
          <div className="mt-3 h-2 w-full rounded bg-slate-100" />
          <div className="mt-2 h-2 w-3/4 rounded bg-slate-100" />
        </div>

        <div className="mt-auto pt-16">
          <div className="flex items-center gap-3 border-t border-slate-100 pt-5">
            <div className="h-9 w-9 rounded-full bg-slate-200" />
            <div className="flex-1 space-y-2">
              <div className="h-2.5 w-24 rounded bg-slate-200" />
              <div className="h-2 w-16 rounded bg-slate-100" />
            </div>
          </div>
        </div>
      </aside>

      {/* Main content placeholder */}
      <main className="min-w-0 flex-1">
        {/* Header */}
        <header
          className="flex min-h-[76px] items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8"
          aria-hidden="true"
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-slate-100 lg:hidden" />
            <div className="space-y-2">
              <div className="h-2 w-28 rounded bg-slate-100" />
              <div className="h-3 w-20 rounded bg-slate-200" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden space-y-2 sm:block">
              <div className="ml-auto h-2.5 w-28 rounded bg-slate-200" />
              <div className="ml-auto h-2 w-20 rounded bg-slate-100" />
            </div>
            <div className="h-9 w-9 rounded-full bg-slate-200" />
          </div>
        </header>

        <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-10">
          {/* Page heading and actions */}
          <section
            className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"
            aria-hidden="true"
          >
            <div className="space-y-3">
              <div className="h-2.5 w-36 rounded bg-blue-100" />
              <div className="h-8 w-64 max-w-full rounded bg-slate-200 sm:w-80" />
              <div className="h-3 w-60 max-w-full rounded bg-slate-100 sm:w-80" />
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="h-10 w-32 rounded-lg bg-blue-100" />
              <div className="h-10 w-32 rounded-lg border border-slate-200 bg-white" />
            </div>
          </section>

          {/* Statistic cards */}
          <section
            className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            aria-hidden="true"
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <div className="h-3 w-24 rounded bg-slate-100" />
                  <div className="h-9 w-9 rounded-lg bg-slate-100" />
                </div>
                <div className="mt-5 h-7 w-14 rounded bg-slate-200" />
                <div className="mt-3 h-2.5 w-36 max-w-full rounded bg-slate-100" />
              </div>
            ))}
          </section>

          {/* Analytics cards */}
          <section className="mt-9 space-y-6" aria-hidden="true">
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <div className="min-h-[286px] rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <div className="h-3 w-36 rounded bg-slate-200" />
                    <div className="h-2.5 w-44 rounded bg-slate-100" />
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-slate-100" />
                </div>
                <div className="mt-8 flex items-end justify-between gap-4">
                  <div className="space-y-3">
                    <div className="h-12 w-24 rounded bg-slate-200" />
                    <div className="h-2.5 w-28 rounded bg-slate-100" />
                  </div>
                  <div className="space-y-2 pb-1">
                    <div className="ml-auto h-3 w-16 rounded bg-slate-200" />
                    <div className="h-2.5 w-24 rounded bg-slate-100" />
                  </div>
                </div>
                <div className="mt-7 h-3 w-full rounded-full bg-slate-100" />
                <div className="mt-5 flex justify-between">
                  <div className="h-2.5 w-24 rounded bg-slate-100" />
                  <div className="h-2.5 w-20 rounded bg-slate-100" />
                </div>
              </div>

              <div className="min-h-[286px] rounded-xl border border-slate-200 bg-white p-6">
                <div className="space-y-2">
                  <div className="h-3 w-40 rounded bg-slate-200" />
                  <div className="h-2.5 w-52 max-w-full rounded bg-slate-100" />
                </div>
                <div className="mt-5 flex flex-col items-center justify-center gap-6 sm:flex-row">
                  <div className="h-40 w-40 shrink-0 rounded-full border-[18px] border-slate-100" />
                  <div className="w-full space-y-5 sm:max-w-40">
                    {Array.from({ length: 3 }).map((_, index) => (
                      <div key={index} className="flex items-center justify-between gap-5">
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                          <div className="h-2.5 w-16 rounded bg-slate-100" />
                        </div>
                        <div className="h-2.5 w-5 rounded bg-slate-200" />
                      </div>
                    ))}
                    <div className="border-t border-slate-100 pt-3">
                      <div className="h-2 w-full rounded bg-slate-100" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Deadline overview */}
            <div>
              <div className="mb-4 space-y-2">
                <div className="h-4 w-36 rounded bg-slate-200" />
                <div className="h-2.5 w-64 max-w-full rounded bg-slate-100" />
              </div>
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="h-3 w-20 rounded bg-slate-100" />
                      <div className="h-9 w-9 rounded-lg bg-slate-100" />
                    </div>
                    <div className="mt-4 h-7 w-10 rounded bg-slate-200" />
                    <div className="mt-2 h-2.5 w-32 max-w-full rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            </div>

            {/* Task progress overview */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
                <div className="space-y-2">
                  <div className="h-3.5 w-44 rounded bg-slate-200" />
                  <div className="h-2.5 w-56 max-w-full rounded bg-slate-100" />
                </div>
                <div className="h-2.5 w-28 rounded bg-slate-100" />
              </div>
              <div className="divide-y divide-slate-100">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-3 w-48 max-w-full rounded bg-slate-200" />
                      <div className="h-2.5 w-64 max-w-full rounded bg-slate-100" />
                    </div>
                    <div className="flex items-center gap-5">
                      <div className="h-6 w-20 rounded-full bg-slate-100" />
                      <div className="h-2.5 w-20 rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Task table */}
          <section
            className="mt-9 overflow-hidden rounded-xl border border-slate-200 bg-white"
            aria-hidden="true"
          >
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="space-y-2">
                <div className="h-4 w-24 rounded bg-slate-200" />
                <div className="h-2.5 w-56 max-w-full rounded bg-slate-100" />
              </div>
              <div className="h-2.5 w-28 rounded bg-slate-100" />
            </div>

            <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:px-6">
              <div className="h-10 w-full rounded-lg border border-slate-100 bg-slate-50 sm:max-w-sm" />
              <div className="h-10 w-full rounded-lg border border-slate-100 bg-slate-50 sm:w-44" />
            </div>

            <div className="space-y-0 divide-y divide-slate-100 p-5 sm:px-6">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex min-h-[72px] items-center justify-between gap-5 py-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-3 w-48 max-w-full rounded bg-slate-200" />
                    <div className="h-2.5 w-64 max-w-full rounded bg-slate-100" />
                  </div>
                  <div className="hidden h-3 w-28 rounded bg-slate-100 md:block" />
                  <div className="hidden h-3 w-24 rounded bg-slate-100 lg:block" />
                  <div className="h-7 w-24 rounded-full bg-slate-100" />
                  <div className="hidden h-7 w-14 rounded bg-slate-100 sm:block" />
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 px-6 py-4">
              <div className="h-2.5 w-32 rounded bg-slate-100" />
            </div>
          </section>

          <footer className="mt-8 flex justify-between border-t border-slate-200 pt-5" aria-hidden="true">
            <div className="h-2.5 w-36 rounded bg-slate-100" />
            <div className="h-2.5 w-28 rounded bg-slate-100" />
          </footer>
        </div>
      </main>
    </div>
  );
}
