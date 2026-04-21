"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { api, setApiToken } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useChatStore } from "@/hooks/useChatStore";

export function AuthPanel() {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const setAuth = useChatStore((state) => state.setAuth);

  async function submit() {
    try {
      setLoading(true);
      setError("");
      const endpoint = mode === "signup" ? "/auth/signup" : "/auth/login";
      const { data } = await api.post(endpoint, { name, email, password });
      setApiToken(data.token);
      setAuth(data.token, data.user);
      localStorage.setItem("pulsechat-token", data.token);
      localStorage.setItem("pulsechat-user", JSON.stringify(data.user));
    } catch (err) {
      setError("Could not sign you in. Check your backend and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-white/10 p-8 shadow-2xl backdrop-blur-2xl dark:bg-white/10">
      <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-cyan-400/20 blur-3xl" />
      <div className="absolute -left-6 bottom-0 h-36 w-36 rounded-full bg-fuchsia-500/20 blur-3xl" />
      <div className="relative space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-white/80">
          <Sparkles size={14} />
          Premium real-time + AI companion
        </div>
        <div>
          <h2 className="text-3xl font-semibold text-white">Make chat feel magnetic.</h2>
          <p className="mt-2 text-sm text-white/65">
            Human conversations, AI companionship, reactions, presence, and message magic in one place.
          </p>
        </div>

        {mode === "signup" && (
          <Input
            placeholder="Your display name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        )}
        <Input placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
        <Input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        {error && <p className="text-sm text-rose-300">{error}</p>}

        <Button className="w-full" onClick={submit} disabled={loading}>
          {loading ? "Please wait..." : mode === "signup" ? "Create account" : "Log in"}
        </Button>

        <button
          onClick={() => setMode(mode === "signup" ? "login" : "signup")}
          className="text-sm text-white/70 transition hover:text-white"
        >
          {mode === "signup" ? "Already have an account? Log in" : "Need an account? Sign up"}
        </button>
      </div>
    </div>
  );
}

