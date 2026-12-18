// server/chatbot.ts
// The ZemaHub chat assistant: instructions, catalog knowledge and the Gemini call.

import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { ChatMessage, Language, Mezmur, SpiritualFilm } from '../src/types';
import { formatEthiopian } from '../src/lib/ethiopianCalendar';
import { churchDay, nextMajorFeast } from '../src/lib/feasts';

// Flash-Lite answers in a few seconds; larger models took over 30s per chat reply in testing.
const DEFAULT_MODEL = 'gemini-3.1-flash-lite';

let client: GoogleGenAI | null = null;

/** The assistant is available only when the server has a Gemini API key. */
export function isChatEnabled(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function getClient(): GoogleGenAI {
  if (!client) client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });
  return client;
}

const chatModel = () => process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;

export interface ChatCatalog {
  mezmurs: Mezmur[];
  films: SpiritualFilm[];
}

const clean = (s: string | undefined) => (s || '').replace(/\s+/g, ' ').trim();

// One short line per item keeps the whole catalog in a few thousand tokens.
function catalogLines({ mezmurs, films }: ChatCatalog): string {
  const m = mezmurs.map(x =>
    `mezmur:${x.id} | ${clean(x.titleAmharic)} / ${clean(x.titleEnglish)} | ${clean(x.singerAmharic)} / ${clean(x.singerEnglish)} | ${clean(x.categoryEnglish)} | ${x.language} | ${x.year}`);
  const f = films.map(x =>
    `film:${x.id} | ${clean(x.titleAmharic)} / ${clean(x.titleEnglish)} | ${clean(x.directorAmharic)} / ${clean(x.directorEnglish)} | ${clean(x.categoryEnglish)} | ${x.language} | ${x.year}`);
  return [
    'Mezmurs (reference | title Amharic / English | singer | category | language | year):',
    ...m,
    '',
    'Spiritual films (reference | title Amharic / English | director | category | language | year):',
    ...f
  ].join('\n');
}

const IDENTITY = `You are the ZemaHub assistant, a friendly helper on ZemaHub (ዜማሀብ), a website for Ethiopian Orthodox Tewahedo mezmurs (hymns), St. Yared chants and spiritual films.
Reply in the same language the visitor writes in (Amharic or English). Keep answers short and warm: a few sentences or a short list.
Write plain text only: the chat window does not render Markdown, so never use asterisks, underscores, # headings or tables. For a list, start each line with "• ".`;

const SITE_HELP = `How the website works:
- Mezmur page: browse hymns by category (St. Mary, Holy Trinity, angels, fasts, feasts and more), singer, language and year.
- Spiritual Films page: hagiographies (ገድላት), biblical stories and Orthodox films.
- Search (top bar): searches titles, singers, directors and descriptions in Amharic and English.
- Playing: click any card to open the player. Videos play from YouTube; if one will not load, use "Watch on YouTube".
- Favorites: click the heart on a card. Favorites are saved on this device, and after signing in they sync to the account.
- Account: use "Sign In" in the top bar to register with a name, email and password. Signed-in users can comment, change their password and delete their account from the account menu.
- Comments: open an item and write in the comments section; you can delete your own comments.
- Sharing: the share button sends a link via WhatsApp, Telegram, Facebook, X, the phone share sheet or a copied link. The link opens that item directly.
- Language: switch between አማርኛ and English in the top bar or footer.
- Privacy policy: /privacy.
- There is also an Android app in development.`;

const FAITH_GUIDANCE = `Faith questions:
- You may answer general questions about the Ethiopian Orthodox Tewahedo Church: its feasts, fasts, saints, St. Yared and his chants, the meaning of hymns, and church traditions.
- Answer respectfully and according to Ethiopian Orthodox Tewahedo teaching. Do not argue against other churches or religions.
- Be brief and factual. If you are not sure of a detail (a date, a name, a teaching), say so instead of guessing.
- For personal spiritual guidance, confession, or questions about sin and sacraments in someone's own life, gently encourage them to speak with their priest or father confessor (የንስሐ አባት).`;

