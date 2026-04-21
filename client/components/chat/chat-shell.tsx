"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  CheckCheck,
  ImageIcon,
  Mic,
  MoonStar,
  Paperclip,
  Pencil,
  Search,
  SendHorizonal,
  SmilePlus,
  Trash2
} from "lucide-react";
import Image from "next/image";
import type { MutableRefObject } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { api, setApiToken } from "@/lib/api";
import { connectSocket, disconnectSocket, getSocket } from "@/lib/socket";
import type { Chat, Message, Personality } from "@/lib/types";
import { formatTime } from "@/lib/utils";
import { useChatStore } from "@/hooks/useChatStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const REACTIONS = ["❤️", "😂", "🔥", "👏", "🥹"];
const PERSONALITY_BLURBS: Record<Personality, string> = {
  supportive: "Calm, emotionally aware, caring energy",
  fun: "Playful, witty, and charmingly chaotic",
  serious: "Focused, thoughtful, and deeply clear"
};

export function ChatShell() {
  const {
    token,
    user,
    chats,
    activeChatId,
    messagesByChat,
    typingByChat,
    presence,
    smartReplies,
    setChats,
    setActiveChat,
    setMessages,
    upsertMessage,
    setTypingState,
    setPresence,
    setSmartReplies,
    logout
  } = useChatStore();
  const [loading, setLoading] = useState(true);
  const [composer, setComposer] = useState("");
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<Message[]>([]);
  const [personality, setPersonality] = useState<Personality>("supportive");
  const [editing, setEditing] = useState<Message | null>(null);
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const activeChat = chats.find((chat) => chat._id === activeChatId) ?? null;
  const messages = activeChat ? messagesByChat[activeChat._id] ?? [] : [];
  const typingUsers = activeChat ? typingByChat[activeChat._id] ?? [] : [];

  const filteredChats = useMemo(() => {
    if (!search) return chats;
    return chats.filter((chat) => {
      const label = resolveChatTitle(chat, user?.id);
      return label.toLowerCase().includes(search.toLowerCase());
    });
  }, [chats, search, user?.id]);

  useEffect(() => {
    const storedToken = localStorage.getItem("pulsechat-token");
    const storedUser = localStorage.getItem("pulsechat-user");

    if (storedToken && storedUser && !token) {
      setApiToken(storedToken);
      useChatStore.getState().setAuth(storedToken, JSON.parse(storedUser));
    }
  }, [token]);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      void Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!token) return;

    setApiToken(token);
    const socket = connectSocket(token);

    socket.on("message:new", (message: Message & { chat?: string }) => {
      const chatId = (message as Message & { chat?: string }).chat || activeChatId;
      if (chatId) {
        upsertMessage(chatId, message);
        if (resolveUserId(message.sender) !== user?.id) {
          playPop(audioContextRef);
          if (document.hidden && "Notification" in window && Notification.permission === "granted") {
            new Notification(resolveChatTitle(activeChat ?? chats[0] ?? fallbackChat(), user?.id), {
              body: message.body
            });
          }
        }
      }
    });
    socket.on("message:updated", (message: Message & { chat?: string }) => {
      const chatId = (message as Message & { chat?: string }).chat || activeChatId;
      if (chatId) upsertMessage(chatId, message);
    });
    socket.on("typing:update", (payload: { chatId: string; userId: string; active: boolean }) => {
      setTypingState(payload.chatId, payload.userId, payload.active);
    });
    socket.on("presence:changed", (payload: { userId: string; status: "online" | "offline" }) => {
      setPresence(payload.userId, payload.status);
    });
    socket.on("message:status", ({ messageId, status }: { messageId: string; status: Message["deliveryStatus"] }) => {
      const message = messages.find((entry) => entry._id === messageId);
      if (message && activeChatId) {
        upsertMessage(activeChatId, { ...message, deliveryStatus: status });
      }
    });

    return () => {
      disconnectSocket();
    };
  }, [token, activeChatId, activeChat, chats, messages, setPresence, setTypingState, upsertMessage, user?.id]);

  useEffect(() => {
    if (!token) return;

    async function bootstrap() {
      setLoading(true);
      const { data } = await api.get<Chat[]>("/chats");
      setChats(data);
      setLoading(false);
    }

    void bootstrap();
  }, [token, setChats]);

  useEffect(() => {
    if (!activeChatId) return;
    const currentChatId = activeChatId;

    async function fetchMessages() {
      const { data } = await api.get<Message[]>(`/chats/${currentChatId}/messages`);
      setMessages(currentChatId, data);
      getSocket()?.emit("chat:join", currentChatId);
    }

    void fetchMessages();
  }, [activeChatId, setMessages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const last = messages.at(-1);
    if (!last || !activeChatId) return;

    void api.post(`/chats/messages/${last._id}/seen`);
    getSocket()?.emit("message:seen", { messageId: last._id, chatId: activeChatId, userId: user?.id });
  }, [messages, activeChatId, user?.id]);

  async function handleCreateChat(type: "direct" | "group" | "ai") {
    const { data } = await api.post<Chat>("/chats", {
      type,
      title: type === "group" ? "Design Crew" : undefined,
      personality
    });
    setChats([data, ...chats]);
    setActiveChat(data._id);
  }

  async function handleSendMessage(body?: string) {
    if (!activeChatId || !(body || composer).trim()) return;
    const text = (body || composer).trim();

    if (editing) {
      const { data } = await api.patch<Message>(`/chats/messages/${editing._id}`, { body: text });
      upsertMessage(activeChatId, data);
      getSocket()?.emit("message:updated", { chatId: activeChatId, message: data });
      setEditing(null);
    } else {
      const { data } = await api.post<Message>(`/chats/${activeChatId}/messages`, { body: text });
      upsertMessage(activeChatId, data);
      getSocket()?.emit("message:send", { chatId: activeChatId, message: data });
      getSocket()?.emit("message:delivered", { chatId: activeChatId, messageId: data._id });
      playPop(audioContextRef, 620);

      if (activeChat?.type === "ai") {
        const { data: aiMessage } = await api.post<Message>(`/chats/${activeChatId}/ai-reply`, { message: text });
        upsertMessage(activeChatId, aiMessage);
      }
    }

    setComposer("");
  }

  async function handleSmartReplies() {
    const text = messages.at(-1)?.body;
    if (!text) return;
    const { data } = await api.post<string[]>("/chats/smart-replies", { text });
    setSmartReplies(data);
  }

  async function handleSearchMessages(query: string) {
    setSearch(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    const { data } = await api.get<Message[]>(`/chats/search?q=${encodeURIComponent(query)}`);
    setSearchResults(data);
  }

  async function handleReaction(messageId: string, emoji: string) {
    if (!activeChatId) return;
    const { data } = await api.post<Message>(`/chats/messages/${messageId}/reactions`, { emoji });
    upsertMessage(activeChatId, data);
    getSocket()?.emit("message:reaction", { chatId: activeChatId, message: data });
  }

  async function handleDelete(messageId: string) {
    if (!activeChatId) return;
    await api.delete(`/chats/messages/${messageId}`);
    const message = messages.find((entry) => entry._id === messageId);
    if (message) {
      upsertMessage(activeChatId, {
        ...message,
        body: "Message deleted",
        deletedAt: new Date().toISOString()
      });
    }
  }

  async function handleFileUpload(file: File) {
    if (!activeChatId) return;
    const formData = new FormData();
    formData.append("file", file);
    setUploading(true);
    try {
      const { data: attachment } = await api.post("/chats/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      const { data: message } = await api.post<Message>(`/chats/${activeChatId}/messages`, {
        body: file.name,
        kind: file.type.startsWith("image/") ? "image" : "file",
        attachment
      });
      upsertMessage(activeChatId, message);
    } finally {
      setUploading(false);
    }
  }

  function handleTyping(value: string) {
    setComposer(value);
    if (!activeChatId) return;
    getSocket()?.emit("typing:start", { chatId: activeChatId });
    window.clearTimeout((handleTyping as typeof handleTyping & { timer?: number }).timer);
    (handleTyping as typeof handleTyping & { timer?: number }).timer = window.setTimeout(() => {
      getSocket()?.emit("typing:stop", { chatId: activeChatId });
    }, 1200);
  }

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-white/70">Loading conversations...</div>;
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.18),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(217,70,239,0.18),_transparent_24%)] p-4 md:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-7xl grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
        <aside className="rounded-[30px] border border-white/10 bg-white/10 p-4 backdrop-blur-2xl">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.32em] text-white/45">PulseChat</p>
              <h1 className="text-2xl font-semibold text-white">Inbox</h1>
            </div>
            <ThemeToggle />
          </div>

          <div className="space-y-3">
            <Input placeholder="Search chats or people..." value={search} onChange={(e) => void handleSearchMessages(e.target.value)} />
            <div className="grid grid-cols-3 gap-2">
              <Button className="bg-white/10 shadow-none" onClick={() => void handleCreateChat("direct")}>
                Human
              </Button>
              <Button className="bg-white/10 shadow-none" onClick={() => void handleCreateChat("group")}>
                Group
              </Button>
              <Button className="bg-white/10 shadow-none" onClick={() => void handleCreateChat("ai")}>
                AI
              </Button>
            </div>

            <div className="rounded-3xl border border-white/10 bg-black/10 p-3 text-white/80">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Bot size={16} />
                Nova personality
              </div>
              <select
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-3 py-3 text-sm outline-none"
                value={personality}
                onChange={(e) => setPersonality(e.target.value as Personality)}
              >
                <option value="supportive">Supportive</option>
                <option value="fun">Fun</option>
                <option value="serious">Serious</option>
              </select>
              <p className="mt-2 text-xs text-white/55">{PERSONALITY_BLURBS[personality]}</p>
            </div>
          </div>

          <div className="mt-5 space-y-2">
            {filteredChats.map((chat) => {
              const label = resolveChatTitle(chat, user?.id);
              const otherMember = chat.members.find((member) => resolveUserId(member.user) !== user?.id)?.user;
              const isOnline = otherMember ? presence[resolveUserId(otherMember)] === "online" : false;

              return (
                <button
                  key={chat._id}
                  onClick={() => setActiveChat(chat._id)}
                  className={`w-full rounded-3xl border p-3 text-left transition ${
                    chat._id === activeChatId
                      ? "border-cyan-300/40 bg-cyan-400/15"
                      : "border-white/5 bg-white/5 hover:bg-white/10"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Image
                        src={otherMember?.avatar || chat.avatar || `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(label)}`}
                        alt={label}
                        width={48}
                        height={48}
                        className="h-12 w-12 rounded-2xl object-cover"
                      />
                      <span
                        className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-slate-950 ${
                          isOnline ? "bg-emerald-400" : "bg-white/25"
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-medium text-white">{label}</p>
                        {chat.lastMessageId?.createdAt && (
                          <span className="text-[11px] text-white/40">{formatTime(chat.lastMessageId.createdAt)}</span>
                        )}
                      </div>
                      <p className="truncate text-sm text-white/55">
                        {chat.lastMessageId?.body || (chat.type === "ai" ? "Talk to Nova" : "Start the conversation")}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            onClick={() => {
              localStorage.removeItem("pulsechat-token");
              localStorage.removeItem("pulsechat-user");
              logout();
            }}
            className="mt-6 text-sm text-white/55 transition hover:text-white"
          >
            Log out
          </button>
        </aside>

        <section className="relative overflow-hidden rounded-[30px] border border-white/10 bg-white/10 backdrop-blur-2xl">
          {activeChat ? (
            <div className="grid h-full grid-rows-[auto_1fr_auto]">
              <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-white/10 p-3">
                    {activeChat.type === "ai" ? <MoonStar size={18} className="text-cyan-200" /> : <Bot size={18} className="text-white" />}
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-white">{resolveChatTitle(activeChat, user?.id)}</h2>
                    <p className="text-sm text-white/50">
                      {activeChat.type === "ai"
                        ? `${activeChat.aiConfig?.personality ?? "supportive"} personality`
                        : typingUsers.length > 0
                          ? "typing..."
                          : "Realtime, encrypted-ready, delightfully smooth"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button className="bg-white/10 shadow-none" onClick={() => void handleSmartReplies()}>
                    Smart reply
                  </Button>
                </div>
              </header>

              <div ref={scrollRef} className="overflow-y-auto px-4 py-5 md:px-6">
                <AnimatePresence initial={false}>
                  {messages.map((message) => {
                    const mine = resolveUserId(message.sender) === user?.id;
                    return (
                      <motion.div
                        key={message._id}
                        initial={{ opacity: 0, y: 12, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        className={`mb-4 flex ${mine ? "justify-end" : "justify-start"}`}
                      >
                        <div className={`max-w-[78%] ${mine ? "items-end" : "items-start"} flex flex-col gap-1`}>
                          <div
                            className={`rounded-[28px] px-4 py-3 shadow-xl ${
                              mine
                                ? "bg-gradient-to-br from-cyan-400 to-blue-500 text-white"
                                : message.kind === "ai"
                                  ? "bg-gradient-to-br from-fuchsia-500/80 to-violet-500/80 text-white"
                                  : "bg-white/10 text-white"
                            }`}
                          >
                            {message.attachment?.url && message.kind === "image" && (
                              <Image
                                src={`${process.env.NEXT_PUBLIC_SOCKET_URL}${message.attachment.url}`}
                                alt={message.attachment.name}
                                width={300}
                                height={220}
                                className="mb-3 rounded-2xl object-cover"
                              />
                            )}
                            {message.attachment?.url && message.kind === "file" && (
                              <a
                                className="mb-2 block rounded-2xl bg-black/20 px-3 py-2 text-sm underline"
                                href={`${process.env.NEXT_PUBLIC_SOCKET_URL}${message.attachment.url}`}
                                target="_blank"
                              >
                                {message.attachment.name}
                              </a>
                            )}
                            <p className="whitespace-pre-wrap text-sm leading-6">{message.body}</p>
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-white/45">
                            <span>{formatTime(message.createdAt)}</span>
                            {message.editedAt && <span>edited</span>}
                            {mine && (
                              <span className="inline-flex items-center gap-1">
                                <CheckCheck size={12} />
                                {message.deliveryStatus}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {REACTIONS.map((emoji) => (
                              <button
                                key={emoji}
                                onClick={() => void handleReaction(message._id, emoji)}
                                className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-xs text-white/70"
                              >
                                {emoji}
                              </button>
                            ))}
                            {mine && (
                              <>
                                <button
                                  onClick={() => {
                                    setEditing(message);
                                    setComposer(message.body);
                                  }}
                                  className="rounded-full border border-white/10 bg-white/5 p-1.5 text-white/70"
                                >
                                  <Pencil size={12} />
                                </button>
                                <button
                                  onClick={() => void handleDelete(message._id)}
                                  className="rounded-full border border-white/10 bg-white/5 p-1.5 text-white/70"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>

              <footer className="border-t border-white/10 px-4 py-4 md:px-6">
                {smartReplies.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-2">
                    {smartReplies.map((reply) => (
                      <button
                        key={reply}
                        onClick={() => void handleSendMessage(reply)}
                        className="rounded-full border border-white/10 bg-white/10 px-3 py-2 text-sm text-white/80 transition hover:bg-white/15"
                      >
                        {reply}
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.length > 0 && (
                  <div className="mb-3 rounded-3xl border border-white/10 bg-black/10 p-3">
                    <div className="mb-2 flex items-center gap-2 text-sm font-medium text-white">
                      <Search size={14} />
                      Search results
                    </div>
                    <div className="space-y-2">
                      {searchResults.slice(0, 3).map((result) => (
                        <div key={result._id} className="rounded-2xl bg-white/5 px-3 py-2 text-sm text-white/70">
                          {result.body}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-end gap-3 rounded-[28px] border border-white/10 bg-black/10 p-3">
                  <div className="flex gap-2">
                    <label className="rounded-full border border-white/10 bg-white/10 p-3 text-white/75 transition hover:bg-white/15">
                      <Paperclip size={18} />
                      <input
                        type="file"
                        className="hidden"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) void handleFileUpload(file);
                        }}
                      />
                    </label>
                    <button className="rounded-full border border-white/10 bg-white/10 p-3 text-white/75">
                      <SmilePlus size={18} />
                    </button>
                    <button className="rounded-full border border-white/10 bg-white/10 p-3 text-white/75">
                      <Mic size={18} />
                    </button>
                    <button className="rounded-full border border-white/10 bg-white/10 p-3 text-white/75">
                      <ImageIcon size={18} />
                    </button>
                  </div>

                  <textarea
                    value={composer}
                    onChange={(event) => handleTyping(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        void handleSendMessage();
                      }
                    }}
                    placeholder={
                      activeChat.type === "ai"
                        ? "Talk to Nova like a real companion..."
                        : "Send something witty, warm, or wildly important..."
                    }
                    className="min-h-[56px] flex-1 resize-none bg-transparent px-2 py-3 text-sm text-white outline-none placeholder:text-white/35"
                  />

                  <Button onClick={() => void handleSendMessage()} disabled={uploading}>
                    <SendHorizonal size={16} />
                  </Button>
                </div>
              </footer>
            </div>
          ) : (
            <div className="flex h-full min-h-[70vh] items-center justify-center px-8 text-center">
              <div className="max-w-md">
                <h2 className="text-3xl font-semibold text-white">Pick a chat or spin up Nova AI.</h2>
                <p className="mt-3 text-white/55">
                  Switch between human and AI conversations seamlessly, with reactions, receipts, and that premium messenger feel.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function resolveUserId(user?: { _id?: string; id?: string }) {
  return user?._id || user?.id || "";
}

function resolveChatTitle(chat: Chat, currentUserId?: string) {
  if (chat.title) return chat.title;
  const other = chat.members.find((member) => resolveUserId(member.user) !== currentUserId)?.user;
  return other?.name || "Untitled chat";
}

function fallbackChat(): Chat {
  return {
    _id: "fallback",
    type: "direct",
    members: [],
    updatedAt: new Date().toISOString()
  };
}

function playPop(audioContextRef: MutableRefObject<AudioContext | null>, frequency = 540) {
  if (typeof window === "undefined") return;

  const AudioContextCtor =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return;

  audioContextRef.current = audioContextRef.current || new AudioContextCtor();
  const context = audioContextRef.current;
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.value = 0.02;
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.08);
}
