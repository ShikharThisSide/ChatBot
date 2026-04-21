"use client";

import { create } from "zustand";
import type { Chat, Message, User } from "@/lib/types";

interface ChatState {
  token: string | null;
  user: User | null;
  chats: Chat[];
  activeChatId: string | null;
  messagesByChat: Record<string, Message[]>;
  typingByChat: Record<string, string[]>;
  presence: Record<string, "online" | "offline">;
  smartReplies: string[];
  setAuth: (token: string, user: User) => void;
  logout: () => void;
  setChats: (chats: Chat[]) => void;
  setActiveChat: (chatId: string) => void;
  setMessages: (chatId: string, messages: Message[]) => void;
  upsertMessage: (chatId: string, message: Message) => void;
  removeMessage: (chatId: string, messageId: string) => void;
  setTypingState: (chatId: string, userId: string, active: boolean) => void;
  setPresence: (userId: string, status: "online" | "offline") => void;
  setSmartReplies: (replies: string[]) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  token: null,
  user: null,
  chats: [],
  activeChatId: null,
  messagesByChat: {},
  typingByChat: {},
  presence: {},
  smartReplies: [],
  setAuth: (token, user) => set({ token, user }),
  logout: () =>
    set({
      token: null,
      user: null,
      chats: [],
      activeChatId: null,
      messagesByChat: {},
      typingByChat: {},
      presence: {},
      smartReplies: []
    }),
  setChats: (chats) =>
    set((state) => ({
      chats,
      activeChatId: state.activeChatId ?? chats[0]?._id ?? null
    })),
  setActiveChat: (chatId) => set({ activeChatId: chatId }),
  setMessages: (chatId, messages) =>
    set((state) => ({
      messagesByChat: { ...state.messagesByChat, [chatId]: messages }
    })),
  upsertMessage: (chatId, message) =>
    set((state) => {
      const current = state.messagesByChat[chatId] ?? [];
      const next = current.some((entry) => entry._id === message._id)
        ? current.map((entry) => (entry._id === message._id ? message : entry))
        : [...current, message];

      return {
        messagesByChat: { ...state.messagesByChat, [chatId]: next },
        chats: state.chats.map((chat) =>
          chat._id === chatId ? { ...chat, lastMessageId: message, updatedAt: message.createdAt } : chat
        )
      };
    }),
  removeMessage: (chatId, messageId) =>
    set((state) => ({
      messagesByChat: {
        ...state.messagesByChat,
        [chatId]: (state.messagesByChat[chatId] ?? []).filter((item) => item._id !== messageId)
      }
    })),
  setTypingState: (chatId, userId, active) =>
    set((state) => {
      const current = state.typingByChat[chatId] ?? [];
      const next = active
        ? Array.from(new Set([...current, userId]))
        : current.filter((id) => id !== userId);

      return {
        typingByChat: { ...state.typingByChat, [chatId]: next }
      };
    }),
  setPresence: (userId, status) =>
    set((state) => ({
      presence: { ...state.presence, [userId]: status }
    })),
  setSmartReplies: (smartReplies) => set({ smartReplies })
}));

