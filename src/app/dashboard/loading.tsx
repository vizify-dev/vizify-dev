export default function DashboardLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading My Resumes"
      className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#e0eee9_0%,_#eff5f2_48%,_#eff5f2_100%)]"
    >
      <header className="flex min-h-16 items-center justify-between gap-5 border-b border-[#d8e4df] bg-white/90 px-5 backdrop-blur-md sm:px-10">
        <div className="h-7 w-20 animate-pulse rounded-md bg-[#dce9e4]" />
        <nav aria-hidden="true" className="hidden h-16 items-center gap-7 sm:flex">
          <div className="h-4 w-20 animate-pulse rounded bg-[#dce9e4]" />
          <div className="h-4 w-16 animate-pulse rounded bg-[#e7efeb]" />
          <div className="h-4 w-16 animate-pulse rounded bg-[#e7efeb]" />
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden h-[38px] w-28 animate-pulse rounded-full bg-[#dce9e4] sm:block" />
          <div className="h-10 w-28 animate-pulse rounded-full border border-[#dce9e4] bg-white" />
        </div>
      </header>

      <section className="min-h-[calc(100vh-64px)] px-5 py-9 sm:px-8 sm:py-10">
        <div className="mx-auto max-w-[925px]">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="h-11 w-56 animate-pulse rounded-lg bg-[#dce9e4]" />
              <div className="mt-3 h-4 w-72 max-w-full animate-pulse rounded bg-[#e1ece7]" />
            </div>
            <div className="flex gap-2.5">
              <div className="h-[38px] w-[138px] animate-pulse rounded-full border border-[#d1e0da] bg-white/80" />
              <div className="h-[38px] w-[128px] animate-pulse rounded-full bg-[#bdd3ca]" />
            </div>
          </div>

          <div className="mt-6 h-[102px] animate-pulse rounded-2xl border border-[#d1e0da] bg-white/65" />
        </div>
      </section>

      <p className="sr-only" role="status">
        Loading My Resumes
      </p>
    </main>
  );
}
