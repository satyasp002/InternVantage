export function FooterWordmark() {
  return (
    <footer className="no-print mt-auto border-t border-hairline bg-canvas overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <span className="mono-eyebrow text-body-muted">
          INTERNVANTAGE · XIM UNIVERSITY · DOMAIN A3 PPO CONVERSION ENGINE
        </span>
        <span className="mono-eyebrow text-body-muted">
          ZERO-PII VERIFIED INTELLIGENCE · [S] BENCHMARK / [P] PRIMARY SENIOR
        </span>
      </div>
      <div className="w-full select-none pointer-events-none px-2 pb-2 overflow-hidden">
        <div
          aria-hidden="true"
          className="text-center font-sans font-medium tracking-[-0.04em] leading-[0.86] text-[#ebebeb]"
          style={{ fontSize: "clamp(48px, 13.5vw, 196px)" }}
        >
          InternVantage
        </div>
      </div>
    </footer>
  );
}
