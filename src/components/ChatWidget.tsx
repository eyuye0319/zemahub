// src/components/ChatWidget.tsx
// The AI chat assistant: a floating button in the bottom-right corner that opens a chat panel.
import React, { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../i18n/translations';

interface ChatWidgetProps {
  currentLang: Language;
}

export default function ChatWidget({ currentLang }: ChatWidgetProps) {
  const t = translations[currentLang];
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-3">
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
