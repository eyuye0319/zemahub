// src/components/ChatWidget.tsx
// The AI chat assistant: a floating button in the bottom-right corner that opens a chat panel.
import React, { useEffect, useRef, useState } from 'react';
import { Film, Loader2, MessageCircle, Mic, Music2, Play, RotateCcw, Send, Square, X } from 'lucide-react';
import { ChatMessage, Language, Mezmur, SpiritualFilm } from '../types';
import { translations } from '../i18n/translations';
import EthiopianCross from './EthiopianCross';
import { canRecordVoice, isChatAvailable, sendChat, splitReply, transcribeVoice } from '../lib/chat';
import { ApiError } from '../lib/api';

const STORAGE_KEY = 'zemahub_chat';
const MAX_RECORDING_SECONDS = 60;

function loadConversation(): ChatMessage[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter(m => (m?.role === 'user' || m?.role === 'assistant') && typeof m.text === 'string') : [];
  } catch {
    return [];
  }
}

interface ChatWidgetProps {
  currentLang: Language;
  mezmurs: Mezmur[];
  films: SpiritualFilm[];
  onSelectMedia: (item: Mezmur | SpiritualFilm, type: 'mezmur' | 'film') => void;
}

export default function ChatWidget({ currentLang, mezmurs, films, onSelectMedia }: ChatWidgetProps) {
  const t = translations[currentLang];
  const [isOpen, setIsOpen] = useState(false);
  const [isAvailable, setIsAvailable] = useState(false);
  // Kept for this browser tab only (sessionStorage), so a conversation survives page changes and reloads.
  const [messages, setMessages] = useState<ChatMessage[]>(loadConversation);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // ---- Voice messages: record, let Gemini write down the words, put them in the message box ----
  const [voice, setVoice] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const startRecording = async () => {
    setError(null);
    if (!canRecordVoice()) {
      setError(t.chatVoiceUnsupported);
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError(t.chatMicDenied);
      return;
    }
    const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = async () => {
      stream.getTracks().forEach(track => track.stop());
      recorderRef.current = null;
      const recording = new Blob(chunks, { type: recorder.mimeType });
      if (!recording.size) {
        setVoice('idle');
        return;
      }
      setVoice('transcribing');
      try {
        const text = await transcribeVoice(recording, currentLang);
        if (text) {
          setDraft(prev => (prev.trim() ? `${prev.trim()} ${text}` : text));
          inputRef.current?.focus();
        } else {
          setError(t.chatVoiceEmpty);
        }
      } catch (err) {
        setError(!(err instanceof ApiError) ? t.chatOffline : err.status === 429 ? t.chatBusy : t.chatVoiceEmpty);
      } finally {
        setVoice('idle');
      }
    };
    recorderRef.current = recorder;
    recorder.start();
    setSeconds(0);
    setVoice('recording');
  };

  const stopRecording = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  };

  // Recording timer, with an automatic stop so voice messages stay small.
  useEffect(() => {
    if (voice !== 'recording') return;
    const timer = window.setInterval(() => setSeconds(s => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [voice]);

  useEffect(() => {
    if (seconds >= MAX_RECORDING_SECONDS) stopRecording();
  }, [seconds]);

  // Closing the panel stops any recording in progress.
  useEffect(() => {
    if (!isOpen) stopRecording();
  }, [isOpen]);

  // Focus the message box when the panel opens; Escape closes it.
  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {}
  }, [messages]);

  // Grow the message box with its text (typed or spoken), up to its maximum height.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft, voice, isOpen]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, isSending, isOpen]);

  // The server reports whether a Gemini key is configured; without one the button stays hidden.
  useEffect(() => {
    let active = true;
    isChatAvailable().then(ok => {
      if (active) setIsAvailable(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || isSending) return;
    const conversation: ChatMessage[] = [...messages, { role: 'user', text: message }];
    setMessages(conversation);
    setDraft('');
    setError(null);
    setIsSending(true);
    try {
      const reply = await sendChat(conversation, currentLang);
      if (reply) setMessages([...conversation, { role: 'assistant', text: reply }]);
      else setError(t.chatError);
    } catch (err) {
      // Errors are shown as a notice, not saved as assistant replies, so they never go back to Gemini.
      setError(!(err instanceof ApiError) ? t.chatOffline : err.status === 429 ? t.chatBusy : t.chatError);
    } finally {
      setIsSending(false);
    }
  };

  if (!isAvailable) return null;

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-3">
      {isOpen && (
        <div
          role="dialog"
          aria-label={t.chatTitle}
          className="w-[min(24rem,calc(100vw-2rem))] h-[min(36rem,calc(100vh-6rem))] bg-[#1C050B] text-parchment-100 border border-gold-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-burgundy-950/90 border-b border-gold-500/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-lg bg-gold-500/15 text-gold-400 border border-gold-500/30">
                <EthiopianCross size={18} />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif font-bold text-sm text-gold-300 truncate">{t.chatTitle}</h3>
                <p className="text-[11px] text-parchment-400 truncate">{t.chatSubtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              {messages.length > 0 && (
                <button
                  onClick={() => {
                    setMessages([]);
                    setError(null);
                  }}
                  disabled={isSending}
                  title={t.chatClear}
                  aria-label={t.chatClear}
                  className="p-2 rounded-lg text-parchment-400 hover:text-white hover:bg-burgundy-900/60 disabled:opacity-40 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                title={t.chatClose}
                aria-label={t.chatClose}
                className="p-2 rounded-lg text-parchment-400 hover:text-white hover:bg-burgundy-900/60 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Conversation */}
          <div ref={scrollRef} aria-live="polite" className="flex-1 overflow-y-auto p-4 space-y-3">
            <Bubble role="assistant">{t.chatWelcome}</Bubble>
            {messages.map((m, i) => (
              <Bubble key={i} role={m.role} wide={m.role === 'assistant' && m.text.includes('[[')}>
                {m.role === 'user'
                  ? m.text
                  : splitReply(m.text).map((part, j) => {
                      if (part.kind === 'text') return <p key={j}>{part.text}</p>;
                      const item = part.mediaType === 'mezmur'
                        ? mezmurs.find(x => x.id === part.id)
                        : films.find(x => x.id === part.id);
                      if (!item) return null;
                      return (
                        <MediaCard
                          key={j}
                          item={item}
                          type={part.mediaType}
                          currentLang={currentLang}
                          playLabel={t.chatPlay}
                          onPlay={() => onSelectMedia(item, part.mediaType)}
                        />
                      );
                    })}
              </Bubble>
            ))}
            {error && (
              <p role="alert" className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-xl px-3 py-2">
                {error}
              </p>
            )}
            {isSending && (
              <div className="flex items-center gap-2 text-xs text-parchment-400 pl-1">
                <Loader2 className="w-4 h-4 animate-spin text-gold-400" />
                <span>{t.chatThinking}</span>
              </div>
            )}
          </div>

          {/* Message box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
            className="p-3 border-t border-gold-500/20 bg-burgundy-950/60 flex items-end gap-2"
          >
            {voice !== 'idle' ? (
              <div
                role="status"
                className="flex-1 min-w-0 flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#12030A] border border-gold-500/25 text-sm text-parchment-300"
              >
                {voice === 'recording' ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse flex-shrink-0" />
                    <span className="truncate">{t.chatListening}</span>
                    <span className="ml-auto flex-shrink-0 tabular-nums text-parchment-500">
                      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
                    </span>
                  </>
                ) : (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-gold-400 flex-shrink-0" />
                    <span className="truncate">{t.chatTranscribing}</span>
                  </>
                )}
              </div>
            ) : (
            <textarea
              ref={inputRef}
              aria-label={t.chatPlaceholder}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send(draft);
                }
              }}
              rows={1}
              maxLength={1000}
              placeholder={t.chatPlaceholder}
              className="flex-1 resize-none max-h-28 px-3 py-2.5 rounded-xl bg-[#12030A] border border-gold-500/25 text-sm text-parchment-100 placeholder:text-parchment-500 focus:outline-none focus:border-gold-400"
            />
            )}
            <button
              type="button"
              onClick={voice === 'recording' ? stopRecording : startRecording}
              disabled={voice === 'transcribing' || isSending}
              title={voice === 'recording' ? t.chatVoiceStop : t.chatVoiceStart}
              aria-label={voice === 'recording' ? t.chatVoiceStop : t.chatVoiceStart}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                voice === 'recording'
                  ? 'bg-rose-600 border-rose-400 text-white hover:bg-rose-500 animate-pulse'
                  : 'bg-transparent border-gold-500/40 text-gold-300 hover:bg-gold-500/10 hover:border-gold-400'
              }`}
            >
              {voice === 'recording' ? <Square className="w-5 h-5 fill-current" /> : <Mic className="w-5 h-5" />}
            </button>
            <button
              type="submit"
              disabled={!draft.trim() || isSending || voice !== 'idle'}
              title={t.chatSend}
              aria-label={t.chatSend}
              className="p-2.5 rounded-xl bg-gold-500 text-burgundy-950 hover:bg-gold-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
          <p className="px-3 pb-2.5 bg-burgundy-950/60 text-[10px] leading-snug text-parchment-500 text-center">
            {t.chatDisclaimer}
          </p>
        </div>
      )}

      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          aria-label={t.chatOpen}
          className="group flex items-center justify-center gap-2 h-14 w-14 sm:w-auto sm:pl-4 sm:pr-5 rounded-full bg-gradient-to-br from-burgundy-700 to-burgundy-900 text-gold-300 border border-gold-500/60 shadow-xl gold-glow hover:from-burgundy-600 hover:to-burgundy-800 transition-all cursor-pointer"
        >
          <MessageCircle className="w-6 h-6" />
          <span className="hidden sm:inline text-sm font-semibold">{t.chatOpen}</span>
        </button>
      )}
    </div>
  );
}

interface BubbleProps {
  key?: React.Key;
  role: ChatMessage['role'];
  children?: React.ReactNode;
  /** Replies with item cards use the full width so titles have room. */
  wide?: boolean;
}

interface MediaCardProps {
  key?: React.Key;
  item: Mezmur | SpiritualFilm;
  type: 'mezmur' | 'film';
  currentLang: Language;
  playLabel: string;
  onPlay: () => void;
}

function MediaCard({ item, type, currentLang, playLabel, onPlay }: MediaCardProps) {
  const title = currentLang === 'am' ? item.titleAmharic : item.titleEnglish;
  const byline = type === 'mezmur'
    ? (currentLang === 'am' ? (item as Mezmur).singerAmharic : (item as Mezmur).singerEnglish)
    : (currentLang === 'am' ? (item as SpiritualFilm).directorAmharic : (item as SpiritualFilm).directorEnglish);
  const Icon = type === 'mezmur' ? Music2 : Film;
  return (
    <button
      onClick={onPlay}
      title={playLabel}
      className="my-2 w-full flex items-center gap-3 p-2 bg-[#12030A] hover:bg-burgundy-900/80 border border-gold-500/25 rounded-xl text-left transition-all group cursor-pointer"
    >
      <img src={item.thumbnailUrl} alt="" className="w-16 h-11 object-cover rounded-lg border border-gold-500/30 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="font-serif font-bold text-xs text-parchment-100 truncate group-hover:text-gold-300">{title}</p>
        <p className="text-[11px] text-parchment-400 truncate flex items-center gap-1">
          <Icon className="w-3 h-3 flex-shrink-0" />
          <span className="truncate">{byline}</span>
        </p>
      </div>
      <span className="p-1.5 rounded-lg bg-gold-500 text-burgundy-950 group-hover:bg-gold-400 flex-shrink-0">
        <Play className="w-3.5 h-3.5 fill-current" />
      </span>
    </button>
  );
}

function Bubble({ role, children, wide }: BubbleProps) {
  const mine = role === 'user';
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`${wide ? 'w-full' : 'max-w-[85%]'} px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
          mine
            ? 'bg-gold-500 text-burgundy-950 rounded-br-md'
            : 'bg-burgundy-950/80 text-parchment-100 border border-gold-500/20 rounded-bl-md'
        }`}
      >
        {children}
      </div>
    </div>
  );
}
