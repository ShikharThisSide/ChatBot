import Link from "next/link";
import { ArrowRight, Bot, ShieldCheck, Sparkles, Zap } from "lucide-react";
import type { ReactNode } from "react";

export default function HomePage() {
  return (
    <main className="min-h-screen px-4 py-6 md:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-7xl flex-col rounded-[36px] border border-white/10 bg-white/10 p-6 backdrop-blur-2xl md:p-10">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-white/50">PulseChat</p>
            <h1 className="mt-2 text-4xl font-semibold text-white md:text-6xl">
              Viral-grade conversations,
              <span className="block bg-gradient-to-r from-cyan-300 via-white to-fuchsia-300 bg-clip-text text-transparent">
                human or AI.
              </span>
            </h1>
          </div>
          <Link
            href="/chat"
            className="hidden rounded-full border border-white/10 bg-white/10 px-5 py-3 text-sm font-medium text-white backdrop-blur-xl md:inline-flex"
          >
            Open app
          </Link>
        </div>

        <div className="mt-10 grid flex-1 items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="max-w-2xl text-lg leading-8 text-white/68">
              A premium real-time messaging experience with AI companionship, instant delivery receipts, presence,
              smart replies, reactions, search, and an interface that feels like iMessage, WhatsApp, and Discord had
              a luxury redesign.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {[
                "Real-time Socket.io messaging",
                "AI personalities",
                "JWT auth + MongoDB",
                "Typing + presence",
                "Search + reactions"
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm text-white/78"
                >
                  {item}
                </span>
              ))}
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              <FeatureCard icon={<Zap size={18} />} title="Instant flow" text="Live updates, smooth animations, lazy-loaded conversations." />
              <FeatureCard icon={<Bot size={18} />} title="Nova AI" text="Emotionally aware AI chat with personality switching." />
              <FeatureCard icon={<ShieldCheck size={18} />} title="Ready to scale" text="Structured backend, auth, validation, and receipts." />
            </div>
          </div>

          <div className="relative">
            <div className="absolute -left-10 top-8 h-36 w-36 animate-float rounded-full bg-cyan-400/25 blur-3xl" />
            <div className="absolute -bottom-6 right-0 h-44 w-44 animate-float rounded-full bg-fuchsia-500/20 blur-3xl" />

            <div className="relative rounded-[34px] border border-white/10 bg-slate-950/45 p-5 shadow-2xl backdrop-blur-2xl">
              <div className="mb-4 flex items-center justify-between">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-white/70">
                  <Sparkles size={14} />
                  Premium chat preview
                </div>
                <Link
                  href="/chat"
                  className="inline-flex items-center gap-2 rounded-full bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950"
                >
                  Enter app
                  <ArrowRight size={16} />
                </Link>
              </div>

              <div className="space-y-3">
                <PreviewBubble side="left" tone="secondary" text="Hey, can we turn this launch into something people obsess over?" />
                <PreviewBubble side="right" tone="primary" text="Already on it. Real-time chat, reactions, AI companion, and a UI that feels premium." />
                <PreviewBubble side="left" tone="ai" text="Nova: I can keep the vibe warm, witty, supportive, or serious. Your call." />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function FeatureCard({
  icon,
  title,
  text
}: {
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-[28px] border border-white/10 bg-white/10 p-5 backdrop-blur-xl">
      <div className="mb-3 inline-flex rounded-2xl bg-white/10 p-3 text-white">{icon}</div>
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-white/60">{text}</p>
    </div>
  );
}

function PreviewBubble({
  side,
  tone,
  text
}: {
  side: "left" | "right";
  tone: "primary" | "secondary" | "ai";
  text: string;
}) {
  const styles = {
    primary: "bg-gradient-to-br from-cyan-400 to-blue-500 text-white ml-auto",
    secondary: "bg-white/10 text-white",
    ai: "bg-gradient-to-br from-fuchsia-500/80 to-violet-500/80 text-white"
  } as const;

  return (
    <div className={`flex ${side === "right" ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] rounded-[26px] px-4 py-3 text-sm leading-6 ${styles[tone]}`}>{text}</div>
    </div>
  );
}