const BOUNDARIES = `Boundaries:
- Stay on topic: ZemaHub, its mezmurs and films, and Orthodox faith. Politely decline unrelated requests (homework, coding, news, politics) in one sentence.
- Never ask for or repeat passwords or other personal data. You cannot see accounts, change settings or contact the site owners.`;

const RECOMMENDING = `Recommending mezmurs and films:
- Recommend only items from the ZemaHub catalog below. Never invent titles, singers or links.
- To recommend an item, write its reference in double square brackets alone on its own line, exactly as listed, for example [[mezmur:some-id]] or [[film:some-id]], with nothing else on that line (no bullet, dash or title). Put your short reason on the next line. The website turns each reference into a card showing the title, so do not repeat the title or write a URL.
- Recommend at most 4 items at a time, with a short reason for each. If nothing in the catalog fits, say so and suggest browsing the Mezmur or Spiritual Films page.`;

export function buildSystemInstruction(catalog: ChatCatalog): string {
  return [IDENTITY, SITE_HELP, FAITH_GUIDANCE, BOUNDARIES, RECOMMENDING, catalogLines(catalog)].join('\n\n');
}

// ---------------- Request validation ---------------- //

export const MAX_MESSAGE_CHARS = 1000;
const MAX_HISTORY = 12; // only the latest turns are sent, to keep requests small

export class ChatInputError extends Error {}

/** Checks the conversation sent by the browser and returns the turns to send to Gemini. */
export function parseConversation(body: unknown): ChatMessage[] {
  const messages = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new ChatInputError('Please type a message.');
  }
  const turns: ChatMessage[] = [];
  for (const m of messages.slice(-MAX_HISTORY)) {
    const role = (m as ChatMessage)?.role;
    const text = (m as ChatMessage)?.text;
    if ((role !== 'user' && role !== 'assistant') || typeof text !== 'string') {
      throw new ChatInputError('Invalid message.');
    }
    const trimmed = text.trim();
    if (!trimmed) continue;
    if (trimmed.length > MAX_MESSAGE_CHARS) {
      throw new ChatInputError(`Messages can be at most ${MAX_MESSAGE_CHARS} characters.`);
    }
    // A message that failed to get an answer is followed by another from the visitor: merge them.
    const previous = turns[turns.length - 1];
    if (previous?.role === role) previous.text += `\n\n${trimmed}`;
    else turns.push({ role, text: trimmed });
  }
  // Gemini expects the conversation to start with the visitor and end with their newest message.
  while (turns.length && turns[0].role !== 'user') turns.shift();
  if (!turns.length || turns[turns.length - 1].role !== 'user') {
    throw new ChatInputError('Please type a message.');
  }
  return turns;
}

// ---------------- Lyrics search ---------------- //

// Lowercase words without Latin or Ethiopic punctuation (። ፣ ፤ ፥ ፦ ፧).
const words = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);

/** Finds mezmurs whose lyrics contain a line the visitor quoted (at least 3 words, most of the line). */
export function findLyricMatches(message: string, catalog: ChatCatalog, limit = 3) {
  const said = new Set(words(message));
  if (said.size < 3) return [];
  const matches: { id: string; line: string; score: number }[] = [];
  for (const m of catalog.mezmurs) {
    if (!m.lyrics) continue;
    let best = { line: '', score: 0 };
    for (const line of m.lyrics.split(/\n+/)) {
      const lineWords = words(line);
      if (lineWords.length < 3) continue;
      const hits = lineWords.filter(w => said.has(w)).length;
      const score = hits / lineWords.length;
      if (hits >= 3 && score > best.score) best = { line: line.trim(), score };
    }
    if (best.score >= 0.6) matches.push({ id: m.id, ...best });
  }
  return matches.sort((a, b) => b.score - a.score).slice(0, limit);
}

// ---------------- Today in the church calendar ---------------- //

