import OpenAI from "openai";
import { env } from "../config/env";

const openai = env.OPENAI_API_KEY ? new OpenAI({ apiKey: env.OPENAI_API_KEY }) : null;

const PERSONALITIES = {
  supportive:
    "You are Nova, an emotionally aware AI companion. You sound warm, thoughtful, and reassuring. Validate feelings gently, ask good follow-up questions, and keep responses natural.",
  fun:
    "You are Nova, a witty and playful AI companion. You use light humor, playful phrasing, and uplifting energy while staying emotionally intelligent and helpful.",
  serious:
    "You are Nova, a grounded and clear AI companion. You sound calm, insightful, and precise while still being empathetic and human."
} as const;

export async function generateAiReply(input: {
  message: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  personality: keyof typeof PERSONALITIES;
}) {
  if (!openai) {
    return fallbackReply(input.message, input.personality);
  }

  const response = await openai.chat.completions.create({
    model: env.OPENAI_MODEL,
    messages: [
      {
        role: "system",
        content: `${PERSONALITIES[input.personality]} Use natural pacing, subtle empathy, and avoid sounding robotic.`
      },
      ...input.history.map((entry) => ({ role: entry.role, content: entry.content })),
      {
        role: "user",
        content: input.message
      }
    ],
    temperature: 0.9
  });

  return response.choices[0]?.message?.content || fallbackReply(input.message, input.personality);
}

export async function generateSmartReplies(lastMessage: string) {
  if (!openai) {
    return [
      "That actually sounds great.",
      "Give me two minutes and I’m in.",
      `Tell me more about "${lastMessage.slice(0, 18)}..."`
    ];
  }

  const response = await openai.chat.completions.create({
    model: env.OPENAI_MODEL,
    messages: [
      {
        role: "system",
        content:
          "Generate exactly three concise smart reply suggestions for a messaging app. Return plain text lines only, no numbering."
      },
      {
        role: "user",
        content: lastMessage
      }
    ],
    temperature: 0.8
  });

  return (response.choices[0]?.message?.content || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 3);
}

function fallbackReply(message: string, personality: keyof typeof PERSONALITIES) {
  const prefix = {
    supportive: "I’m here with you.",
    fun: "Okay, that has excellent main-character energy.",
    serious: "Here’s the clearest read on it."
  }[personality];

  return `${prefix} You said: "${message}". Add your OpenAI API key to unlock fully dynamic AI replies, but the chat flow is already wired and ready.`;
}
