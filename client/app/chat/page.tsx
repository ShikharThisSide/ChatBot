"use client";

import { AuthPanel } from "@/components/chat/auth-panel";
import { ChatShell } from "@/components/chat/chat-shell";
import { useChatStore } from "@/hooks/useChatStore";

export default function ChatPage() {
  const token = useChatStore((state) => state.token);

  if (!token) {
    return (
      <main className="grid min-h-screen place-items-center p-4">
        <div className="grid w-full max-w-6xl gap-6 lg:grid-cols-[1fr_420px]">
          <section className="hidden rounded-[36px] border border-white/10 bg-white/10 p-10 backdrop-blur-2xl lg:block">
            <p className="text-xs uppercase tracking-[0.35em] text-white/45">Live, social, premium</p>
            <h1 className="mt-4 text-5xl font-semibold text-white">A messaging app that actually has a pulse.</h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-white/65">
              Presence, typing, AI companionship, modern gradients, reactions, uploads, and a layout built to feel
              addictive on desktop and mobile.
            </p>
          </section>
          <AuthPanel />
        </div>
      </main>
    );
  }

  return <ChatShell />;
}
