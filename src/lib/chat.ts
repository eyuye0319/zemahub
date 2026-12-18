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
