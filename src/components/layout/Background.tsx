/**
 * Фон приложения: глубокий zinc-950 + едва заметные градиентные пятна
 * и растворённая сетка. Фиксированный слой, не участвует в скролле.
 */
export function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-zinc-950">
      <div className="absolute -top-48 left-1/2 h-[38rem] w-[38rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-[120px]" />
      <div className="absolute -right-40 top-1/3 h-[30rem] w-[30rem] rounded-full bg-teal-500/[0.08] blur-[110px]" />
      <div className="absolute -left-40 bottom-0 h-[26rem] w-[26rem] rounded-full bg-indigo-500/[0.07] blur-[120px]" />
      <div className="absolute inset-0 bg-grid-faint mask-radial opacity-60" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.07),transparent_55%)]" />
    </div>
  );
}
