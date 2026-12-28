# Lock the Dock (repo lockstone) — submission package (CrazyGames, NOT submitted)

Nothing here has been uploaded. Uploading needs Petr's explicit consent via skill `portal-submit`.

| Item | Path |
|---|---|
| Basic Launch build (no ads, SDK for gameplay events / mute / locale) | `build-crazygames/`, `lock-the-dock-crazygames-basic.zip` |
| Full Launch build (rewarded hint + double coins, midgame between levels) | `build-crazygames-full/`, `lock-the-dock-crazygames-full.zip` |
| Covers 1920×1080, 800×1200, 800×800 (title only, real render of a dock yard in the default look, as on level 5 and the title screen) | `covers/*.png|jpg` |
| Videos 19.2 s, 1080p, 16:9 and 2:3, no audio, recorded frame by frame 2026-12-28: cover, a dock yard (level 87), a three-cargo tray (level 23), the first bolted tile ending on the stars (level 98); no menus | `video/*.mp4` |
| Cover options at grid size (240 px) | `covers-compare-240.jpg` (`node tools/capture/covers-compare.ts <url> <dir>`) |
| Store texts | `STORE.md` |
| Coolmath Games: plain web build (no SDK, ads, links) and the form texts | `build-coolmath/`, `COOLMATH.md` |
| Independent pre-submission check | `../docs/review/CRITIC-pred-odeslanim.md` |

Rebuild: `npm run build:crazygames`, `npm run build:crazygames-full`, `npm run build:coolmath`. Media: `npx vite --port 5190` then `node tools/capture/media.ts http://127.0.0.1:5190 submission`.
Orientation: both; initial download ≈ 43 kB gzip (JS+CSS), 4 files (no images or fonts).