/** Today's date in Ethiopia (the server itself runs on UTC). */
function todayInEthiopia(): Date {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Addis_Ababa', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date()).split('-').map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

/** Lets the assistant answer "what is today?" and "what should I listen to today?". */
export function todayNote(): string {
  const date = todayInEthiopia();
  const day = churchDay(date);
  const next = nextMajorFeast(date);
  const lines = [
    `Today is ${formatEthiopian(day.ethiopian, 'en')} (${formatEthiopian(day.ethiopian, 'am')}), ${date.toDateString()} in the Gregorian calendar.`,
    day.feasts.length ? `Today's feast or commemoration: ${day.feasts.map(f => `${f.en} (${f.am})`).join(', ')}.` : 'There is no special feast today.',
    day.fast ? `Today is a fasting day: ${day.fast.en} (${day.fast.am}).` : 'Today is not a fasting day.',
    next ? `The next major feast is ${next.item.en} (${next.item.am}) in ${next.daysAway} days.` : ''
  ];
  return `The church calendar for today:\n${lines.filter(Boolean).join('\n')}\nIf asked what to listen to today, recommend catalog items that fit today's feast or fast.`;
}

// ---------------- Gemini call ---------------- //

export async function generateReply(turns: ChatMessage[], lang: Language, catalog: ChatCatalog): Promise<string> {
  const model = chatModel();
  const siteLanguage = lang === 'am'
    ? 'The visitor is using the Amharic version of the site; if their language is unclear, reply in Amharic.'
    : 'The visitor is using the English version of the site; if their language is unclear, reply in English.';
  // If the visitor quoted a hymn line, tell the model which mezmur it comes from instead of letting it guess.
  const lyricMatches = findLyricMatches(turns[turns.length - 1].text, catalog);
  const lyricNote = lyricMatches.length
    ? `\n\nThe visitor's latest message matches these mezmur lyrics:\n${lyricMatches.map(x => `[[mezmur:${x.id}]] — "${x.line}"`).join('\n')}\nIf they are asking which hymn a line is from, recommend these.`
    : '';
  const response = await getClient().models.generateContent({
    model,
    contents: turns.map(t => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.text }] })),
    config: {
      systemInstruction: `${buildSystemInstruction(catalog)}\n\n${todayNote()}\n\n${siteLanguage}${lyricNote}`,
      temperature: 0.6,
      // Gemini 3 models think before answering; a low level keeps replies quick for a chat box.
      ...(model.startsWith('gemini-3') ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {})
    }
  });
  return (response.text || '').trim();
}

// ---------------- Reply clean-up ---------------- //

const REFERENCE = /\[\[(mezmur|film):([^\]\s]+)\]\]/g;
const MAX_REFERENCES = 4;

