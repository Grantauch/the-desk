# The Redeem Team — Director's Cut QA report

**Build:** December 8, 2026 · **Status:** interaction and responsive checks pass. Live image delivery is not independently verifiable in the test environment.

## Visual design and editorial

- Refined cinematic dark-navy/gold typography, chapter rhythm, focus states, photo galleries, hero readability and mobile alignment.
- Rewrote repetitive or exaggerated copy in plain language. Corrected the mistaken suggestion that every Olympic group-stage game was an elimination game.
- Replaced a duplicate Kobe warm-up source with a distinct, genuine 2008 semifinal photograph. Corrected its credit to Richard Giles / CC BY-SA 2.0 (source page verified).
- Added a 2002 FIBA World Championship exhibit and a four-record interactive evidence lab to teach historical causation, limits of evidence, international competition and program change.
- Reviewed key scores and context against FIBA, Olympics.com and Olympedia. The two Spain results (119–82, 118–107), 2004 bronze, 2006 Greece defeat, 2007 Americas record and Wade's 27-point final were checked against historical sources.

## Automated browser QA

Tested six simulated viewports: **320, 390, 768, 1024, 1440, 1920 px**. Detected **zero horizontal document overflow** and **zero page JavaScript exceptions** in these runs.

Tested successfully:

- Chapter navigation and Escape handling.
- 1992 / 2004 comparison toggle.
- 2004 / 2006 / 2007 / 2008 evidence selector.
- Twelve roster dossier buttons (all unique player identities).
- Eight game selections and score updates.
- Seven gold-medal scoreboard checkpoints and disabled end control.
- Teacher drawer opening and keyboard closing.
- Quiz (five questions), submitted feedback, and reset.
- Exit-ticket export as `.txt`, plus browser-storage status when storage is restricted.
- Authentic photo loading failure presentation (shows source link; no fabricated substitute).

## Image policy and limitations

- **23 unique Wikimedia Commons photo references in the static HTML**, and **16 archival gallery frames**, with photographer/source links. No AI-generated photographs or illustrations are shipped.
- Source photo files are referenced remotely, not included in the ZIP. The offline QA browser cannot fetch Wikimedia media, so the live pixels of all 23 photographs were not verified. Their loading depends on school-network access and Commons availability. This remains an open environmental dependency, not a passed image-delivery test.
- The browser QA was run by injecting the real page, styles and scripts into a blank test document due restrictions on direct local navigation. This verifies layout and behavior, **not the end-to-end hosting or CDN pipeline**.
- Google Fonts also require network access; browser-safe fallback fonts are defined.

## Release advice

Host the folder unchanged on The Lesson Press or a static file host, then test 3–4 image-heavy chapters on the live domain and on a school network before a public classroom release. Source licensing/attribution and crop presentation should be reviewed if the photographs are ever downloaded or redistributed.
