// src/lib/chat.ts
// Browser side of the AI chat assistant: talks to /api/chat.

import { api } from './api';
import { ChatMessage, ChatResponse, Language } from '../types';

export async function isChatAvailable(): Promise<boolean> {
  try {
    const { enabled } = await api<{ enabled: boolean }>('/api/chat/status');
    return enabled;
  } catch {
    return false;
  }
}

export async function sendChat(messages: ChatMessage[], lang: Language): Promise<string> {
  const { reply } = await api<ChatResponse>('/api/chat', { method: 'POST', body: { messages, lang } });
  return reply;
}

export type ReplyPart =
  | { kind: 'text'; text: string }
  | { kind: 'media'; mediaType: 'mezmur' | 'film'; id: string };

/** Splits a reply into text and [[mezmur:id]] / [[film:id]] references, which are shown as playable cards. */
export function splitReply(reply: string): ReplyPart[] {
  const parts: ReplyPart[] = [];
  const pattern = /\[\[(mezmur|film):([^\]\s]+)\]\]/g;
  let last = 0;
  for (const match of reply.matchAll(pattern)) {
    const before = reply.slice(last, match.index).trim();
    if (before) parts.push({ kind: 'text', text: before });
    parts.push({ kind: 'media', mediaType: match[1] as 'mezmur' | 'film', id: match[2] });
    last = match.index! + match[0].length;
  }
  const rest = reply.slice(last).trim();
  if (rest) parts.push({ kind: 'text', text: rest });
  return parts;
}
