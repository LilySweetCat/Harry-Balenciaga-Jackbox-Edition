# Sound effects

Drop audio files here (`.webm`, `.mp3`, `.ogg`, `.wav`, or `.m4a`).
Expected base names (extension optional — first match wins):

| File | When |
|------|------|
| `join` | Player joins lobby |
| `start` | Host starts the game |
| `submit` | Player submits an answer |
| `timerLow` | Timer ≤ 5 seconds |
| `reveal` | Reveal stage begins |
| `favourite` | Favourite cast |
| `winner` | Winner crowned |
| `advance` | Next round / stage |

Example: `join.mp3`, `start.webm`

If a file is missing, the host/player client synthesizes a short procedural beep/whoosh via Web Audio so juice still plays.