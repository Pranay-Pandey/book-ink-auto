# Book Ink: daily auto-episode (Books & Skills)

Every day GitHub Actions:

1. **Writes** a new episode with Gemini: picks a book chapter or practical skill from `topics/backlog.txt` (or picks a fresh one), researches it and writes `episodes/epNN/episode.json`.
2. **Fetches / illustrates** visuals for every shot (`scripts/fetch_images.py`).
3. **Voices** it with Sarvam `bulbul:v4-flash` (`en-IN`, `shubh_enhi_ads` — with Kokoro fallback if `SARVAM_API_KEY` is unset) and adds music, drums and booms (`scripts/build_audio.py`).
4. **Renders** it with Remotion (`src/`) with 2.5D Ken Burns, smooth transitions, and live word-by-word subtitles.
5. **QC-checks** it (`scripts/qc.py`): 1080×1920, 30 fps, frame count, A/V sync, loudness, black frames.
6. **Posts** it to Instagram Reels and sends a Telegram notification (`scripts/publish.py`).

## Topics
- `topics/backlog.txt`: one book chapter or skill per line, used top to bottom.
- `topics/used.json`: every topic already covered.
- Manual run: Actions → *Daily Book Ink episode* → *Run workflow*. You can give a topic, an existing `episodes/ep01/episode.json`, or tick *dry run*.

## Secrets (repo → Settings → Secrets and variables → Actions)
| Secret | What | Needed for |
|---|---|---|
| `GEMINI_API_KEY` | aistudio.google.com → Get API key (free tier) | writing & image prompts |
| `SARVAM_API_KEY` | dashboard.sarvam.ai API key | English voice (`bulbul:v4-flash`) |
| `TELEGRAM_BOT_TOKEN` | from @BotFather | notifications |
| `TELEGRAM_CHAT_ID` | your chat id | notifications |
| `IG_ACCESS_TOKEN` | Meta app → Instagram API system-user token | auto-posting |
| `TG_HOST`, `TG_API_KEY` | teleblob worker URL + API key | auto-posting |
