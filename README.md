# Harry Balenciaga

Jackbox-inspired party game: luxury fashion meets Hogwarts chaos.

## Run

```bash
npm install
npm start
```

Install [Git LFS](https://git-lfs.com/) and run `git lfs install` before staging the project for the first time. The files in `video/` and `tutorials/` use Git LFS. Use `git lfs pull` in an existing clone to download them.

- Landing: `http://localhost:3000`
- TV host: `http://localhost:3000/host`
- Players: `http://localhost:3000/join`

On a friend's server, set `PORT` if needed and open the host URL on the big screen. Players join from phones with the room code.

The client is a Vue 3 SPA with Vue Router and Vite. Express serves the production build, Socket.IO, and game media on the same port. `npm start` builds the client before starting Express.

For development, run `npm run dev:server` and `npm run dev` in separate terminals. Open `http://localhost:5173` for client hot reload. Vite proxies Socket.IO and game media to Express on port 3000. If using a different `PORT`, set it in both terminals.

## Flow

1. Host opens `/host` — room code appears, random BGM from `BGM/` starts.
2. Players open `/join`, enter code + nickname — random character from `characters/`.
3. After join, phones show **«Игра скоро начнётся»** until the host starts.
4. Host picks 1–8 rounds and starts at 2+ players (max 8).
5. Each round is a unique mini-game; human judges rotate (no player judges twice until everyone has). AI judge is optional.
6. Host TV reads prompts aloud (`speechSynthesis`); players answer only after the read finishes.
7. If a phone disconnects mid-game, rejoin with the **same nickname + room code**.
8. After all rounds: score podium + top 3 favourites.

UI and content packs are **Russian only**.

## Mini-games

| Game | Vibe |
|------|------|
| Luxury Charms | Quiplash-style prompts |
| Fashion Against the Dark Arts | Slogan + doodle (Tee K.O.-ish) |
| Natural Prophecies | Fibbage-style lies + truth hunt |
| Brand Divination | Answer brand facts, then guess everyone's brand |
| Design Maker | Shared weird ingredients → invent the potion |
| Voldemort's Press Conference | Absurd questions; Dark Lord answers seriously |
| Ministry of Design | Ridiculous law → invent the explanation |
| AI Reporter Interview | AI asks 3 absurd questions; everyone answers |

Host can pick **1–8** unique rounds (default 5).

## Assets

Drop files into:

- `characters/` — PNG/JPG portraits
- `BGM/` — `.webm` / `.mp3` / etc.
- `BG/` — background images for the TV during play
- `tutorials/` — mini-game intro videos (`.mp4` etc.)
- `SFX/` — short juice sound effects (see `SFX/README.md`)

### Tutorials naming

Prefer one video per mini-game:

- `luxuryCharms.mp4`
- `fashionAgainst.mp4`
- `naturalProphecies.mp4`
- `brandDivination.mp4`
- `aiReporter.mp4`

If no match is found, a random video from `tutorials/` is used.

### SFX naming

Expected base names in `SFX/` (any of `.webm` / `.mp3` / `.ogg` / `.wav` / `.m4a`):

`join`, `start`, `submit`, `timerLow`, `reveal`, `favourite`, `winner`, `advance`

Missing files fall back to short Web Audio synth beeps on the client.

Prompt packs live in `data/` (`prompts.json`, `fibbage.json`, `brands.json`, `extraGames.json`).

## AI (Ollama / LM Studio)

Copy `config.example.json` to `config.json` to enable AI features. The local configuration is ignored by Git. For example, with Ollama running on the same machine:

```json
{
  "ai": {
    "url": "http://127.0.0.1:11434",
    "model": "gemma2:2b",
    "timeoutMs": 90000
  }
}
```

`url` is the OpenAI-compatible base (Ollama or LM Studio). The server appends `/v1/chat/completions` to a bare host. For local LM Studio, use `http://127.0.0.1:1234` or `http://127.0.0.1:1234/v1`.

- Optional **AI judge** (lobby frequency: Off / Rare / Half / Often / Always)
- **AI Reporter** mini-game question generation (stock questions only if the request fails)

On startup the server pings the model and logs `AI ping: ok` or `AI ping: FAILED`. Optional env overrides: `LM_STUDIO_URL`, `LM_STUDIO_MODEL`, `LM_STUDIO_TIMEOUT_MS`.

If `ai.url` / `ai.model` are empty, judges are always players and AI Reporter uses fallback questions.
