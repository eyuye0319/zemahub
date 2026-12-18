# ZemaHub (ዜማሀብ) — Ethiopian Orthodox Mezmur & Spiritual Media Discovery

A bilingual digital sanctuary dedicated to discovering, searching, streaming, and preserving Ethiopian Orthodox Tewahedo Church sacred hymns (Mezmur), St. Yared liturgical chants, and faith-centered spiritual films.

**Live site:** https://zemahub-orthodox.onrender.com/

## Screenshots

![ZemaHub home page](docs/screenshots/home.png)

| Mezmur catalog | Spiritual films |
|---|---|
| ![Mezmur page with filters](docs/screenshots/mezmur.png) | ![Spiritual films page](docs/screenshots/films.png) |

| Media player | Amharic version |
|---|---|
| ![Media player with details, related films and comments](docs/screenshots/player.png) | ![Home page in Amharic](docs/screenshots/home-amharic.png) |

**AI assistant:** recommends mezmurs and films as playable cards, in English or Amharic, typed or spoken.

| Desktop | Phone (Amharic) |
|---|---|
| ![AI assistant recommending St. Mary mezmurs](docs/screenshots/assistant.png) | <img src="docs/screenshots/phone-assistant-amharic.png" alt="AI assistant answering in Amharic on a phone" width="300"> |

## Features
- **Bilingual Experience**: Seamless Amharic (አማርኛ) and English localization.
- **Mezmur Discovery**: Search and filter by category (Mariam, Trinity, Angels, Great Lent, Fast of Assumption, etc.), singer/choir, language, and release year.
- **Today in the Church Calendar**: The home page shows today's Ethiopian date, feast or monthly commemoration (St. Michael, Kidane Mihret, St. Mary…), the fast being kept, a countdown to the next major feast, and mezmurs and films that fit the day. Fasika and the feasts and fasts that depend on it are calculated for every year. The data lives in `src/lib/feasts.ts` so it can be checked and corrected.
- **Lyrics**: Mezmurs can carry their real lyrics (added by admins; never generated). Lyrics are searchable, shown with adjustable text size and a copy button, marked with a badge on cards, and the assistant can name the mezmur a quoted line comes from.
- **Spiritual Films**: Curated hagiographies (ገድላት), biblical stories, and orthodox cinema.
- **YouTube Media Player**: Integrated iframe playback with reliable fallback handling and direct YouTube links.
- **Play All**: Play a filtered mezmur list, your favorites or today's picks one after another, with Previous/Next and automatic advance when a video ends.
- **Personal Library**: Save favorite mezmurs and films to a persistent favorites drawer.
- **Accounts**: Users register and sign in with email and password; admins and regular users have separate permissions.
- **Comments**: Signed-in users comment on any mezmur or film; users delete their own comments, admins moderate all of them.
- **Sharing**: Share to WhatsApp, Telegram, Facebook, X, the phone share sheet, or copy a link. Shared links open the item directly and show a title and thumbnail preview.
- **AI Chat Assistant**: A chat button in the bottom-right corner, powered by Google Gemini. It recommends mezmurs and films from the catalog as playable cards, answers questions about the Ethiopian Orthodox Tewahedo faith, and explains how to use the site, in Amharic or English. Visitors can type or tap the microphone and speak.
- **Admin Dashboard**: A separate dashboard at `/admin` to manage the catalog, user roles, and comments. Pasting a YouTube link shows the video's real title and channel and warns if it is already in the catalog; **Fill in with AI** drafts the Amharic and English titles, descriptions, singer, category and language for the admin to check, and flags videos that may not be Orthodox content.
- **Installable App**: Install ZemaHub to a phone or computer from the browser (Install app button; on iPhone: Share → Add to Home Screen). The site keeps working on a weak or dropped connection; videos need internet.
- **Search Engines**: `robots.txt`, a `sitemap.xml` of every mezmur and film page, per-page descriptions, canonical links and video structured data.
- **Privacy**: Bilingual privacy policy at `/privacy`; users can delete their account from the website or the app.

## Catalog
47 mezmurs and 25 spiritual films, each linked to a real YouTube upload with Amharic and English titles and descriptions, credited to its source channel. Seed data lives in `src/db/initial_data.ts`; bump `CATALOG_VERSION` there to roll new seed content into an existing database (admin-added items are kept).

## Running
1. `npm install`
2. Copy `.env.example` to `.env` and set `ADMIN_EMAIL` / `ADMIN_PASSWORD` (the first admin is created on first start).
3. `npm run dev` and open http://localhost:3000

Runtime data (users, sessions, comments) is stored in `data/zemahub_db.json` (git-ignored) by default. Set `MONGODB_URI` to store it in MongoDB instead — needed on hosts without a persistent disk.

## Deploying (Render free plan + MongoDB Atlas free)
`render.yaml` deploys the app on Render's free plan. Create a free MongoDB Atlas cluster, then in Render choose **New → Blueprint**, pick this repository, and fill in `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and (for the chat assistant) `GEMINI_API_KEY`. Every `git push` to `main` redeploys.

## AI chat assistant
Set `GEMINI_API_KEY` (a free key from https://aistudio.google.com/apikey) to turn the assistant on; without it the chat button is hidden. `GEMINI_MODEL` optionally picks the model (default `gemini-3.1-flash-lite`). The key stays on the server. To stay within the free quota, each visitor can send 20 messages per 10 minutes and the whole site 10 per minute. Voice messages (up to 60 seconds) are recorded in the browser and turned into text by Gemini; the visitor checks the text before sending. The assistant's instructions and catalog knowledge live in `server/chatbot.ts`.

## Mobile app
An Android app (Expo, React Native) lives in `mobile/` and uses the same API. It is still in progress: development is paused for now and will continue once device testing is possible.

## REST API
Authenticate with `Authorization: Bearer <token>` (returned by register/login). The web app and a future mobile app share the same API.

| Method & path | Access | Purpose |
|---|---|---|
| `POST /api/auth/register`, `POST /api/auth/login` | public | `{ token, user }` |
| `GET /api/auth/me`, `POST /api/auth/logout` | user | session |
| `GET /api/mezmur`, `GET /api/films`, `GET /api/search` | public | catalog with filters |
| `GET/PUT /api/me/favorites` | user | favorites synced per account |
| `DELETE /api/me` | user | delete own account |
| `GET /api/comments/:type/:id` | public | comments for `mezmur` or `film` |
| `POST /api/comments/:type/:id`, `DELETE /api/comments/:id` | user | post / delete own (admin: any) |
| `POST /api/share/:type/:id` | public | record a share |
| `GET /api/chat/status` | public | `{ enabled }`: whether the chat assistant is configured |
| `POST /api/chat` | public | `{ messages, lang }` → `{ reply }` (rate-limited) |
| `POST /api/chat/transcribe` | public | `{ audio (base64), mimeType, lang }` → `{ text }` (rate-limited) |
| `POST/PUT/DELETE /api/mezmur`, `/api/films` | admin | manage catalog |
| `GET /api/admin/youtube-info?id=` | admin | YouTube title, channel and duplicate check |
| `POST /api/admin/draft-entry` | admin | `{ kind, videoTitle, channel }` → AI-drafted bilingual entry |
| `GET /api/admin/users`, `PATCH/DELETE /api/admin/users/:id`, `GET /api/admin/comments` | admin | users & moderation |
