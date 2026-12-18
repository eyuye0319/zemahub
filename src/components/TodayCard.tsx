// src/components/TodayCard.tsx
// "Today" on the home page: the Ethiopian date, the day's feast and fast, and mezmurs/films that fit it.
import React, { useMemo } from 'react';
import { CalendarDays, Film, ListMusic, Music2, Play, Sparkles, UtensilsCrossed } from 'lucide-react';
import { Language, Mezmur, SpiritualFilm } from '../types';
import { translations } from '../i18n/translations';
import { formatEthiopian } from '../lib/ethiopianCalendar';
import { churchDay, mediaForDay, nextMajorFeast } from '../lib/feasts';
import EthiopianCross from './EthiopianCross';

interface TodayCardProps {
  currentLang: Language;
  mezmurs: Mezmur[];
  films: SpiritualFilm[];
  onPlayMezmur: (m: Mezmur) => void;
  onPlayFilm: (f: SpiritualFilm) => void;
  onPlayAll?: (entries: { item: Mezmur | SpiritualFilm; type: 'mezmur' | 'film' }[]) => void;
}

export default function TodayCard({ currentLang, mezmurs, films, onPlayMezmur, onPlayFilm, onPlayAll }: TodayCardProps) {
  const t = translations[currentLang];
  const today = useMemo(() => new Date(), []);
  const day = useMemo(() => churchDay(today), [today]);
  const next = useMemo(() => nextMajorFeast(today), [today]);
  const picks = useMemo(() => mediaForDay(day, mezmurs, films), [day, mezmurs, films]);
  const name = (item: { am: string; en: string }) => (currentLang === 'am' ? item.am : item.en);
  const gregorian = today.toLocaleDateString(currentLang === 'am' ? 'am-ET' : 'en-US', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', calendar: 'gregory'
  });

  return (
    <section className="rounded-3xl bg-gradient-to-br from-burgundy-950 via-[#360914] to-burgundy-950 border border-gold-500/40 text-parchment-100 shadow-xl overflow-hidden">
      <div className="grid lg:grid-cols-5">
        {/* The day */}
        <div className="lg:col-span-2 p-6 sm:p-8 space-y-5 border-b lg:border-b-0 lg:border-r border-gold-500/20">
          <div className="flex items-center gap-2 text-xs font-serif font-bold text-gold-400 uppercase tracking-wider">
            <CalendarDays className="w-4 h-4" />
            <span>{t.todayTitle}</span>
          </div>
          <div>
            <p className="font-serif font-bold text-2xl sm:text-3xl text-gold-300">{formatEthiopian(day.ethiopian, currentLang)}</p>
            <p className="text-xs text-parchment-400 mt-1">{gregorian}</p>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-wider text-parchment-500">{t.todayFeast}</p>
            {day.feasts.length ? (
              <div className="flex flex-wrap gap-2">
                {day.feasts.map(f => (
                  <span
                    key={f.id}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${
                      f.kind === 'feast' ? 'bg-gold-500 text-burgundy-950' : 'bg-gold-500/15 text-gold-300 border border-gold-500/40'
                    }`}
                  >
                    <EthiopianCross size={14} className={f.kind === 'feast' ? 'text-burgundy-950' : 'text-gold-400'} />
                    {name(f)}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-parchment-300">{t.todayNoFeast}</p>
            )}
          </div>

          {day.fast && (
            <p className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-burgundy-900/80 border border-gold-500/25 text-sm text-parchment-200">
              <UtensilsCrossed className="w-4 h-4 text-gold-400" />
              <span>{t.todayFast}: {name(day.fast)}</span>
            </p>
          )}

          {next && (
            <p className="flex items-center gap-2 text-xs text-parchment-400">
              <Sparkles className="w-3.5 h-3.5 text-gold-500" />
              <span>{t.todayNext(name(next.item), next.daysAway)}</span>
            </p>
          )}
        </div>

        {/* Mezmurs and films for the day */}
        <div className="lg:col-span-3 p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-serif font-bold text-gold-400 uppercase tracking-wider">{t.todayListen}</p>
            {onPlayAll && picks.length > 1 && (
              <button
                onClick={() => onPlayAll(picks.map(({ item, type }) => ({ item: item as Mezmur | SpiritualFilm, type })))}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-500 hover:bg-gold-400 text-burgundy-950 text-xs font-bold cursor-pointer transition-all"
              >
                <ListMusic className="w-4 h-4" />
                <span>{t.playAll}</span>
              </button>
            )}
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {picks.map(({ item, type }) => {
              const Icon = type === 'mezmur' ? Music2 : Film;
              const byline = type === 'mezmur'
                ? (currentLang === 'am' ? (item as Mezmur).singerAmharic : (item as Mezmur).singerEnglish)
                : (currentLang === 'am' ? (item as SpiritualFilm).directorAmharic : (item as SpiritualFilm).directorEnglish);
              return (
                <button
                  key={item.id}
                  onClick={() => (type === 'mezmur' ? onPlayMezmur(item as Mezmur) : onPlayFilm(item as SpiritualFilm))}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-[#12030A]/80 hover:bg-burgundy-900/80 border border-gold-500/20 hover:border-gold-400/60 text-left transition-all group cursor-pointer"
                >
                  <img src={(item as Mezmur).thumbnailUrl} alt="" className="w-20 h-12 object-cover rounded-lg border border-gold-500/30 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-serif font-bold text-sm text-parchment-100 truncate group-hover:text-gold-300">
                      {currentLang === 'am' ? item.titleAmharic : item.titleEnglish}
                    </p>
                    <p className="text-[11px] text-parchment-400 truncate flex items-center gap-1">
                      <Icon className="w-3 h-3 flex-shrink-0" />
                      <span className="truncate">{byline}</span>
                    </p>
                  </div>
                  <span className="p-1.5 rounded-lg bg-gold-500 text-burgundy-950 flex-shrink-0">
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
