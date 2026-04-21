export type Personality = "supportive" | "fun" | "serious";

export interface MemberUser {
  _id?: string;
  id?: string;
  name: string;
  email?: string;
  avatar?: string;
  statusMessage?: string;
  lastSeenAt?: string;
}

export interface Chat {
  _id: string;
  type: "direct" | "group" | "ai";
  title?: string;
  avatar?: string;
  updatedAt: string;
  aiConfig?: {
    enabled: boolean;
    personality: Personality;
  };
  members: Array<{
    user: MemberUser;
    role: "owner" | "member";
  }>;
  lastMessageId?: Message;
}

export interface Message {
  _id: string;
  body: string;
  kind: "text" | "image" | "file" | "audio" | "system" | "ai";
  deliveryStatus: "sent" | "delivered" | "seen";
  createdAt: string;
  editedAt?: string;
  deletedAt?: string;
  attachment?: {
    url: string;
    name: string;
    mimeType: string;
  };
  sender: MemberUser & { _id?: string; id?: string };
  reactions: Array<{ emoji: string; user: string }>;
  readBy: Array<{ user: string; seenAt: string }>;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

