import { useNavigate } from "react-router-dom";
import { motion, type Variants } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Cpu,
  Hand,
  ScanEye,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { Background } from "../components/layout/Background";
import { Logo } from "../components/layout/Logo";
import { Button } from "../components/ui/Button";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 26 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

const FEATURES = [
  {
    icon: WifiOff,
    title: "Офлайн",
    text: "Модель, WASM и интерфейс кэшируются в PWA. Жест распознаётся даже без сети.",
  },
  {
    icon: Cpu,
    title: "On-device",
    text: "MediaPipe Hands и TensorFlow.js работают в браузере. Видео не покидает устройство.",
  },
  {
    icon: ScanEye,
    title: "AI Vision",
    text: "21 ключевая точка кисти, окно из 30 кадров и лёгкая нейросеть — ответ за миллисекунды.",
  },
] as const;

const STEPS = [
  {
    title: "Покажите жест",
    text: "Встаньте в кадр и удержите жест полсекунды — камера сама найдёт ладонь.",
  },
  {
    title: "Модель читает движение",
    text: "21 точка кисти превращается в 63 нормализованных координаты — без привязки к свету и фону.",
  },
  {
    title: "Текст появляется сразу",
    text: "Крупный результат, уверенность распознавания и история последних жестов.",
  },
] as const;

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen">
      <Background />

      <header className="sticky top-0 z-50 border-b border-white/5 bg-zinc-950/60 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />

          <nav className="hidden items-center gap-1 md:flex">
            <button
              type="button"
              onClick={() => scrollToId("features")}
              className="rounded-lg px-3 py-2 text-sm text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
            >
              Возможности
            </button>
            <button
              type="button"
              onClick={() => scrollToId("how")}
              className="rounded-lg px-3 py-2 text-sm text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
            >
              Как работает
            </button>
          </nav>

          <Button size="sm" onClick={() => navigate("/app")}>
            Открыть приложение
            <ArrowUpRight size={14} />
          </Button>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <div className="grid items-center gap-16 lg:grid-cols-[1.05fr_0.95fr]">
            <motion.div initial="hidden" animate="show" variants={fadeUp}>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-1 text-[11px] font-medium text-emerald-300">
                <Sparkles size={12} />
                Казахский жестовый язык · офлайн
              </span>

              <h1 className="mt-6 text-balance text-5xl font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl">
                Мост между{" "}
                <span className="bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-300 bg-clip-text text-transparent">
                  жестом
                </span>{" "}
                и словом.
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
                <span className="text-zinc-200">Köpir</span> распознаёт жесты КЖЯ прямо в
                браузере и превращает их в текст. Без облака, без задержек и без интернета.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button size="lg" onClick={() => navigate("/app")}>
                  Начать работу
                  <ArrowRight size={17} />
                </Button>
                <Button size="lg" variant="secondary" onClick={() => scrollToId("features")}>
                  Посмотреть возможности
                </Button>
              </div>

              <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-500">
                {["Работает офлайн", "Данные не покидают устройство", "10 жестов КЖЯ"].map(
                  (item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <Check size={13} className="text-emerald-400/80" />
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </motion.div>

            {/* Демо-карточка распознавания */}
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="relative mx-auto w-full max-w-md"
            >
              <div className="absolute -inset-8 rounded-[3rem] bg-emerald-500/10 blur-3xl" />

              <div className="relative rounded-3xl border border-white/10 bg-zinc-900/50 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.24em] text-zinc-500">
                    <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-emerald-400" />
                    Live
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] uppercase tracking-wider text-zinc-400">
                    AI · on-device
                  </span>
                </div>

                <div className="mt-9 text-center">
                  <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-zinc-500">
                    Распознано
                  </p>
                  <p className="mt-2 text-6xl font-semibold tracking-tight text-white">сәлем</p>
                  <p className="mt-1 text-base text-emerald-300">привет</p>
                </div>

                <div className="mt-9">
                  <div className="flex items-baseline justify-between text-[10px] uppercase tracking-wider">
                    <span className="text-zinc-500">Уверенность</span>
                    <span className="tabular-nums text-zinc-300">96%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-[96%] rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400" />
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/5 pt-4 text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                  <span className="flex items-center gap-1.5">
                    <Hand size={12} className="text-emerald-400/80" />
                    21 точка
                  </span>
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck size={12} className="text-emerald-400/80" />
                    0 KB в облако
                  </span>
                </div>
              </div>

              <div className="absolute -right-4 -top-5 hidden animate-float items-center gap-2 rounded-2xl border border-white/10 bg-zinc-900/80 px-3 py-2 text-[11px] text-zinc-300 shadow-xl backdrop-blur-xl sm:flex">
                <Cpu size={13} className="text-emerald-300" />
                MediaPipe Hands
              </div>
              <div className="absolute -bottom-5 -left-4 hidden animate-float items-center gap-2 rounded-2xl border border-white/10 bg-zinc-900/80 px-3 py-2 text-[11px] text-zinc-300 shadow-xl backdrop-blur-xl [animation-delay:1.6s] sm:flex">
                <WifiOff size={13} className="text-emerald-300" />
                работает без сети
              </div>
            </motion.div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-emerald-400/80">
              Возможности
            </p>
            <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Технология, которой не нужен сервер
            </h2>
            <p className="mt-3 text-zinc-400">
              Всё, что видит камера, обрабатывается на устройстве — быстро и приватно.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {FEATURES.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <motion.article
                  key={feature.title}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, margin: "-80px" }}
                  variants={fadeUp}
                  transition={{ delay: i * 0.08 }}
                  className="group relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/50 p-6 backdrop-blur-md transition-colors hover:border-white/20"
                >
                  <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-emerald-500/10 blur-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  <span className="relative grid h-11 w-11 place-items-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
                    <Icon size={20} />
                  </span>
                  <h3 className="relative mt-5 text-lg font-semibold text-white">
                    {feature.title}
                  </h3>
                  <p className="relative mt-2 text-sm leading-relaxed text-zinc-400">
                    {feature.text}
                  </p>
                </motion.article>
              );
            })}
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-emerald-400/80">
                Как это работает
              </p>
              <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Три шага до перевода
              </h2>
              <p className="mt-3 max-w-sm text-zinc-400">
                Никакой настройки: откройте камеру и покажите жест.
              </p>
            </div>

            <ol className="space-y-3">
              {STEPS.map((step, i) => (
                <motion.li
                  key={step.title}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, margin: "-60px" }}
                  variants={fadeUp}
                  transition={{ delay: i * 0.08 }}
                  className="flex gap-5 rounded-3xl border border-white/10 bg-zinc-900/40 p-5 backdrop-blur-md"
                >
                  <span className="font-mono text-sm text-emerald-400/70">
                    0{i + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-medium text-white">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-400">{step.text}</p>
                  </div>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/50 p-8 backdrop-blur-md sm:p-12">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-teal-500/10 blur-3xl" />

            <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-balance text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  Попробуйте Köpir в браузере
                </h2>
                <p className="mt-2 max-w-lg text-sm text-zinc-400">
                  Камера, распознавание и сбор датасета — всё на этом устройстве.
                </p>
              </div>
              <Button size="lg" onClick={() => navigate("/app")}>
                Открыть приложение
                <ArrowUpRight size={17} />
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-xs text-zinc-600 sm:flex-row sm:px-6">
          <span>Köpir · QolBelgisi — сурдопереводчик КЖЯ</span>
          <span>Работает офлайн · данными остаются у вас</span>
        </div>
      </footer>
    </div>
  );
}
