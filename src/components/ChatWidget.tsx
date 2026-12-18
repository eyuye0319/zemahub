// src/components/ChatWidget.tsx
// The AI chat assistant: a floating button in the bottom-right corner that opens a chat panel.
import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { ChatMessage, Language } from '../types';
import { translations } from '../i18n/translations';
import EthiopianCross from './EthiopianCross';

interface ChatWidgetProps {
  currentLang: Language;
}

export default function ChatWidget({ currentLang }: ChatWidgetProps) {
  const t = translations[currentLang];
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-3">
      {isOpen && (
        <div className="w-[min(24rem,calc(100vw-2rem))] h-[min(36rem,calc(100vh-6rem))] bg-[#1C050B] text-parchment-100 border border-gold-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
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
            <button
              onClick={() => setIsOpen(false)}
              title={t.chatClose}
              className="p-2 rounded-lg text-parchment-400 hover:text-white hover:bg-burgundy-900/60 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Conversation */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <Bubble role="assistant">{t.chatWelcome}</Bubble>
            {messages.map((m, i) => (
              <Bubble key={i} role={m.role}>{m.text}</Bubble>
            ))}
          </div>
        </div>
      )}

      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group flex items-center gap-2 h-14 pl-4 pr-5 rounded-full bg-gradient-to-br from-burgundy-700 to-burgundy-900 text-gold-300 border border-gold-500/60 shadow-xl gold-glow hover:from-burgundy-600 hover:to-burgundy-800 transition-all cursor-pointer"
        >
          <MessageCircle className="w-6 h-6" />
          <span className="text-sm font-semibold">{t.chatOpen}</span>
        </button>
      )}
    </div>
  );
}

interface BubbleProps {
  key?: React.Key;
  role: ChatMessage['role'];
  children?: React.ReactNode;
}

function Bubble({ role, children }: BubbleProps) {
  const mine = role === 'user';
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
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