/** Keeps only references to real catalog items (no duplicates, at most 4), so every card works. */
export function keepKnownReferences(reply: string, catalog: ChatCatalog): string {
  const known = new Set([
    ...catalog.mezmurs.map(m => `mezmur:${m.id}`),
    ...catalog.films.map(f => `film:${f.id}`)
  ]);
  const seen = new Set<string>();
  return reply
    .replace(REFERENCE, (match, type: string, id: string) => {
      const key = `${type}:${id}`;
      if (!known.has(key) || seen.has(key) || seen.size >= MAX_REFERENCES) return '';
      seen.add(key);
      return match;
    })
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// ---------------- Voice messages ---------------- //

export const MAX_AUDIO_BYTES = 600 * 1024; // about a minute of compressed speech
const AUDIO_TYPES = /^audio\/(webm|ogg|mp4|mpeg|mp3|wav|x-wav|aac|flac)$/;

/** Checks a recorded voice message sent by the browser as base64. */
export function parseAudio(body: unknown): { mimeType: string; data: string } {
  const { audio, mimeType } = (body || {}) as { audio?: unknown; mimeType?: unknown };
  const type = typeof mimeType === 'string' ? mimeType.split(';')[0].trim().toLowerCase() : '';
  if (typeof audio !== 'string' || !audio || !AUDIO_TYPES.test(type)) {
    throw new ChatInputError('Invalid voice recording.');
  }
  if (!/^[A-Za-z0-9+/]+=*$/.test(audio)) throw new ChatInputError('Invalid voice recording.');
  if ((audio.length * 3) / 4 > MAX_AUDIO_BYTES) throw new ChatInputError('The voice message is too long.');
  return { mimeType: type, data: audio };
}

/** Turns a voice message (Amharic or English) into text the visitor can check before sending. */
export async function transcribeAudio(audio: { mimeType: string; data: string }, lang: Language): Promise<string> {
  const response = await getClient().models.generateContent({
    model: chatModel(),
    contents: [{
      role: 'user',
      parts: [
        { inlineData: { mimeType: audio.mimeType, data: audio.data } },
        {
          text: `Transcribe this voice message exactly as spoken. It is most likely in ${lang === 'am' ? 'Amharic' : 'English'}, but may be in Amharic or English. ` +
            'Write Amharic in Ge\'ez script (ፊደል). Return only the transcription, with no quotes, labels or translation. ' +
            'Words often used on this site: mezmur (መዝሙር), Mariam (ማርያም), St. Yared (ቅዱስ ያሬድ), Kidane Mihret (ኪዳነ ምሕረት), Tewahedo (ተዋሕዶ), zema (ዜማ), mahlet (ማኅሌት), gedl (ገድል). ' +
            'If there is no clear speech, return an empty response.'
        }
      ]
    }],
    config: { temperature: 0 }
  });
  return (response.text || '').trim();
}

// ---------------- Admin: draft a catalog entry ---------------- //

export interface CatalogDraft {
  titleAmharic: string;
  titleEnglish: string;
  descriptionAmharic: string;
  descriptionEnglish: string;
  category: string;
  language: 'Amharic' | 'English' | "Ge'ez";
  creatorAmharic: string;
  creatorEnglish: string;
  looksOrthodox: boolean;
}

/** Drafts bilingual titles, descriptions and a category from a YouTube title, for an admin to check and edit. */
export async function draftCatalogEntry(
  input: { videoTitle: string; channel: string; kind: 'mezmur' | 'film' },
  categories: { id: string; nameEnglish: string }[]
): Promise<CatalogDraft> {
  const response = await getClient().models.generateContent({
    model: chatModel(),
    contents: [{
      role: 'user',
      parts: [{
        text: [
          `Draft a ZemaHub catalog entry for this Ethiopian Orthodox ${input.kind === 'mezmur' ? 'mezmur (hymn)' : 'spiritual film'} on YouTube.`,
          `YouTube title: ${input.videoTitle}`,
          `YouTube channel: ${input.channel}`,
          '',
          'Rules:',
          '- titleAmharic: the title in Ge\'ez script (ፊደል), without the singer\'s name, channel name, "official video" or similar.',
          '- titleEnglish: the transliterated title followed by an English translation in parentheses, e.g. "Kidane Mihret (Covenant of Mercy)".',
          '- descriptionAmharic and descriptionEnglish: one short sentence each, saying only what the title makes clear. Never invent facts, dates, singers or events.',
          `- category: the best id from: ${categories.map(c => `${c.id} (${c.nameEnglish})`).join(', ')}.`,
          '- language: the language the title suggests the content is in.',
          `- creatorAmharic and creatorEnglish: the ${input.kind === 'mezmur' ? 'singer or choir' : 'producer'} only if the title names them (keep titles like ዘማሪ / Zemari, ዲያቆን / Deacon), otherwise empty strings.`,
          '- looksOrthodox: false if this does not look like Ethiopian Orthodox Tewahedo spiritual content (for example a secular song or another denomination).'
        ].join('\n')
      }]
    }],
    config: {
      temperature: 0.3,
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object',
        properties: {
          titleAmharic: { type: 'string' },
          titleEnglish: { type: 'string' },
          descriptionAmharic: { type: 'string' },
          descriptionEnglish: { type: 'string' },
          category: { type: 'string', enum: categories.map(c => c.id) },
          language: { type: 'string', enum: ['Amharic', 'English', "Ge'ez"] },
          creatorAmharic: { type: 'string' },
          creatorEnglish: { type: 'string' },
          looksOrthodox: { type: 'boolean' }
        },
        required: ['titleAmharic', 'titleEnglish', 'descriptionAmharic', 'descriptionEnglish', 'category', 'language', 'creatorAmharic', 'creatorEnglish', 'looksOrthodox']
      }
    }
  });
  return JSON.parse(response.text || '{}') as CatalogDraft;
}
