export function App() {
  return (
    <main className="min-h-[100dvh] flex items-center justify-center px-6 py-10">
      <section
        aria-label="TORA Foundation"
        className="w-full max-w-lg rounded-[var(--tora-radius-bento)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] p-8 shadow-[var(--tora-shadow-card)]"
      >
        <div className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--tora-bg-surface-muted)] px-4 py-2 text-xs font-semibold tracking-wide text-[var(--tora-text-secondary)]">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full bg-[var(--tora-accent-primary)]"
          />
          <span>LOCAL-FIRST QUIZ WORKSPACE</span>
        </div>

        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[var(--tora-text-primary)]">
          TORA
        </h1>
        <p className="mt-2 text-base leading-relaxed text-[var(--tora-text-secondary)]">
          Bộ khung kỹ thuật và hệ thiết kế đã sẵn sàng. Các màn hình chức năng sẽ được
          chốt đặc tả trong phiên <code className="font-[var(--tora-font-mono)]">/grill-me</code>.
        </p>

        <div className="mt-6 flex items-center justify-between gap-4 border-t border-[var(--tora-border-subtle)] pt-5 text-xs font-[var(--tora-font-mono)] text-[var(--tora-text-muted)]">
          <span>Vite + React + TS + Tailwind</span>
          <span className="rounded-full bg-[var(--tora-accent-primary)] px-3 py-1 font-semibold text-[var(--tora-text-on-accent)]">
            Foundation Ready
          </span>
        </div>
      </section>
    </main>
  )
}

export default App
