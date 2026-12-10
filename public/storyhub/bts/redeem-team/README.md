# THE REDEEM TEAM — The Lesson Press StoryHub

A cinematic classroom-ready sports-history lesson about the 2004 USA Olympic basketball setback, the rebuild of Team USA and the 2008 Olympic gold-medal run.

## Launch

Open `index.html` in a modern browser. Keep `index.html`, `style.css`, `premium.css`, `final-polish.css`, `app.js`, `media.js`, `final-polish.js` and the `assets` folder together. The production page uses the shared `/hubs/desk-save.js` HallPass submission system for account sign-in, autosave and Turn In; it requires network access. The standalone files do not contain a private teacher answer key.

**Photography is real, not generated.** This edition features **23 distinct authentic historical/documentary photograph references**: 1992 Dream Team, 2004 Athens Games and venue, 2008 Team USA and Spain, and a 2008 post-Games public appearance. The photo files are *not included in the ZIP*: they are fetched from Wikimedia Commons over the internet, and image credits link to each original file and its license. The experience needs an internet connection to display the photos, and the application handles temporarily unavailable photos with a credit/source link. There are **no AI-generated pictures, conceptual-illustration substitutes, or picture fallbacks**. Interface gradients and typography are decorative code, not invented historical pictures.

## Director's Cut updates (December 8, 2026)

- Reworked chapter titles, opening copy, explanations and closing thesis in a clearer, less promotional tone.
- Added a documented 2002 World Championship context exhibit, including the sixth-place U.S. finish.
- Added an interactive **historian's film room** that distinguishes four records from the conclusions those records do (and do not) support.
- Refined hero readability, archival gallery treatment, keyboard focus, responsive typography, and mobile layouts.
- Corrected duplicate archival imagery and updated the photographer attribution on the Kobe semifinal photograph.
- Tested 6 viewport widths and functional interactions. See `QA-REPORT.md`.

## Chapters

1. Prologue — essential question and 2004–2008 arc.
2. The Fall — compare 1992 with 2004; review three losses and argue about international competition.
3. The Rebuild — Coach K, Jerry Colangelo, preparation, 2006 and 2007 changes.
4. The Twelve — twelve player dossiers; the selected player now displays an authentic 2008 archival photo, or a labeled team photograph where a solo shot is unavailable.
5. Eight Games — tournament explorer, points and margins; Kobe/Pau historical account.
6. The Final — score checkpoints, analysis of Spain, the August 24 gold-medal game.
7. The Verdict — evidence check, text response and export.

## Licensing and accuracy

Every photo has a direct Wikimedia Commons source link and a photographer / license credit. Some photographs show different stages of the tournament or related context rather than the actual 2008 final, which is spelled out in gallery captions. Images use a mix of public domain, CC BY-SA 2.0 and CC BY-SA 3.0 licenses. Check the individual Commons file page and terms before modifying or redistributing a photograph. Cropping and color treatment are performed at display time with CSS. The StoryHub is independent and is not affiliated with or endorsed by USA Basketball, the IOC, FIBA, NBA or Netflix.

The source URLs load live from Wikimedia and may be subject to availability or network filters. **The ZIP is not a fully offline photograph bundle.** The interactive reading, local quiz display, and text export work without internet access; HallPass sign-in, autosave and Turn In require network access.

## Classroom use

Grades 9–12 · approximately 30–40 minutes. Students use their existing HallPass code to save and turn in their Film Room responses and written verdict. The public assignment does not include instructor answers or a Teacher tab.

## QA

Browser QA at 320, 390, 768, 1024, 1440 and 1920 pixels; interactive chapter navigation, all 12 player controls, game explorer, score slider and questions; JavaScript console error and overflow checks. Remote image loads could not be verified from the offline test browser; source pages and license declarations were checked separately.
