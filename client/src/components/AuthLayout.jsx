// components/AuthLayout.jsx
// -----------------------------------------------------------------------
// Purpose: Shared layout for public auth pages. Adds a branded panel,
// a stronger visual hierarchy, and a consistent card shell for forms.
// -----------------------------------------------------------------------

const defaultHighlights = [
  { title: "Instant setup", text: "Create an account and jump into a meeting in seconds." },
  { title: "Live collaboration", text: "Video, chat, screen share, and whiteboard in one place." },
  { title: "Mobile friendly", text: "A responsive layout that stays clean on small screens." },
];

const AuthLayout = ({ badge, title, description, highlights = defaultHighlights, footer, children }) => {
  return (
    <div className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.2),_transparent_34%),radial-gradient(circle_at_top_right,_rgba(16,185,129,0.16),_transparent_28%),linear-gradient(135deg,_#07111f_0%,_#0b1729_48%,_#111827_100%)] px-4 py-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 opacity-60">
        <div className="absolute left-[-7rem] top-20 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="absolute right-[-8rem] top-32 h-72 w-72 rounded-full bg-emerald-300/10 blur-3xl" />
        <div className="absolute bottom-[-6rem] left-1/3 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-6xl items-center">
        <div className="grid w-full gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="hidden overflow-hidden rounded-[2rem] border border-white/10 bg-white/8 p-8 text-white shadow-2xl shadow-slate-950/40 backdrop-blur xl:block">
            <div className="flex h-full flex-col justify-between gap-8">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-cyan-100">
                  {badge}
                </div>
                <h1 className="mt-6 max-w-xl text-5xl font-semibold leading-tight text-white">
                  {title}
                </h1>
                <p className="mt-5 max-w-xl text-base leading-7 text-slate-300">
                  {description}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {highlights.map((item) => (
                  <div key={item.title} className="rounded-2xl border border-white/10 bg-slate-950/25 p-4">
                    <div className="text-sm font-semibold text-white">{item.title}</div>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{item.text}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/30 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Built for teams</p>
                    <p className="mt-2 text-lg font-semibold text-white">Everything you need to launch a session.</p>
                  </div>
                  <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-right">
                    <p className="text-xs uppercase tracking-[0.22em] text-cyan-100">Live rooms</p>
                    <p className="text-2xl font-semibold text-white">24/7</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="flex items-center justify-center">
            <div className="w-full max-w-lg rounded-[2rem] border border-white/10 bg-white/95 p-6 shadow-2xl shadow-slate-950/30 backdrop-blur sm:p-8">
              <div className="mb-6 xl:hidden">
                <div className="inline-flex items-center rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200">
                  {badge}
                </div>
                <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
                <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
              </div>

              {children}

              {footer ? <div className="mt-6 border-t border-slate-200 pt-5">{footer}</div> : null}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;