# Source-first visual replacements — November 19, 2026

Salvaged in-lesson art from the November 19–20 StoryHub passes. **This note does not change catalog covers.** `src/data/storyhubs.ts` and `public/storyhub/covers` stay as they are. Pull request #615 is replacing those catalog covers, so this pass does not claim any Story Hub card, Open Graph preview, or cover file.

No PIN gate, answers, saving, or Turn In code was modified. Remote classroom images from the old pass are checked in as local files.

## 1. Hidden History — The Hangman of Nuremberg

- Lesson only: `/hubs/hh-bytesize-nuremberg.html`.
- Extra evidence: locally hosted U.S. Army photograph of Chief Prosecutor Robert H. Jackson at the tribunal, `public/storyhub/hh/nuremberg/robert-jackson-nuremberg-archival.jpg`.
- Source: https://commons.wikimedia.org/wiki/File:Prosecutor_Robert_Jackson_at_Nuremberg_Trials.jpg
- Public-domain rationale: U.S. Army photograph; the Commons record treats it as a U.S. government work.
- The caption says Jackson is the prosecutor. It does not call him John C. Woods, and it does not call the picture an execution.
- `courtroom-72-906.jpg` and `woods-1946.jpg` stay in place. The modern courtroom illustration stays in place. The hero background is unchanged.

## 2. U.S. History — Who Showed Up

In-lesson scenes only. The catalog card is not part of this pass.

- Scene 1: 1894 Newberry Library photograph of the Pullman Strike crowd, local file `a01-pullman-strike-1894.jpg`. Source: https://commons.wikimedia.org/wiki/File:Pullman_strike,_1894_(NBY_1375).jpg. Public domain by age.
- Scene 3: native HTML diagram of how a local stoppage traveled by telegraph and newspapers. It is not a route map. The fourteen-day instrument underneath is unchanged.
- Scene 5: native HTML diagram of an armory as a building, an arsenal, and an institution. It is not a portrait of one named armory. Encyclopedia of Chicago link stays on the panel.
- Scene 6: native HTML comparison of an illustrative 12-hour day and an eight-hour day. **The interactive eight-hour dial below the scene is the one already on main.** Smithsonian eight-hour-movement link stays on the panel.
- Scene 8: 1886 Inter Ocean Co. Haymarket trial broadside, Library of Congress item 2008680516. Historical portraits on a printed sheet, not one photograph of everyone together.
- Scene 9: John Joergen Kanberg, May 1887 Chicago county-jail composite of five defendants. Not a photograph of the executions.
- Scene 10: *Harper's Weekly*, July 23, 1892, wood engraving of the Eighteenth Regiment passing the Carnegie works on July 12. Not a photograph of the June 28 lockout.

Scenes 2, 4, 7, 11, and 12 keep the period images already on main. Scene 13 keeps its docket. Scene 14 keeps its ladder. The older SVG files remain in the repository for their old URLs.

## 3. Beyond the Scoreboard — Not in the Room

- Lesson only: the William Hulbert "WH" text marker is now his period studio portrait, local file `public/storyhub/bts/l03/assets/william-hulbert-portrait.jpg` (198×264).
- Source: https://commons.wikimedia.org/wiki/File:William_Hulbert_Baseball.jpg
- Rights: public domain; Wikimedia Commons attributes the photograph to the National Baseball Hall of Fame. The file is the small derivative and is not enlarged to fill the screen.
- The 1876 Chicago White Stockings **lithograph** wording in `docs/catalog/ARCHIVAL-COVER-PROVENANCE.json` is unchanged. This pass does not replace the catalog ledger image.

## Provenance records, not new covers

`docs/catalog/ARCHIVAL-COVER-PROVENANCE.json` now also records the railroad engraving already stored at `public/storyhub/ush9/l015/assets/railroad-strike-1877-archival.jpg` and the Jackson photograph above. Those records document files. They do not install catalog covers.

## What this note does not claim

- It does not replace the three catalog illustrations described in the original November 19 pull request.
- It does not say scenes 2, 4, 7, 11, 12, 13, or 14 were changed here.
- It does not say the Nuremberg hero or Woods portrait was replaced.
- The optional remote-image fallback test from the stacked follow-up was not copied. These images are local, so that runtime is not on the page.

## Checks before publication

- Reseal `BTS-L03` and `USH9-L015` after the HTML changes. There is no `HH-L07` release manifest to reseal.
- `npm run storyhub:validate`, then the protected build.
- Look at the Hulbert nameplate, the Jackson figure, and Who Showed Up scenes 1, 3, 5, 6, 8, 9, and 10 at phone width and at a Chromebook width. Confirm the eight-hour dial still moves.
