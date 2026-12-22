/** Geometry-matched loader for the resume editor. */
export function EditorShellSkeleton({ immediate }: { immediate?: boolean } = {}) {
  return (
    <div
      className={`${immediate ? "" : "skeleton-delayed "}flex min-h-dvh flex-col bg-[#f7f8fc]`}
      aria-busy="true"
      aria-label="Loading editor"
    >
      <header className="relative z-10 grid min-h-16 grid-cols-[minmax(180px,1fr)_auto_minmax(180px,1fr)] items-center gap-4 border-b border-[#d8e4df] bg-[#eff7ff]/95 px-4 backdrop-blur-md max-[700px]:grid-cols-[1fr_auto] max-[700px]:grid-rows-[48px_44px] max-[700px]:gap-x-2 max-[700px]:gap-y-0 sm:px-8 lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="h-6 w-[72px] shrink-0 animate-pulse rounded-md bg-[#d5e2df]" />
          <div className="h-8 w-px shrink-0 bg-[#d8e4df]" />
          <div className="min-w-0">
            <div className="h-4 w-32 animate-pulse rounded bg-[#d5e2df]" />
            <div className="mt-1.5 h-3 w-24 animate-pulse rounded bg-[#e1ebe7]" />
          </div>
        </div>

        <nav
          aria-hidden="true"
          className="flex items-center gap-1 justify-self-center rounded-full border border-[#d8e4df] bg-[#eaf1ee] p-1 max-[700px]:col-span-2 max-[700px]:row-start-2"
        >
          <div className="h-9 w-14 animate-pulse rounded-full bg-white shadow-sm" />
          <div className="h-8 w-16 animate-pulse rounded-full bg-[#dce8e3]" />
          <div className="h-8 w-24 animate-pulse rounded-full bg-[#dce8e3]" />
        </nav>

        <div className="flex min-w-0 items-center justify-end gap-2 max-[700px]:col-start-2 max-[700px]:row-start-1">
          <div className="hidden h-9 w-[76px] animate-pulse rounded-full bg-[#dce8e3] min-[720px]:block" />
          <div className="h-9 w-[112px] animate-pulse rounded-full border border-[#d1e0da] bg-white" />
          <div className="hidden h-9 w-[128px] animate-pulse rounded-full bg-[#bdd3ca] min-[900px]:block" />
        </div>
      </header>

      <main className="mx-auto flex w-full flex-1 justify-center px-4 py-4 sm:px-8 lg:px-6">
        <div className="resume-fluid-shell w-full">
          <div className="mx-auto min-h-[calc(100vh-100px)] w-full max-w-[800px] overflow-hidden rounded-xl border border-[#dce4e1] bg-white px-8 py-10 shadow-[0_8px_30px_-22px_rgba(16,32,43,0.24)] sm:px-14 sm:py-14">
            <div className="mx-auto flex max-w-[570px] flex-col items-center">
              <div className="h-9 w-64 max-w-full animate-pulse rounded-md bg-[#dce9e4]" />
              <div className="mt-3 h-4 w-40 animate-pulse rounded bg-[#e1ebe7]" />
              <div className="mt-4 h-3 w-80 max-w-full animate-pulse rounded bg-[#e8efec]" />
            </div>
            <div className="mx-auto mt-9 max-w-[570px] space-y-7">
              {[0, 1, 2, 3].map((section) => (
                <div key={section}>
                  <div className="h-3 w-24 animate-pulse rounded bg-[#cdded6]" />
                  <div className="mt-3 h-3 w-full animate-pulse rounded bg-[#e7eeeb]" />
                  <div className="mt-2 h-3 w-[88%] animate-pulse rounded bg-[#edf2f0]" />
                  <div className="mt-2 h-3 w-[72%] animate-pulse rounded bg-[#edf2f0]" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      <p className="sr-only" role="status">
        Loading editor
      </p>
    </div>
  );
}
