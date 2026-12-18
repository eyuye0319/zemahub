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

/** Removes Markdown the model sometimes adds anyway (the chat shows plain text). */
function tidy(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')            // **bold**
    .replace(/(^|\s)[*_](\S[^*_\n]*?)[*_](?=\s|[.,;:!?)]|$)/g, '$1$2') // *italic* / _italic_
    .replace(/^#{1,6}\s+/gm, '')                // # headings
    .replace(/^\s*[*-]\s+/gm, '• ')             // * or - bullets
    .replace(/^[\s•*–—-]+$/gm, '')               // bullet left alone where a card was
    .replace(/^\s*[–—-]\s+/, '')                 // dash right after a card
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Splits a reply into text and [[mezmur:id]] / [[film:id]] references, which are shown as playable cards. */
export function splitReply(reply: string): ReplyPart[] {
  const parts: ReplyPart[] = [];
  const pattern = /\[\[(mezmur|film):([^\]\s]+)\]\]/g;
  let last = 0;
  for (const match of reply.matchAll(pattern)) {
    const before = tidy(reply.slice(last, match.index));
    if (before) parts.push({ kind: 'text', text: before });
    parts.push({ kind: 'media', mediaType: match[1] as 'mezmur' | 'film', id: match[2] });
    last = match.index! + match[0].length;
  }
  const rest = tidy(reply.slice(last));
  if (rest) parts.push({ kind: 'text', text: rest });
  return parts;
}

// ---------------- Voice messages ---------------- //

/** True when this browser can record from the microphone. */
export const canRecordVoice = () =>
  typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** Sends a recorded voice message to the server and returns the words that were spoken. */
export async function transcribeVoice(recording: Blob, lang: Language): Promise<string> {
  const { text } = await api<{ text: string }>('/api/chat/transcribe', {
    method: 'POST',
    body: { audio: await toBase64(recording), mimeType: recording.type, lang }
  });
  return text;
}
