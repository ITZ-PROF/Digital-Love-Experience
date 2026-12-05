# Audio credits

Every file in this folder is released under **CC0 1.0 (public domain)**: free to use, including
commercially, with no attribution required. Credit is listed here as a courtesy and so the
source of each file can be checked.

| File | Original | Author | Licence | Source |
|---|---|---|---|---|
| `birthday-joyfully-loop.mp3` | "Joyfully" (loop version, 170 BPM), re-encoded to a lower bitrate | MintoDog | CC0 | https://opengameart.org/content/joyfully |
| `gift-open.wav` | `jingles_STEEL10.ogg` from "85 Short music jingles", converted to mono WAV, trimmed, short fade-out | Kenney (kenney.nl) | CC0 | https://opengameart.org/node/22000 |

## Adding a track for a new occasion

1. Use only CC0 / public-domain audio, and check the licence on the file's own page.
2. Put the file here and add a row above.
3. Map the occasion to it in `src/utils/occasionMusic.ts` (`TRACKS_BY_OCCASION`).
4. Add the occasion to `musicKey` in the backend's `ALLOWED_VALUES` (`backend/src/utils/experienceValidation.js`).
