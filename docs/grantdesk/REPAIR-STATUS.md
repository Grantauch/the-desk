# December 18 L016 census comparison accessibility

Issue #422: the census comparison slider now distinguishes No comparison from a 0.0% per decade comparison in its accessible value, updating on arrow keys, historical-rate selection and reset. The existing polite result is an atomic status so its figures retain context. Two substitutions reverse exactly to baseline; historical text, artwork, chart arithmetic, answer tags and shared saving runtime preserved. Focused baseline/candidate and hosted checks plus protected CI are required for release; physical classroom and screen-reader acceptance remain separate.

# December 18 Northwoods comparison accessibility

Issue #422: Northwoods proposal and claim buttons expose exclusive selected states with aria-pressed, and both explanations are atomic polite status updates. Five targeted substitutions reverse exactly to baseline, preserving historical wording, artwork, answer tags, notes storage and shared saving runtime. Focused baseline/candidate and hosted browser checks plus protected CI are release gates; physical classroom and screen-reader acceptance remain separate.

# December 18 L016 voice control button labels

Issue #422: initial and reset accessible names for the five PRESS TO STAMP buttons now include their visible text, preserving the demand context. This repairs WCAG 2.5.3 label-in-name for speech input. Six targeted replacements reverse exactly; narrative, artwork, all answer tags, interactions and shared saving runtime are unchanged. Focused responsive checks, protected CI and hosted acceptance are required before LIVE; physical classroom and assistive technology acceptance remain separate.

# December 16 L018 accessible Turn In region

Issue #422 / Team Desk #527: The Debt Didn’t Move now exposes its existing Student Turn In label as a named region. Hosted baseline had zero Student Turn In region landmarks; current axe did not report an automated violation. One role attribute preserves the narrative, all six textarea identifiers, lesson interactions, artwork and shared saving runtime. Focused responsive WCAG and lesson checks, protected CI and hosted acceptance are required before LIVE; physical classroom and screen-reader acceptance remain separate.

# December 16 Two Sources accessible Turn In region

Issue #422 / Team Desk #520: Two Sources now exposes its existing Student Turn In label as a region. Baseline reproduced aria-prohibited-attr on the generic div. One role attribute preserves the narrative, five answer identifiers, lesson interactions, images and shared saving code. Responsive accessibility, protected CI and hosted acceptance required before LIVE; physical classroom acceptance remains separate.

# December 16 L016B accessible Turn In region

Issue #422 / Team Desk #519: They Said No now exposes its existing Student Turn In label as a region. Live baseline reproduced aria-prohibited-attr on the generic div; one role attribute fixes it. Narrative, lesson scripts, answer identifiers, images and shared saving code are preserved. Focused responsive accessibility and protected CI plus hosted verification required before LIVE; physical classroom acceptance remains separate.

# December 15 optional Munich declaration exhibit

Optional inline declaration preserves sentence marking and five dates without required answers. Existing host assessment and save scripts and legacy assignment fields remain unchanged. Standalone discovery card removed; old assignment links to the exhibit. Protected checks and hosted acceptance required before LIVE. Team Desk #474 / issue #422.

# December 15 L016 accessible Turn In region

Issue #422 / Team Desk #518: The One That Passed labeled Turn In slot now has region semantics, so screen readers can expose its existing Student Turn In name. The live baseline produced aria-prohibited-attr. This one-attribute correction preserves narrative, answer identifiers, assets and shared save code. Responsive full-page accessibility, lesson interaction checks, protected CI and hosted verification are release gates. Physical classroom acceptance is separate.

# December 15 L018 artwork keyboard access

Issue #422 / Team Desk #517: The Debt Didn’t Move artwork viewer now uses a native modal dialog. Keyboard opening focuses Close, the background becomes inert, Escape and Close return focus to the originating zoom button, and expanded images inherit the scene description. Narrative, image bytes, answer identifiers and shared save runtime are unchanged. Focused browser regression and protected CI must pass; production and physical classroom acceptance remain separate.

# December 15 The Margin photograph delivery

Issue #422 / Team Desk #516: serve the existing 1280 by 773 Johnstown Tree in House photograph from GrantDesk and link the complete image. Wikimedia Commons identifies the 1889 photograph, unknown photographer, PHMC source and US public-domain status. Exact downloaded derivative SHA256 908db53f431634429a58a0fb7f9e9473dd8e791a3a49c72fbb7858fdd9456274. Narrative, artwork fallback and save scripts preserved. Archive regression checks cover blocked external hosts, failed local media and JavaScript disabled. Sparse local checkout cannot run the complete canonical gate; protected CI and hosted verification are required before LIVE. Physical classroom acceptance is separate.

# December 14 Death Harvest photograph delivery

Issue #422 / Team Desk #515: serve the unchanged 1905 Yale–Harvard public-domain photograph from GrantDesk and add complete-image access. Archive identity and exact source bytes verified. Existing archive fallback, lesson narrative, other artwork and scripts preserved. Regression coverage includes blocked external hosts, failed local media and no JavaScript. Sparse local checkout and disk space prevent the full canonical gate; protected CI and live acceptance remain required. Physical classroom acceptance is separate.

# December 14 Northwoods document delivery

Issue #422: serve the two unchanged public-domain Northwoods document scans from the student site and add keyboard-accessible complete-page links. Archive/rights records verified; original narrative, lesson scripts and save runtime preserved. External-image blocking, local-image failure and no-JavaScript fallbacks are covered by the archive browser suite. Local sparse checkout cannot run the canonical full gate; protected CI and hosted acceptance remain required. Physical classroom acceptance is separate.

## December 7 L016 archival image disclosure

Issue #422: corrected the L016 source-register disclosure that still called the displayed railroad photograph AI-authored. The note now identifies Alfred A. Hart’s 1865–1869 stereograph and distinguishes the worksite from the 1867 strike, while identifying the mining camp and Episode Two steamship as illustrations. Public provenance and s1 visual-anchor metadata agree with the displayed tunnel photograph. The two inherited transition-section rules referenced undefined --paper-ink and rendered pale text on paper (1.22:1); they now use the existing --ink token. Original scripts, image bytes, unrelated CSS/HTML, lesson narrative and service code are preserved. Seven local Chromium cases passed at 320/390/1366/1920 pixels, touch, reduced motion and JavaScript-disabled reading; all six scripted cases had zero WCAG A/AA violations and all cases had zero runtime errors. Source disclosure, ratio/reset and census comparison/reset passed; phone and Chromebook screenshots inspected. Canonical verification, protected CI, normal merge and hosted acceptance remain separate gates. Physical classroom acceptance remains pending; broader #422 stays open.

## December 6 opening archival source navigation

Issue #422 / Team Desk405: the opening source link in They Said No used a retired National Archives URL that freshly returned HTTP 404 / Page Not Found. Replaced that single href with the current San Francisco highlight for NAID 2641490 already used by s13. Original lesson text, image bytes, CSS, scripts and student services are preserved. Source destination verified; canonical verification, protected CI, normal merge and live navigation acceptance are separate gates. Physical classroom acceptance remains pending; broader #422 stays open.

## December 5 Wong Kim Ark document inspection

Issue #422 / Team Desk385: They Said No s13 now links the complete unchanged 497 by 782 Wong Kim Ark departure statement and the current National Archives San Francisco highlight for NAID 2641490. The old exhibit image-detail link returned Page Not Found. Caption distinguishes the November 5, 1894 notarization from the 1895 denial of reentry and the 1898 ruling. Two existing host-break rules referenced undefined --paper-ink, producing 1.22:1 pale text on paper; switching to the existing --ink token resolves the reproduced contrast failure. Seven local Chromium cases passed at 320/390/1366/1920 pixels, touch, reduced motion and JavaScript-disabled reading; six scripted cases had zero WCAG A/AA violations and zero runtime errors. Tab/Enter opens the full local image; filter, voyage, proof, ledger, reading mode and index controls pass. Original scripts, unrelated HTML and all three sealed image assets are preserved. Phone and desktop screenshots inspected. Full canonical verification passed with zero errors/warnings, 65 built pages, 216 HTML files, 7184 references and 413 sealed files; built StoryHub browser checks passed 4/4 and independent review found no actionable issues. Protected CI, normal merge, production identity and hosted acceptance remain separate gates. No student records or live student services used. Physical classroom acceptance pending; broader #422 remains open.

## December 5 L018 archival image disclosure

The Debt Didn’t Move previously described all narrative images as generated despite including the separate Library of Congress Bryan photograph. The art note now distinguishes fourteen generated scene illustrations from that archival image. The caption identifies its 1896 campaign-era context, copyright credit and LOC LC-USZC2-6259, without identifying the appearance as the Cross of Gold speech. Source/rights and complete unchanged local-image links are present. Official LOC record 2001697076 rechecked; source notes and Bryan’s visual-anchor metadata aligned. Seven local Chromium cases passed at 320/390/1366/1920 pixels, touch, reduced motion and JavaScript-disabled reading; six scripted contexts had zero WCAG A/AA violations and zero runtime errors. Existing debt, jurisdiction, platform, monetary-perspective and fusion controls passed. Phone and desktop screenshots inspected. Original photograph, CSS and scripts are byte-identical. Canonical verification, protected CI, normal merge, production identity and hosted acceptance remain separate release gates. Broader issue #422 remains open.

## December 5 Pullman housing photograph evidence

Issue #422 / Team Desk374: section s12 of Who Showed Up displays the complete unchanged 1024 by 801 Pullman housing photograph beside the narrative, stacking on phones. No crop, filter or narrative overlay remains. The normal-flow caption identifies Detroit Publishing Company and LC-DIG-det-4a08075, distinguishes the archive’s 1890–1901 date range from the exact 1894 strike, and provides archive/rights and complete local-image links. Seven local Chromium cases passed at 320/390/1366/1920 pixels, touch, reduced motion and JavaScript-disabled reading; six scripted cases had zero automated WCAG A/AA violations and zero runtime errors. Keyboard Tab/Enter opened the full 1024 by 801 image; keyboard sorting/reset and chain/order/comparison interactions passed. Source comparison confirms original narrative, all HTML/scripts outside scoped s12/CSS and all 23 sealed assets are unchanged. Phone and desktop before/after screenshots inspected. Canonical verification, protected CI, normal merge, production identity and hosted acceptance remain separate release gates. Physical classroom acceptance is pending; broader #422 remains open.

## December 4 Fort Frick engraving evidence

Issue #422 / Team Desk341: section s10 of Who Showed Up displays the complete unchanged 1280 by 1047 Fort Frick militia engraving beside the narrative, stacking on phones. No crop, filter or narrative overlay remains. The normal-flow caption identifies the drawing by T. de Thulstrup after a sketch by F. Cresson Schell, distinguishes the July 12 troop arrival and the July 23, 1892 publication from the June lockout, and links the Library of Congress, public-domain record and complete local image. Seven local Chromium cases passed at 320/390/1366/1920 pixels, touch, reduced motion and JavaScript-disabled reading; six scripted cases had zero automated WCAG A/AA violations and zero runtime errors. Keyboard Tab/Enter opened the 1280 by 1047 image; keyboard sorting/reset, chain open/reset and existing order/comparison interactions passed. Original narrative, all other HTML/scripts and all 23 sealed assets are unchanged. Before/after phone and desktop screenshots were inspected. Canonical verification, protected CI, normal merge, production identity and hosted acceptance are separate release gates. Physical classroom acceptance is pending; broader #422 remains open.

## December 3 Homestead engraving evidence

Issue #422 / Team Desk331: section s11 of Who Showed Up displays the complete unchanged 1440 by 1082 Homestead burning-barges engraving beside the narrative, stacking on phones. No crop, filter or narrative overlay remains. The normal-flow caption identifies the engraving after a Dabbs photograph, distinguishes the later barge fires from the predawn arrival and the July 16, 1892 publication from the July 6 confrontation, and links the Library of Congress, public-domain record and complete local image. Seven local Chromium cases passed at 320/390/1366/1920 pixels, touch, reduced motion and JavaScript-disabled reading; six scripted cases had zero automated WCAG A/AA violations and zero runtime errors. Keyboard Tab/Enter opened the 1440 by 1082 image; keyboard sorting/reset and existing order/comparison interactions passed. Original narrative, all other HTML/scripts and all 23 sealed assets are unchanged. Before/after phone and desktop screenshots were inspected. Canonical verification, protected CI, normal merge, production identity and hosted acceptance are separate release gates. Physical classroom acceptance is pending; broader #422 remains open.

## December 2 Pittsburgh engraving evidence

Issue #422 / Team Desk301: section s4 of Who Showed Up now displays the unchanged 1400 by 943 Pittsburgh engraving in full beside its narrative, stacking on phones. No image filter or overlaid text remains. The normal-flow caption identifies Schell’s drawing, Harper’s Weekly August 11, 1877, p. 621, distinguishes the July fire from the publication date and adds direct local image access. Original JPEG, all 23 sealed assets, narrative, scripts and all HTML outside the target section/CSS are unchanged. Seven local Chromium scenarios passed 320/390/1366/1920 pixels, touch, reduced motion and JavaScript-disabled reading. Full image geometry, no narrative overlap, keyboard source access, sorting/reset and comparison/reset passed. Six scripted contexts had zero automated WCAG A/AA violations. Phone and desktop screenshots inspected. Canonical verification, protected CI, normal merge, published Netlify production and hosted readback remain separate gates. Physical classroom acceptance is pending. Broader #422 remains open.

## December 2 Haymarket portrait evidence

Issue #422 / Team Desk294: L015 sections s8 and s9 now place the unchanged Inter Ocean Co. 1886 Haymarket trial broadside and Kanberg May 1887 jail composite in separate complete evidence frames. Narrative never overlays the records, filters are removed, captions explain the composite format and dating, and direct image links support closer inspection. The jail scan stays within its 397-pixel native width. Source/publication records rechecked. All other HTML outside the target scenes/CSS and all scripts are identical to the baseline. Seven local Chromium cases passed 320/390/1366/1920 pixels, touch, reduced motion and JavaScript-disabled reading. Full-image geometry, no overlap, keyboard source access, eight defendant rows, table sorting/reset and comparison/reset passed. Six scripted contexts had zero automated WCAG A/AA violations. Phone and desktop screenshots inspected. Canonical verification, protected CI, normal merge, Netlify publication and hosted acceptance remain separate gates; physical classroom acceptance is pending. Broader #422 remains open.

## December 2 Martinsburg evidence frame

Owner Codex, issue #422, Team Desk282. L015 section s2 now shows the complete existing 1400 by 971 Martinsburg engraving in a normal-flow figure, beside the narrative on wide screens and below it on phones. No CSS cropping, filter or text obscures the print. The caption names Harper’s Weekly, August 11, 1877, page 620 and the engraving after D. Bendann, distinguishing publication from the July 16 narrative date. Library of Congress LCCN 00649601 rechecked; original JPEG and SVG retained. All scripts, narrative text and other scenes unchanged. Seven focused Chromium cases passed at 320/390/1366/1920 pixels, touch, reduced motion, script-disabled source access and ordinary reading mode without a PIN gate. Keyboard source access, timeline/reset, ladder/reset and full-page WCAG A/AA passed. Canonical verification, protected CI, merge, Netlify publication and hosted acceptance are separate release steps. Physical classroom acceptance pending; broader #422 remains open.

## December 1 Pullman opening evidence

Owner Codex, issue #422, Team Desk task 277. The Who Showed Up opening separates the June 1894 date argument from the existing Pullman photograph, preserving its full frame without filters or overlaid text. A normal-flow source caption distinguishes the archive’s year-level date from the three named days. Phone layouts stack text and evidence; larger screens place them side by side. Original image bytes, all other scenes, lesson scripts, and shared reading/save runtime are retained. The page remains reading-only, with no answer fields or PIN gate. Focused Chromium checks cover 320/390/1366/1920 pixels, touch, reduced motion, script-disabled reading, source keyboard access, timeline/reset, comparison ladder/reset and full-page WCAG A/AA. Canonical verification, protected CI, merge, Netlify publication and hosted readback are separate release steps; physical classroom acceptance is pending. The broader visual overhaul remains open.

## December 1 Two Sources archival context

Owner Codex, issue #422, Team Desk task 270. HH L06 now displays the existing local Watergate photograph at the transition into the documented investigation. The complete frame, readable caption and linked archival/public domain records identify Yoichi Okamoto's May 1973 EPA DOCUMERICA photograph, NARA 546613 / 412-DA-4126. It illustrates the setting a year later rather than claiming to show the June 1972 break-in. The source original was rechecked and visually matched; the 85,655-byte local JPEG is unchanged. The explanatory receiver and evidence instruments remain purposeful native graphics.

Seven focused Chromium cases passed phone, Chromebook and board widths, touch-enabled mobile, reduced motion, script-disabled source access and isolated PIN gate. Tracing/reset, independent-source grouping and the Watergate disproof fields passed; all five script-enabled ungated contexts had zero full-page WCAG A/AA violations. Mobile and Chromebook screenshots were inspected. The real Turn In source with fictional accounts passed PIN entry, autosave, fresh-browser recovery and final submission. Assignment scripts and response fields are unchanged. Full canonical `npm run verify` exited 0: 65 built pages, 215 HTML files, 7138 local references, 38 releases and 407 sealed files. The built StoryHub browser suite passed 4/4. Protected CI, normal merge, Netlify publication and hosted acceptance remain distinct pending steps. Physical classroom acceptance is separate, and broader issue #422 remains open.

## November 30 Why They Fought optional introduction

Issue #637 continues the lesson-specific introductions from #448. The new reading at `/storyhubs/view/ush9-bytesize-why-they-fought/` distinguishes the 1914 outbreak from Italy's 1915 entry and the U.S. declaration against Germany in April 1917. Its country files are explicitly a selection, and the Zimmermann Telegram is described as a conditional proposal rather than a Mexican alliance that took effect. Museum, Office of the Historian, National Archives and image-rights links accompany the evidence. The existing scan, lesson, answer fields and save runtime are unchanged. Students can choose the introduction from the library card or go straight to the original lesson.

All six built Chromium journeys passed phone, Chromebook and board widths, touch and keyboard entry, library discovery, reduced motion and script-disabled reading/navigation. All five script-enabled contexts had zero full-page WCAG A/AA violations; axe was not run in the script-disabled context. The existing lesson passed PIN entry, autosave, another browser's restore and final Turn In against the real server code with fictional accounts. Full canonical `npm run verify` exited 0: zero errors and warnings, 65 built pages, 215 HTML files, 7136 local references, 38 releases and 407 sealed files. Verification did not change tracked source. Exact-head protected checks, merge, Netlify deployment and hosted acceptance remain separate release steps; physical classroom use is unverified.

The protected browser run exposed a fixed Marne/Somme introduction allowlist. Its correction admits the new optional link while explicitly asserting that the original Why They Fought primary lesson URL is retained. All four previously failing library cases passed in the complete local 91/91 extended-browser suite. A fresh full canonical run after that test correction also exited 0 with the same build and validation counts. No product code changed for the correction; fresh final-head protected CI and production acceptance are still required.

## November 27 Hall Pass active PIN agreement

Signed student actions now require every active class membership for that student to carry the same PIN hash that was just entered. An inactive historical hash no longer makes the current credential version look changed. Disagreeing active hashes fail before a one-use action proof is issued. The local Hall Pass runtime passed 448 checks. This is source only: it does not deploy Apps Script, rotate any PIN, or change the RC2 installer, VERSION.json flags, or the Apps Script deploy workflow.

## November 22 Manifest soundtrack integration

Grant authorized live release of the supplied soundtrack and procedural audio. Copper and Talon is the recurring main theme; West of the Divide is gated exclusively to endScreen(true), after full-game completion. Copper Sky plays at camp. The master Sound switch controls music and effects, including title and ending controls; hidden tabs pause audio. Local syntax, media decoding, and audio-state regressions pass. Canonical verification, protected CI and production readback are pending; physical-device listening remains unverified.

## November 21 Story Hubs library redesign

Scope: the approved field-atlas library only. The existing 77 Story Hub links remain unchanged. The new Somme listing points to its existing public map and does not change its other listings or lesson. The library adds search, course and activity filters, and responsive paging. Without JavaScript it shows all 78 original destinations. Art uses existing public assets with the Sarajevo illustration credited in the library and full provenance retained in the lessons. No lesson content, assignment systems, or globe homepage changed.

Production build, static link and sealed-asset checks, and focused Chromium at 320, 390 and 1440 pixels passed locally. Exact-head protected CI, production publication and classroom-device acceptance remain separate gates.

## November 18 Curiosity Desk catalog outage repair

Owner Codex, issue #411. The catalog function now returns one explicitly labeled selected archive record from the existing reviewed data for each collection when the Library of Congress is unavailable, empty, malformed or restricted. Live records remain preferred. Archive responses are not cached, allowing the next request to recover. The browser retains its selected artifact and source links without repeating the upstream request after an explicit server fallback. Live-data validation still reports degraded catalog health when selected records are served.

Handler regressions passed for all five collections, live preference, recovery and invalid collection names. Built Chromium checks passed at 320, 390 and 1440 pixels for collection switching, loaded archive images, context reveal with the keyboard, source links, artifact cycling, reduced motion, WCAG A/AA and page fit. Live-result loading, the development-only direct catalog path and the initial no-JavaScript source link also passed. Canonical verification, protected CI, normal merge, production readback and actual school-device acceptance remain separate release evidence.

November 19 release continuation: full local verification and protected site check 44321311637 passed on exact head `94610035934c669a8fce6185a25373f661f07ddb`, including the Curiosity browser suite and all required full/browser steps. Current main `839be9c` was integrated cleanly while preserving subsequent releases. Integrated full local verification passed with zero errors, 55 pages, 183 HTML files, 5908 references and 327 sealed assets; focused Chromium re-passed at 320/390/1440. Fresh integrated-head protected CI, normal merge and exact production readback remain required; no live or physical classroom acceptance is claimed by this checkpoint.

November 20 release continuation: integrated current main `af6113a`, preserving all newer releases. Fresh GitHub confirms PR #412 is still open despite an earlier saved merge note. Current integrated handler and built Chromium checks passed at 320/390/1440, including live recovery, local fallback and no-JavaScript sources. Full integrated npm run verify exited 0: zero errors and warnings, 55 built pages, 190 HTML files, 6067 local references and 37 releases/360 sealed files. Independent review approved. Exact-head protected CI, normal merge and production verification remain pending.

Latest main `0b01ef1` integrated cleanly. A controlled 10.2-second archive response reproduced the browser ten-second deadline abort and redundant LOC retry. The twelve-second browser deadline now allows function/network overhead beyond the nine-second upstream budget. The new regression and complete focused browser suite pass, and independent review approved the fix. Combined-source npm run verify passed with zero errors and warnings, 55 pages, 190 HTML files, 6070 references and 37 releases/360 assets. Final-head protected checks, normal merge and production acceptance remain pending.

## November 19 Medal of Honor exhibit

Owner Codex. Redesigned the World War I project's landing page, 21 veteran profiles, student picker and workspace, teacher desk, and report cover. Kept the original URLs, project fields, official citations and assignment service. The gallery serves two WebP sizes per veteran, with source credits on every profile. Stowers uses the U.S. Army forensic reconstruction distributed by the National Park Service. Stockham's image is the medal awarded to him. The landing photograph is from the Library of Congress. The hero displays Frank Luke Jr.’s actual Medal of Honor, photographed by Ken LaRock for the U.S. Air Force, with brief glints and a still reduced-motion treatment.

The focused Chromium suite passed all six journeys, including all 21 images, citations, maps and profile links, narrow layouts and automated accessibility, synthetic solo/partner work, class-specific claims, report printing and teacher presentation. Protected checks and production deployment are tracked separately. No classroom-device acceptance has been performed.

## November 19 experience catalog publication

Owner Codex, PR #421 / tracker P421, first release batch for #422. The centralized inventory preserves all 37 original activity URLs while separating 17 games, five practice activities, nine simulations and six investigations. Simulations retains the five teacher-led collections and adds three links into existing Story Hubs. The current Story Hub catalog contains 77 entries, correcting the earlier count of 72. The trench cover uses the already credited John Warwick Brooke / IWM Q 4135 photograph within the same lesson.

Rendered review reproduced the legacy theme CSS overriding all five subject palettes, including pale Blitzkrieg text on the cream newspaper background. Subject selectors now win over the legacy rules, including title styling; a computed-style regression failed before correction. Focused Chromium passes at 320, 390, 1366 and 1920 pixels: category membership, all 77 story cards, credited cover, fieldwork keyboard controls, page-finder navigation, assignment PIN gate, no-JavaScript routes, viewport fit and zero automated WCAG A/AA violations on all three catalog pages. Full `npm run verify` exited 0: zero diagnostic errors or warnings, 55 routes, 186 HTML files, 6,006 local references, 37 sealed releases and 360 sealed files. Exact-head protected CI, normal merge and verified Netlify production remain separate pending gates. No assignment HTML, PIN or Save/Turn In code changes. The broader scene and artwork overhaul in #422 remains open; physical classroom acceptance is separate.

Protected integrated run 44629366194 passed full verification, Checkaverse, assignment saving and earlier browser journeys, then exposed an old discovery assertion expecting Constitution Day on Games. The corrected journey follows Games to Simulations, opens the investigation and verifies the same assignment URL and answer control. The complete discovery/privacy/buzzer suite passes at 320, 390 and 1440 pixels. This test-only correction still requires fresh protected checks.

## November 19 Turn In timeout investigation

The afternoon incident showed a burst of completed web-app executions taking tens of seconds to over four minutes. The service recovered before a live synthetic probe, and saves resumed. The execution list did not identify the operation that started the stall.

Synthetic reproduction showed 350 roster workbook opens across 105 sign-in, save and submission requests. The server patch reduces those opens to 105 and adds private phase timings for slow requests. The website patch staggers autosave, preserves retry spacing through edits and uses one bounded request when sign-in times out. Production publication and classroom acceptance are tracked independently. The Apps Script rollout follows the existing production approval gate.

## November 19 assignment sign-in diagnostics

The shared assignment client displays an opaque support code for a server-rejected sign-in and separate codes for browser-side failures. The matching private Apps Script log records the assignment, version, stage, and failure reason without credentials or student work. The editor health function checks actual dependencies without using the roster cache or writing to Sheets. Source verification uses synthetic accounts. Protected CI, the website release, the existing Apps Script deployment, and classroom sign-in are separate checks.

## November 17 Reconstruction Case File student publication

Owner Codex, issue #383 / tracker R05. The additive `reconstruction-case-file-student.html` edition uses the shared PIN gate and account saving. All six sections remain mounted, preserving 23 text fields and 26 choice groups across navigation, account restore and Turn In. The unowned browser-wide legacy draft is discarded. The original source is retained; old bookmarks redirect, and Games, U.S. History Unit 1 and the sitemap expose the student edition.

Synthetic Chromium passed at 320, 390 and 1440 pixels for complete cloud restore in another browser context, same-tab reload, summary/download/Turn In, keyboard controls, shared-device sign-out and a different student's blank file. WCAG A/AA and width fit passed after feedback in every section. Five public references work without JavaScript. The land question acknowledges the Southern Homestead Act while distinguishing it from a general land guarantee. Canonical verification, protected CI, normal merge and production readback remain separate release checks; physical classroom acceptance remains pending.

November 18 integration preserves the newer releases on main. Independent review reproduced missing wrong-answer feedback because styles still targeted the old controls. The corrected selectors restore distinct correct and dashed incorrect feedback for markup fieldsets and table inputs. A failing browser regression now passes at every supported width; re-review found no blocking issues. Build, static validation and built Games/course navigation pass.

## November 17 BS High student publication

Owner Codex, tracker #360 R02. The additive `bts-bs-high-student.html` edition keeps the existing Desk Save assignment ID and replaces the browser-wide draft with Desk Save. Written responses, choice and sequence work, safeguards, allocations, and source selections reach the same account draft and Turn In. The previous browser-wide draft is cleared because the browser cannot identify its owner. The original source remains available in Git. Beyond the Scoreboard, Games, the sitemap and old bookmarks lead to the corrected edition.

Focused Chromium verified keyboard input, a fresh-device restore, Turn In through the Apps Script test harness, and a second synthetic student getting a blank case after sign-out. Protected CI, production routing and physical classroom acceptance are separate checks.

## November 17 Blitzkrieg publication

Codex recovered the original Blitzkrieg tower-defense game from Grant’s Grok export as an additive, standalone Games entry. This release includes the original twelve waves on one fictional road, input cleanup, a narrow-screen layout repair, sprite transparency cleanup, and historical context from the U.S. Holocaust Memorial Museum. Saves are local to the browser.

Desktop and mobile Chromium passed the first-wave workflow and all 25 game assets loaded. Protected CI, production readback, and physical classroom testing remain release evidence outside that local check.

## November 17 Roswell Signal student publication

Owner Codex, tracker #360 R06. The additive `hh-roswell-signal.html` edition uses the shared PIN gate and keeps five writing fields and two evidence selections mounted across all twelve screens. Practice choices and navigation stay in the current tab and reset at sign-out. The old browser-wide draft has no verified owner, so the student edition discards it without displaying or importing it. The original source is retained and classroom bookmarks redirect to the student edition. Games, Hidden History Unit 1 and the sitemap link to it.

The synthetic browser walkthrough covers all ten evidence transmissions, the completed report download, same-tab refresh, another device's account recovery, Turn In and shared-device sign-out. The mobile match arrow no longer covers the material buttons, and answer rerenders preserve keyboard focus when the control remains available. Protected CI and the production readback are separate release checks. School-device acceptance uses the normal classroom rollout.

## November 16 Situation Room student publication

Owner Codex, tracker #360 R07. The additive `situation-room.html` edition replaces numeric scoring with written trade-offs and pairs six decisions with October 1962 records. The chronology links to the National Archives, JFK Library, and Office of the Historian. A discussion debrief invites students to compare public and private accounts. Choices, feedback, debrief, and restart support keyboard navigation. The timeline also works without JavaScript. Games and Cold War America link to the corrected edition, and legacy bookmarks redirect there.

Focused Chromium checks passed at 320, 390, and 1440 pixels for all 18 choices, keyboard focus, replay, WCAG A/AA, and page fit. The six timeline entries and eight source links passed the JavaScript-disabled check. Protected CI, merge, production readback, and classroom acceptance are separate release checks. The activity collects no student information or work.

## November 15 Evidence Locker student publication

Owner Codex, issue #374. Native buttons replace mouse-only evidence selection and filing. Learners can revise cards before filing, receive status announcements and keep focus through selection, filing, report and reset. Four historical summaries link to the Church Committee report and Senate's committee history; the other four cards and claim B are explicitly invented practice examples. The report counts sorting matches and explains evidence quality instead of presenting invented certainty percentages. The additive evidence-locker.html edition preserves the original underscore-named baseline; existing classroom URLs redirect to the corrected edition. Games and the sitemap make it discoverable.

Focused Chromium passes complete keyboard journeys, corrected and deliberately inverted filing, reset, reload, no external requests, WCAG A/AA and viewport fit at 320, 390 and 1440 pixels. Build and static validation pass (174 HTML files, 5779 local references, 35 releases and 264 sealed assets). The source trail is also readable without JavaScript. Protected full CI, merge and exact production readback are separate pending release checks at this source checkpoint. Physical school Chromebook and school-network source access remain field checks. No student service is used.

## November 15 Boss Fight Review student publication

Owner Codex, issue #373. The additive `boss-fight-review.html` edition keeps answer explanations until Continue, consumes each transition once, and moves keyboard focus to feedback, the next question and the ending. The original underscore-named baseline is preserved in source; existing classroom URLs redirect to the corrected edition. The corrected edition adds source links, qualifies monopoly/scrip/strike claims, replaces unsupported Title IX word-count and participation claims, dates the NCAA NIL question to July 2021, distinguishes invented scores from grades, and appears in Games and the sitemap. The game stores and transmits no work.

The original timeout and BODY focus defects reproduce on source byte-identical to the live baseline. Focused Chromium passes win/loss, all 12 explanations, persistent feedback, duplicate activation, focus/keyboard, WCAG A/AA, viewport fit and stateless play at 320, 390 and 1440 pixels; references remain readable with JavaScript disabled. Canonical verification, protected CI and exact production readback are separate release checks. Physical classroom acceptance remains pending.

November 16 release evidence: PR #375 and the merged-main build both passed every protected check. Netlify production `6afa4e9afce86210233775dc` published merge `491e6bff9cdd1114992c2b2679c59f005a4dcd9d`; the live HTML matches SHA256 `1f3ff162adc2887a021813a26fa5aeefed8df34f417098b15208f5753ae0d2c8`. Both old URL forms redirect to the corrected file and the Games card opens it. The remote browser harness now waits for the restart document to load before reading its game scope, repairing a test timing race found during live acceptance. The published game HTML is unchanged; final live gameplay evidence is recorded in #373.

## November 13 Market Shock Arena prices and student publication

Owner Codex, issue #371. Inventory quotes now use each round's ingredient cost, and the rival comparison uses the advertised $7. Learners keep each round's news, choices and economics note until pressing Next round. Insufficient cash for the next minimum prep ends the season instead of trapping the player. The page explains its invented demand, price, reputation and cost rules and appears in games. Focused browser acceptance, canonical verification, protected CI and production readback are separate release checks; physical classroom acceptance remains pending.

## November 13 Checkaverse houses and Kettle Creek buildings

Codex recovered the Gemini Sprite Book cottage, stump and creek houses and the Kettle Creek store, apothecary, clinic and daycare from draft PR #284. They use the same versioned-file fallback as the plaza landmarks (original PNGs, then the existing shapes). Local Chromium loaded a saved trainer's Kettle Creek, drew the cottage and all four buildings, and repeated the walk with the versioned and then both generations missing. The stump and creek houses appear only on claimed Neighborhood plots; their delivery and fallback requests are checked but not drawn. Independent release verification and physical Chromebook use are pending.

## November 12 Checkaverse plaza artwork recovery

Codex recovered the Gemini Sprite Book arena, market stall, bus and notice board from draft PR #284. The current map draws the versioned art at existing placements. The original files serve older clients and replace missing versioned images. Local Chromium verified the new artwork and both fallback levels at Chromebook size. Independent release verification and physical Chromebook use are pending.

## November 12 student discovery and navigation

Owner Codex. Reconciled all 109 root HTML hub experiences against the two catalogs and inspected the 13 exceptions. Add the student Jeopardy join page and repaired Constitution Day case files to games; replace the stale U.S. History Jeopardy V2 link with V3, remove V2 from the sitemap and remove prototype Lab/Situation Room navigation. Original files remain available for existing links.

Constitution Day uses the shared save runtime with unchanged `q:` keys, accessible response labels and first-period support. Focused synthetic browser checks pass at 320, 390 and 1440 pixels, including shared-device isolation, refresh/clear, all three course panels and failed join behavior. Full canonical `npm run verify`, 72/72 main UI cases and 78/78 extended browser cases passed. Protected CI and production publication remain separate at this source checkpoint. The disposition table and full inventory are in [the audit](../student-discovery-audit-2026-11-12.md); held activities have not been repaired or promoted. Physical school-device/network and real teacher-hosted game acceptance are separate.

## November 11 Cinematic Atlas visual polish

Owner Codex. Illustrated clouds use a single drifting field with shaded wisps and tall cores. Expanded mode brings teaching tools onto the globe, adds decluttered country labels for the active map, and draws an animated great-circle measurement with labeled pins and reduced-motion support. Iran and North Korea cards correct the U.S. diplomatic relationship field, and the 1914 snapshot uses Republic of China. Protected CI, live readback and physical Chromebook use are tracked separately.

## November 12 Checkaverse battle artwork recovery

Codex recovered the Gemini Sprite Book front and back poses for Mochi, Bolt and Ember from draft PR #284. The battle screen chooses stills for reduced motion, and the original founder PNGs back up the versioned files. Local Chromium verified all four founders in visitor battles, including one complete turn and image failure recovery. Independent release verification and physical Chromebook use are pending.

## November 11 orbital events

Owner Codex. Seven classroom reconstructions and illustrations play as their locations face the idle homepage globe. Expanded mode offers a year-filtered scene picker and replay. Reduced motion uses a static frame. Local Atlas unit tests and the site build pass. Protected browser checks and production readback are separate.

## November 11 Cinematic Atlas atmosphere and homepage glass

Owner Codex. The Earth shader deepens the illustrated cloud banks and adds a broader blue and amber atmospheric halo. The homepage adds soft haze behind the globe, frosted Explore and story controls, and glass-inspired surfaces on the daily links and instrument strip. The globe strengthens day-night contrast and terrain relief, adds a cloud and haze toggle, and measures great-circle distances with two globe pins. Current country cards use archived facts, and six sourced border snapshots show the selected historical names. The atmospheric effects reuse existing meshes and textures. Protected CI, production readback and school Chromebook performance are tracked separately.

## November 9 GrantDesk Ready viewer

Owner Codex. Forward-ports the browser-local Ready Snapshot viewer from PR #86. The direct `/ready/` route accepts a sanitized JSON file or opens a labeled sample. Invalid imports clear the previous result, and clearing or choosing another input prevents a late file read from restoring stale data. The release adds the snapshot unit checks and synthetic browser journey to the existing verification suites. The GoClassroom scanner remains a separate integration.

## November 6 unpublished-work integration

Owner: Codex. Grant requested publication of finished website work and an audit of all open PRs. The release combines the remaining WWI trench props (#312–#314), Kettle Creek graphics (#300, excluding companion following under the Design Bible), and current assistant-board navigation (#288), preserving the newer Hall Pass/StoryHub baseline. It fixes the delayed trench return fade and checks authoritative resident rosters instead of an invalid fixed commuter count. Both museum suites are added to protected browser acceptance.

The initial public crawl returned HTTP 200 for 250 distinct page URLs. Checkaverse publicly reports healthy 0.15.0; its source update still requires the separate PC runtime. TheAtlas is offline in Desktop Commander, so no game process or private storage was touched. Source, local verification, protected CI, Netlify publication and physical school acceptance remain separate evidence stages. Hall Pass distribution/cutover and the approval-guard draft remain outside this release. The Windows kiosk screenshot path is repaired with fileURLToPath; real synthetic kiosk flows pass at320/768/1366. Canonical verification passed with zero errors/warnings,167 HTML files and5464 references on the preceding source tree; protected CI verifies the final tree separately. The catalog also retains eight BTS Unit2 coming-soon entries awaiting student-publication QA. The complete [open-PR inventory](../publication-readiness-2026-11-06.md) explains which old drafts and prototypes are still held and why.

Protected run 42330229902 passed full verification, the Checkaverse and main browser suites, and museum observation, then timed out polling the settled supply-tour fade for two seconds. Both museum suites now assert that the finale state clears and the configured return transition is at most one second before waiting for a rendered transparent overlay. The product fade is unchanged at 350 ms; this separates animation timing from a slow software-rendered frame. Fresh protected browser verification is required.

## November 6 resource access repair

Owner: Codex. All 128 originally linked Drive resource IDs resolved. Twenty owner-only lessons and three named-account-only lessons now have school-domain viewer permission with link discovery disabled; independent permission readback confirmed all 23 and existing grants were preserved. One group-shared resource needs intended-student acceptance. No broad public sharing was applied.

The explicitly unreviewed Station Sheets & Claim Cards draft stays private and is marked coming-soon rather than linking students to an access-request dead end. The public catalog now has 136 records, 127 links and nine coming-soon entries. Targeted catalog fixtures, the 54-route build and static validation pass (167 HTML files, 5464 local references, 32 releases/244 sealed assets). Full canonical verification then passed with zero diagnostic errors/warnings. The final Netlify preview served the corrected catalog and five exact model files. Protected promotion remains pending at this source checkpoint. No student identifiers or private permission-recipient IDs are recorded here.

## November 4 trench supply polish

Owner: Codex. Three M1903 Springfield/M1905 bayonet reconstructions replace the rifle sticks, and four generic planked timber cases replace plain boxes. The overlapping entry cases are stacked. Each class shares geometry/materials and retains an independent original fallback. Editable .blend files, generator, compact GLBs and period/source limitations are recorded alongside the earlier models.

Chrome at 1366x768 and 390x768 passes all six optional asset classes, seven stops, periscope/Escape and ladder/return with zero page errors or model warnings. Separate missing-rifle and missing-case scenarios retain only their original class while the remaining models load. Protected full checks and production readback are pending; physical Chromebook and classroom acceptance remain separate.

## November 4 trench observation polish

Owner: Codex. Three Blender reconstructions replace the simple M1917 and Adrian helmet props and wooden periscope in Over the Top. Editable .blend sources, small texture-free GLBs, museum references and display-scale limitations are included. The five helmets share geometry/materials and each optional asset has an independent original-prop fallback.

Chrome journeys at 1366x768 and 390x768 load all models, traverse seven stops, enter/exit the periscope and complete the ladder/return flow with zero page errors or model warnings. Three separate HTTP404 scenarios retain only the failed asset's original while loading the other replacements. Source scene/camera, reading text, sandbag instances and performance controls remain intact. Protected full checks, production deployment/readback and physical Chromebook/classroom acceptance remain separate gates.

## November 4 website publication recovery

Owner: Codex. The published Michael Vick release includes all merged website changes since the November 2 baseline, including the WWI week, all ten Arsenal Blender models, Over the Top sandbags and the Somme tank. PR #311 is now merged to preserve both Vick pages on main. Published commit `692e657ea5d182dfb61ebda8a06b982164c2a2df` and main merge `029a951c28097eb1cb828bf655fce013521c515b` have the identical Git tree `e6a785806234d28112e1f7d1af620a2b9ae209be`.

Eight production route checks returned HTTP 200. Prior actual production browser checks loaded all ten Arsenal GLBs and Blender trench sandbags with no page errors or model warnings. Skipped older main builds are superseded, so replaying them would roll back newer work. Credits have been restored by Grant; a fresh protected-main production rebuild and readback are the next gate. Checkaverse separately reports healthy version 0.15.0; this does not claim a server or Apps Script deployment. Draft and preproduction work remains separate from classroom-ready publication.

## November 6 Hall Pass approval guard — issue #329

Owner: Codex, branch `work/hall-pass-329-approval-guard`. Added read-only public ZIP approval checks to both verification lanes, npm build and site CI. Both Apps Script deploy entrypoints now require owner/main/repository/event/exact confirmation and an explicitly open cutover flag before source, credentials or network access. Workflow jobs also restrict manual dispatch and reruns to the owner. The existing candidate builder still refuses public output. Flags and application source remain unchanged.

Ten fixture test groups pass, including copied deploy entrypoints with no credentials and a fetch trap, public ZIP negatives and copied npm build/verification lanes. Syntax, workflow YAML and whitespace checks pass. The source-review tree intentionally exited 1 at the new guard on the inherited public RC1 ZIP while `distributionApproved` is false. No deployment workflow, template publish, ZIP publication, private data access, production write or PIN change occurred. The review commit uses `[skip ci]`; protected CI is separate. See [protected checks and limitations](../hall-pass-approval-guard.md). Owner/district approval and the freeze-SHA comment on #319 remain mandatory; a technical flag or passing fixture is not approval.

November 13 integration uses Option A. The rc.1 ZIP moved to `distribution/archive/HallPass-Teacher-Installer-v1.0.0-rc.1.zip`, outside `public/` and outside the teacher-kit packaging whitelist. The setup page keeps the details block and replaces the download link with a paused note. `distributionApproved` and `productionCutoverAuthorized` stay false. The live rc.1 download disappears on the next site deploy. No deploy workflow was run for this integration.

## November 5 published-link recovery after actual blank-copy verification

Owner: Codex. PR #322 was merged as 60eecb1e12f9890e951012f20617f40b766e8a0d; template publication 42132761794 read back seven exact files and Netlify 6aed16d3db9dfd32ea7525ea published that merge. A real school-account blank test copy loaded/saved the wizard and opened its empty teacher dashboard. The remaining link step failed because Google reported an enabled editor-only /dev address in an editor probe; the bound setup also returned an unusable /exec address in a legacy school URL shape. This is observed fresh-copy evidence, separate from the synthetic browser suite. No student records or classroom deployment were used.

The follow-up adds an authenticated published-app visit as the discovery fallback. It records Google's own /exec URI with this script's identity; it never accepts an arbitrary pasted URI as proof. Finish setup separately matches the pasted deployment ID before saving the existing dashboard/kiosk links. Other-copy receipts, wrong-owner access, malformed and test links remain rejected. All three Google school URL forms are supported. No new scopes/services or permission weakening. The public guide makes Start my Hall Pass primary and the existing RC1 download optional; first setup needs a computer, daily dashboard use supports a phone.

Local focused verification passes: 445 runtime behaviors and actual-HTML Chromium failure/retry, fallback refusal/completion, changed-input clearing, phone/dialog fit and WCAG A/AA. Canonical verification, protected CI, follow-up template publication and a fresh-copy completion remain pending at this source checkpoint. The blank master now retains exactly one existing setup button after reload, before first authorization. Existing teacher copies and managed-device/classroom acceptance remain separate. Graphics and game behavior are excluded.

## November 5 visible Hall Pass setup and app entry

Owner: Codex. The teacher reported a collapsed Sheets toolbar prevented initialization. The template now keeps a visible opening page with a large local image button assigned to Start setup; initialization retains that page and saves verified dashboard/kiosk hyperlinks. Teachers use the existing web app for daily tasks. The menu remains a backup. Google authorization and publishing remain explicit one-time owner actions.

The wizard discovers its own deployment, rejects another copy’s link, shows the school account, and distinguishes saved links from classroom readiness. Phone layout, link labels and 1–5 pass capacity are preserved. Browser-first instructions make Windows integration optional. The review ZIP keeps its publication hold and IT checks; the immutable public RC1 package is unchanged.

Focused source checks pass, including 442 synthetic runtime behaviors, exact school-directory isolation and package integrity negatives. Canonical verification and new-head browser acceptance are pending. The earlier recovery head passed protected run 42118092883, which does not cover this newer wrapper. Actual fresh-school-account image execution/consent, the copied teacher’s policy and the managed Chromebook still need field evidence. No production deployment, real credential or independent teacher copy was changed.

Focused follow-up: Chromium run 42124188205 passed the wrapper screens at phone/dialog sizes, including discovery failure, verification retry, direct links, readiness language and WCAG A/AA, plus the resident journey. Screenshots were visually inspected. The teacher dashboard was then moved above sharing links so the everyday app is first; final-head acceptance remains required.

## November 5 Hall Pass setup startup recovery

Owner: Codex, follow-up to PR #322. The other teacher's screenshot shows Google's storage PERMISSION_DENIED response. The wizard incorrectly continued to an empty form after its initial settings read failed. It now stops on a recovery screen, blocks Next/save navigation until a valid load, offers explicit retry, and retains save inputs after later failures. Public setup guidance and the review kit explain Google's documented single-account recovery and escalation if the school-account policy still blocks access. Existing independent copies do not automatically receive hosted template updates.

The user's current request authorizes this setup repair and its protected source/template/site promotion. The finished schoolwide kit remains subject to the actual two-account and managed-Chromebook acceptance gates. No classroom server, existing production deployment, public RC1 archive or real credential is changed by this code batch. Focused Hall Pass checks pass: 441 runtime behaviors, structural/handoff validation, independent-room directory tests, setup handler regressions and package integrity negatives. Browser coverage uses synthetic Google replies only; local Chrome startup is blocked by the execution environment. Full local canonical checks are running. Protected CI, template publication and exact site readback remain separate pending gates.

Validation follow-up: full local canonical verification passed with zero diagnostic errors/warnings, 54 built routes, 167 HTML files and 5464 local references. Isolated Chromium run 42104433254 passed the actual setup UI; the phone recovery screenshot was visually reviewed. Protected run 42101937464 passed full verification twice but stopped on the existing visitor/resident canvas-tap timeout before Hall Pass browser acceptance. The fixture now waits for a visible, unobstructed resident stop before sampling coordinates and still asserts a real click and the correct conversation. This is Phase 3 / core loop step 4 test setup only; game behavior is unchanged. Isolated run 42107816045 passed the repaired fixture and Hall Pass tests. New-head protected CI, template publication and exact site readback remain pending.

Visitor-test follow-up: run 42108213097 identified overlapping resident hit areas (Orin opened instead of Tess). The visitor journey now selects Tess through the visible Find and talk directory, verifies her identity and walks through the real house exit when needed. Story found/done, town/wilds travel and the existing direct sprite-tap journeys remain asserted. Isolated run 42117676572 passed this visitor journey and Hall Pass setup acceptance. No gameplay source changes; protected recheck and publication remain pending.

## November 4 Hall Pass clean-environment release preparation

Owner: Codex, branch `work/hall-pass-release-gate`, issue #319. Package-only RC2 adds offline package checks, a 16-case operator record, exact ZIP/manifest evidence binding, source hashes, strict setup links, a portable kiosk shortcut and smoke/rollback/IT materials. All seven application/template source files remain unchanged. Candidates stay outside public/. No production, hosted template, public download or student PIN change was made. The owner has now approved pushing only the source branch and opening a draft PR in Grantauch/the-desk. The initial push had been blocked by automatic approval review. This source-review approval excludes ZIP publication, merging, template changes, production deployment and credential cutover.

Focused Hall Pass verification passes 441 runtime behaviors, structural/handoff and independent-room directory tests. Package tests cover deterministic builds, exact source bytes, tampering/missing/extra/duplicate rejection, path escape, stale field results, exact-artifact evidence and forged approval flags. Five private roster-validator tests pass. Full canonical npm run verify passed (exit 0): 0 diagnostic errors/warnings, 167 HTML files, 5464 local references and 32 releases/244 sealed assets. Protected CI remains pending. Chrome HTTP preview verifies layout and synthetic link generation. Native local-file acceptance is pending because this cloud browser rejects file-protocol navigation; no bypass was attempted.

[Release readiness](../hall-pass-release-readiness.md) maps gaps: centrally managed software updates, explicit stable identity/version references and browser duplicate-name exception review. District authorization, protected authoritative mappings, exact template verification, a second school-account installation and managed Chromebook acceptance require the actual school environment. Candidate ZIP SHA-256: `f4ee14cf915e12f667b16ccbfcec4da3de8a00510f6e63eb071a008d1946b1c8`. It is not published or approved for distribution/cutover. The inherited RC1 public source artifact remains unchanged and is not evidence of clean-environment approval.

## November 4 Hall Pass school directory and kiosk release

Owner: Codex, PR #320. Adds a separate private school directory, exact-number email mapping, explicit classroom connection and enrollment, shared credential lookup and revocation, persistent server attempt budgets, touchscreen kiosk controls and immediate shared-screen clearing. Imports create no class memberships. An existing classroom cannot connect until all active students have verified mappings. The supplied school list has no school emails, so credential cutover remains pending that mapping.

The teacher kit includes complete source, browser launcher, setup directions, recovery and checksums. Google permissions and web-app deployment remain owner steps. Existing Hall Pass 441 checks, 61 Turn In checks, independent-workbook directory tests, ZIP equality/checksum checks and kiosk browser request/return/idle/privacy journeys at 320/768/1366 pixels pass. Canonical verification and every protected browser gate passed on `0752f94724bb50cdeeec3bff4c4827d44e35130a`; PR #320 merged as `22bd8c717fb51da475f9065dad986eb7a02b7e69`. Turn In production release run 41895602732 succeeded. Hall Pass and website publishing remain in progress; signed-in synthetic smoke, second-teacher and managed Chromebook acceptance remain pending.

The first template publish stopped before any Google mutation because the optional template-script environment variable was empty. Owner-only issue releases now fall back to the existing published blank template and verify its spreadsheet binding before updating source. Explicit manual first-run inputs retain their previous behavior. The corrective protected check and template publication are separate pending stages; no private student directory is included in the template or ZIP.

## November 2 Checkaverse resident lives

Owner: Codex, branch `codex/checkaverse-resident-lives-20261102`. User-authorized expansion of core loop step 4. Twelve named homes and interiors, real work/travel/rest/social actions, shared server simulation and private persistent Kettle Creek histories. Pax’s parcels reach the clinic and Nell receives them; gardening, sweeping, market displays, inspections, observations and notes leave actual results. Dialogue reports current activity and real history. Story returns enter the next relevant work round. Around town finds the current resident across maps and homes.

Local engine/content/reachability, deterministic circuits, parcel conservation, actual social encounters/notes, private isolation, bounded holds, real two-client agreement, teacher pause, process restart and home-door journeys pass. Browser journeys find Pax at home after a real delivery, follow current locations, check carried parcels and receipt state, traverse the wilds gate by touch, and pass dialog WCAG A/AA. The final frozen-source diagnostics, full server suite and both browser suites passed. Local canonical verify completed with zero diagnostic errors/warnings, 54 built routes and 162 HTML / 5423 references. Protected checks, merge and separate live Checkaverse publication are pending; school Chromebook/classroom acceptance remains pending.

Homes append from Tiled JSON without moving existing buildings, doors, graves, forage sites or player plots. School services, pet schemas/care/growth, attendance, battle rewards and merchant inventory remain unchanged. Details: `docs/checklings/resident-lives.md`.

## November 2 Checkaverse living world

Owner: Codex, branch `codex/checkaverse-living-world-20261102`. Core loop step 4, polish to the existing phase 3 exploration. Corrects the opposite-facing third side-walk frame, paints connected dirt paths with rounded ends and meadow verges, and adds 12 residents, branching conversations, three visit-local find-and-return stories and an Around town journal. Butterflies, creek rings and fish, chimney puffs, lantern glow, foliage, gusts and footstep particles use a bounded presentation simulation. System reduced motion and the scenery switch retain usable static residents.

Content, routes, dialogue, stories, direction, clock pause and quiet scenery pass. All existing care, battle, accounts, multiplayer and Kettle Creek suites pass. Chromium at 1366x768, 390x844 and 320x740 passes real walking, resident approach, branching choices, focus/Escape, all three complete stories, journal, teacher pause, quiet scenery, all 16 path masks/flower bridges and town/wilds travel. New dialog WCAG A/AA audits pass at all three sizes. The first local canonical run exposed an existing Windows ESM import in the ticket test; that is fixed and all 70 Checkling/ticket checks and remaining canonical stages pass. Diagnostics finish with zero errors/warnings; static validation checks 162 HTML files and 5423 local references.

Protected run 41395928338 passed the full release and every browser gate on 8d45ca692691313eeb11cf35fd078e9805f41c15. PR #298 merged as 3a3d0114a9655e485ea588df30fef1875fd86449, with an identical tree. Six runtime files were copied after the empty-town/source preflight and original runtime backup. Checkaverse 0.14.0 was verified publicly on November 2 at 06:22 UTC: healthy service, exact versioned client asset hashes, and real visitor walking plus an Orin conversation with zero browser errors. Saved Kettle Creek and school-service journeys use isolated synthetic data only. Actual school Chromebook/classroom acceptance remains pending.

No map geometry, artwork, species, database schema, school service, care rule or battle-reward changes. Stories are local to the visit and do not grant items or growth. Short notes and class checks: `docs/checklings/releases/2026-11-02-living-world.md`.

## November 6 Learning Hub contrast

Owner: Codex. The expanded production axe scan flagged all six Beyond the Scoreboard and all six Hidden History units for low contrast. Interactive testing also found low-contrast labels on flipped vocabulary cards. The repair deepens the Beyond the Scoreboard green and uses the parent foreground color for small action labels, completion copy and the back of vocabulary cards. All 22 initial unit pages at 390 pixels and six completed or interactive cases at 320 and 1440 pixels pass the contrast rule. Protected review, production and assistive-technology acceptance are separate.

## October 30 heel personal report

Owner: Codex, branch `feat/heel-student-report`. The complete pre-implementation map is in `docs/storyhub/HEEL-REPORT-MAP.md`. The research route adds a persistent Report button and a final Finish and view report action. The personal report reads every current answer without altering the shared save runtime, answer keys, existing rounds or Turn In. Separate report name, hour and date remain in tab storage and are excluded from submission data.

Synthetic tests A, B and C pass at 1366 by 768 and 1920 by 1080. Every read section and presentation slide is captured, every PDF is saved, and all original answer text is preserved across presentation pages. HTML, emoji, paragraphs, three-word answers, long writing, two empty rounds, earlier edits, reload, print activation, actual fullscreen, keyboard, click, tap, very long sentences and unbroken tokens pass with zero page or console errors. Report WCAG A/AA audits pass at 320, 390 and 1366 pixels. Print pages were rendered and visually checked, including the corrected final self-check pagination. Durable A/B evidence is in `docs/qa/heel-report/`; full frames also belong to the browser acceptance CI artifact.

The canonical local gate passed with zero Astro errors, 54 built pages, 159 HTML files and 5370 checked local references. Both the report suite and the existing heel save/recovery/submission/accessibility browser suite pass in full. The new Report control also fits the project header at 320 pixels. Protected hosted checks, merge, Netlify publication and actual classroom use remain separate pending evidence.

## October30 Checkaverse returning-player updates

Owner: Codex. Isolated Chromium reproduced old JS/CSS after returning and normal reload under the observed four-hour asset cache policy. HTML now derives registered student/teacher asset addresses from current bytes; unchanged assets keep stable versions. The actual-module cached-return regression and all19 server checkpoints pass. Root canonical/protected checks, merge and separate town publication remain pending; physical classroom acceptance is separate. Original terrain, motion, art and school services are preserved.

## October 30 Checkaverse ground comfort

Owner: Codex. Muted grass, smaller warm path stones and a low outer curb soften the existing test plaza. The cached renderer preserves all original sprites, collision maps and Claude's merged movement/camera/outfit work. Local browser edge/contrast checks and server checks passed; combined canonical checks, protected merge and separate Checkaverse publication remain pending. Actual classroom acceptance remains pending.

## October 29 PIN assignment flow and Curiosity mysteries

Owner: Codex, branch `fix/pin-assignment-flow-20261029`. PIN verification is required before entry, including save-service outages. The default assignment view has a small account/save status, collapsed Work options and one large final Turn In button. Backup/import, undo, copy, print, receipts and writing support remain on demand; writing timeline disclosure stays visible. First edits save to the tab immediately and to the account after a 15-second pause or 30 seconds of continuous editing. Verified account sessions can finish after refresh without storing the PIN.

Turn In v12 stores bounded field/selection bookmarks separately from answers, with revision checks and idempotent retries. Recovery restores the saved field, selection and scroll, following native details and aria-controls tab buttons when necessary. No workbook migration, roster edit or Hall Pass release is involved. A fresh real LOC request reproduced the empty four-word mysteries search; `unidentified people` returns usable images. The function and direct-browser fallback now agree, and empty responses are never cached.

Canonical full local verification passed, with zero Astro errors/warnings, 54 built routes, 159 HTML files / 5368 references and 30 sealed releases / 231 files. Turn In service tests pass 60/60; the final complete assignment browser run passes 52/52 and an additional choice-only assignment regression passes. A fresh final build validates the small choice-only guard. The assembled Roswell reader now reloads the shared runtime after document replacement; its original lesson parts are unchanged. Protected CI, website production, guarded Turn In v12 deployment and real classroom use are separate pending evidence. Tests use invented students and isolated service code only.

The protected run 40987037721 exposed title overflow at 320 pixels when The Bargain uses a wider fallback font. The title now scales to the available width, with the same fallback forced in its regression check on every platform. Catalogue-wide acceptance now exercises all 54 assignments through PIN, compact controls at 320/390/1440, autosave, exact selection recovery on another browser, refresh and final Turn In. The 10 reading-only hubs retain their honest reading controls. Final catalogue, canonical, protected and production rechecks are in progress.

The catalogue audit also found the L018 notes drawer could overwrite recovered account notes when opened. Its student control now declares aria-controls, allowing the shared cursor restoration to open it, and the old tab copy is read only at initial boot before cloud recovery. Its copy describes account autosave and explicit Turn In. Focused fresh-device selection, refresh and Turn In checks pass for that drawer and the golf investigation-card workflow.

Final local assignment acceptance passes 54/54, including all 54 catalogue assignment journeys and all 10 reading-only pages. The previous canonical full gate passed; the final integrated-tree recheck is running. Protected hosted checks, website publication, v12 activation and production readback remain pending gates.

## October 29 Checklings candidate-art admission

A separate read-only development tool decodes staged PNG/WebP stills and GIF inventory in offline Chromium. Strict versioned five-pose, hash, transparency, dimension and byte-budget rules fail closed; inventory success never means art admission. Sixteen real-decoder/CLI regression groups and complete companion browser acceptance pass; original founder hashes and modification metadata are preserved. The canonical full command exited0 as independently observed before native process exit; its PowerShell5 logging wrapper separately rejected a benign npm stderr warning. The interrupted earlier run remains incomplete. Required protected checks and new publication remain pending. New species artwork, saves, private school service and live gameplay are unchanged. Independent visual/originality/pose and physical-device gates stay open. See `docs/checklings/art-admission.md`.

## October 29 student content publication - release candidate

Integrates PR259 (The Line That Wouldn't Move), PR260 (Claude's Thirty Miles From Paris), PR272 (Down the Rabbit Hole) and PR273 (Somme field study). Course pages now list all catalogued StoryHubs: 18 U.S. History, 32 Hidden History and 14 Beyond the Scoreboard lessons. Original author commits and curriculum baselines are retained.

Publication repairs cover the Rabbit Hole manifest, a low-contrast label, two omitted unverified exact historical totals, and shared Work guidance. The trench lesson receives responsive layout fixes, locally served public-domain IWM photographs, provenance manifests and sealed assets. Somme receives accessible optional-flight controls and tab-only notes that do not carry into another student's new tab.

At this preparation checkpoint, manifest and initial production build checks pass. Full canonical verification, responsive/accessibility checks, interaction and tab-isolation journeys, protected GitHub CI, merge and exact production readback remain in progress. This is a release-candidate record; classroom acceptance is pending. Private inventories, teacher keys, unreleased assessments and unfinished service proposals remain outside this batch.

## October 24 publication and complete local integration gate

October24 publication update: Grant explicitly authorized public source publication. Batch05 PR240 is published at c4807fc0a2ad41e7cc731757baba8412d018591b, complete recovered tree8e20ee6134a9943b2d9d6bc07868f823d67fd940 identical to original a16e7ef. Fresh local136 focused/12 synthetic browser/all18 canonical stages PASS. Independent GitHub run40143837616 PASS:100 embedded-service,60 native PostgreSQL and12 synthetic Chromium tests, zero failures/skips; both job logs read. Full protected site run40143837630 is separate and still running at this checkpoint. Combined bridge/privacy source7c2429ed5f6498a874957e91f0407ac0c57ee777 passed141 focused,16 synthetic browser and all18 canonical stages, including440 school workflow checks, Astro0 errors/0 warnings,53 routes,136 HTML,4618 references and13 releases/117 sealed assets. This update changes evidence documents only; runtime/test blobs remain identical to that complete local run. Fresh CI for the combined head remains required before integration.

[Published Batch05](https://github.com/Grantauch/the-desk/pull/240); [independent PostgreSQL/browser results](https://github.com/Grantauch/the-desk/actions/runs/40143837616); [combined privacy repair](https://github.com/Grantauch/the-desk/pull/239). No school release, hosted database, real Google account or classroom pilot is claimed.

## October 24 Batch05 recovery and combined privacy integration

Grant explicitly authorized public Batch05 publication. Cloud workspace maintenance removed the unpublished checkout; recovered all24 files from recorded edits, verified complete tree8e20ee6134a9943b2d9d6bc07868f823d67fd940 identical to original a16e7ef, and preserved it as c4807fc0a2ad41e7cc731757baba8412d018591b plus a local Git bundle. Fresh recovered baseline136/136 focused and12/12 synthetic HTTPS Chromium passed. Combined Batch05 and PR239 histories in merge8a14038b7202fecbabb6f6cc4b44fc339de62751, preserving both repair ledger sections;141/141 focused and16/16 synthetic HTTPS Chromium passed. Canonical verification and fresh independent CI remain pending at this checkpoint. No school deployment, hosted database, real account or classroom evidence.

[Operations technical review](../checklings/OPERATIONS-REVIEW-2026-10-24.md) accepts the isolation/recovery design as a basis for staging preparation. Full hosting acceptance still requires concrete owner resource/operating choices and measured hosting/restore evidence. Earlier publication-blocked statements below describe the historical checkpoint and are superseded by this explicit authorization/recovery record.

## October 24 Checklings prerelease transport-failure privacy repair

Owner: Codex, task `CK-INT-PRIVACY-001`, isolated branch `checklings/integration/foundation-review-20261024` on published Batch04 `89f4502` / PR #229. Rejected fetches, interrupted bodies and unreadable JSON previously left an already-rendered private pet visible. Reused the existing privacy clear operation on unhandled private transport failures; local and peer views clear, pending reads abort and late responses cannot repaint. This does not assert server revocation or undo a committed command. No live school source, new endpoint, schema or Batch05 source changed.

Native Node v24.15.0: baseline 103/103; original client 8/8 passed while five new regressions failed before the fix; repaired client 13/13 passed. Local synthetic HTTPS/Chromium passed ten journeys plus outer test (11/11), including three real-browser failure cases and a committed rename surviving a lost acknowledgement, receipt retry and fresh login at one revision. Canonical verification passed all 18 stages with 108 Checklings cases, 440 classroom behaviors, Astro 0 errors/0 warnings, 53 routes, 136 HTML files and 4,618 references. Final evidence-only edits preserve the tested runtime/test blobs. Exact-head GitHub CI remains separate and pending publication. [Review and reproduction](../checklings/INTEGRATION-REVIEW-2026-10-24.md). NOT MERGED / NOT DEPLOYED; hosted, school Chromebook and classroom evidence remain separate.

## October 23 Checklings Batch 05 school bridge

Owner: Codex, branch `checklings/batch-05-school-bridge`, stacked on PR #229. Added disabled-by-default school PIN/class confirmation, a teacher-only school open/pause/refresh panel, signed opaque class snapshots, required short-lived school authorization leases and immutable access audit. Additive SQL migration 004 preserves earlier migrations, creature schema v2, existing pets/history/receipts. No game calls enter classroom mutation or background paths; network follows lock release.

Final focused checks pass 136/136; independent review storage/bridge rerun passes 73/73. Canonical npm run verify passed all 18 stages with those final tests, all 440 classroom behaviors, Astro 0 errors/0 warnings (156 hints across 224 files), 53 routes, 136 HTML files, 4,618 references and 13 releases/117 sealed assets. Pausing now sends an empty disabled snapshot even with oversized/duplicate roster rows, and authorization rechecks expiry after membership and final flow/session locks. Actual school issuer functions run in the fake Apps Script workbook connected to the real HTTP/SQL broker. New native/Chromium and protected site CI have not run. Automatic approval review rejected the GitHub source publication because exact publication authorization was not established; no Batch05 remote branch or PR was created and no indirect upload was attempted. Tested runtime is local commit `d2398080b0b0c661003e3ef3908e7e76aee90098`, tree `12cc8c0e2ffd159e8f7d06840ae1d79a431cd191`. No local Chromium, actual Google rendering/Workspace account verification, hosted service, provisioned database, student import, production release or Chromebook use is claimed. Confirmed updates revoke sessions; unpushed changes can remain valid until their original lease expires, at most 120 seconds. Student launch or explicit teacher refresh renews; no automatic school hook/trigger. The initial snapshot bound is 35 active students/class. See [Batch 05](../checklings/BATCH-05-SCHOOL-BRIDGE.md) for configuration, key representation, operating limits and the staging handoff. Weight and scar additions remain later work.

Parent reconciliation: final PR #229 head `89f4502966ec1bca9bd6ce093c8f90b8d2f906a2` has passing PostgreSQL/browser run 40009461914 and protected site/browser run 40009462098; build job 120606366534 steps read independently. This supersedes its pending-site checkpoint below. Neither parent nor this source is merged or deployed.

## October 23 Checklings Batch 04 browser authentication boundary

Owner: Codex, branch `checklings/batch-04-browser-auth`, stacked on PR #228. Added an unmounted Fetch HTTP/cookie/CSRF adapter, static start/callback documents, a browser client with cross-tab/generation/expiry clearing, durable pending-login cancellation and shared keyed SQL request limits. Done cancels a newly committed exchange even before its token reaches the browser. Migration 003 preserves founders, history, receipts and previously issued sessions; SQL migrations 001/002 remain unchanged.

Focused checks pass 103/103. Native PostgreSQL now includes 41 tests with 35 physical connections; the new Chromium CI suite has six synthetic HTTPS journeys plus its outer test. Both have now passed this branch's synthetic CI run 40008927061 on runtime source `0a1cc4714bb0f245e17081811c43e6457565f0d0`: 67/67 embedded, 41/41 native PostgreSQL and 7/7 Chromium checks. Logs independently read; protected site run 40008927145 remains separate/in progress. This follow-up changes evidence documentation only. Canonical verification passed all 18 stages: 103 Checklings tests, all 440 classroom behaviors, Astro 0 errors/0 warnings, 53 routes, 136 HTML files and 4,618 references. Subsequent CI results belong to this batch's pull request. No local Chromium is available, so no local browser pass is claimed. The test issuer/intercepted school page do not verify actual school access, PIN entry or Chromebook use. Handoff: [Batch 04](../checklings/BATCH-04-BROWSER-AUTH.md).

No game endpoint is mounted or deployed, no classroom/Apps Script source changed and no student record was imported. Next: this branch's checks, then a separately reviewed real school bridge, roster/epoch propagation and isolated hosting/pilot gates. Body condition and scars remain later work. Parent PR #228 head `60d2624` now has passing [site/browser 39999302788](https://github.com/Grantauch/the-desk/actions/runs/39999302788) and [PostgreSQL 39999302907](https://github.com/Grantauch/the-desk/actions/runs/39999302907) checks, superseding pending-CI notes below. PRs #226–228 remain unmerged/undeployed.

## October 23 Checklings Batch 03 launch/session foundation

Owner: Codex, branch `checklings/batch-03-auth-sessions`, stacked on persistence PR #227. Added internal signed launch tickets, strict private school-assertion verification, durable replay guards, browser-bound one-use code exchange, hashed game sessions, two-minute idle/fifteen-minute absolute expiry and durable logout. Game authorization shares the creature command's transaction and consistent membership-first lock order. Additive migration 002 preserves the exact foundation migration and existing pet/history/receipt rows; readiness checks the full migration chain.

Focused checks pass 72/72, including original companion/foundation tests, 35 embedded SQL storage/auth tests and one schema-1 upgrade rehearsal. Native PostgreSQL 18 and full protected checks for this new source remain pending. Canonical local verification passed all 18 stages: 72 Checklings tests, 440 classroom behaviors, Astro 0 errors/0 warnings, 53 routes, 136 HTML files and 4,618 references. Subsequent CI results belong to the pull request.  No HTTP/cookie/CSRF adapter, school-side signer, roster synchronization, database provisioning, student import or deployed game login is included. The school Apps Script and site release remain unchanged. Handoff: [Batch 03](../checklings/BATCH-03-AUTH.md). Next: finish this branch's checks, then implement the separate HTTPS adapter and school launch bridge; actual Chromebook acceptance remains required. Weight and scar features remain scheduled later.

Parent persistence PR #227 final head `0b98f49` now has passing [storage integration 39982438432](https://github.com/Grantauch/the-desk/actions/runs/39982438432) and [protected site checks 39982438462](https://github.com/Grantauch/the-desk/actions/runs/39982438462). This supersedes its pending-CI notes below. Neither PR #226 nor #227 is merged or deployed.

## October 23 Checklings Batch 02 persistence continuation

Owner: Codex, branch `checklings/batch-02-persistence`, stacked on Batch 01 PR #226. Added a dedicated game SQL schema, checksum-guarded migration, PostgreSQL transaction adapter, scoped membership/creature store, and atomic legacy import/nickname commands with immutable command receipts and consequential events. The shared contract covers duplicate deliveries, stale revisions, rollback, lost acknowledgements, source conflicts, identity scope, deceased-state preservation and append-only history.

The final local embedded SQL suite passes 18/18 and the combined companion/foundation/storage suite passes 54/54. File-backed reopen and compatible PGlite archive restore pass. Embedded transactions are serialized: independent-client concurrency remains the separate PostgreSQL 18 CI job, which opens 35 physical connections. Canonical npm run verify passed all 18 stages, 440 classroom behaviors, zero Astro errors/warnings, 53 routes, 136 HTML files and 4618 references. Its storage checkpoint had 53 combined cases; the later import-key guard passed the final focused 54-case suite. The whole gate was not repeated after that follow-up; protected CI will verify final source. Native CI, hosted provisioning, real authentication and managed restore remain outstanding. No school credentials, public mutation route, student migration or production deployment are included.

Native PostgreSQL 18 CI [39981989607](https://github.com/Grantauch/the-desk/actions/runs/39981989607) subsequently passed on `99c3d6fa05016a1aa217454832bb52721ae87265`: 18/18 embedded and 18/18 native tests, including 35 physical connections and contending requests. General protected site CI for Batch 02 remains separate. Parent Batch 01 protected run 39977450198 passed all release/browser gates; PR #226 remains unmerged.

Grant's weight/body-condition, exercise, long-term complication and anatomically placed scar requirements are accepted and scheduled after their core care/combat prerequisites. No current creature schema or gameplay behavior is changed for them. Handoffs: [persistence](../checklings/BATCH-02-PERSISTENCE.md), [later body/scar scope](../checklings/BODY-CONDITION-AND-SCARS.md).

## October 23 Checklings Batch 01: reconciled baseline and tested foundation

Owner: Codex, branch `checklings/batch-01-foundation`. The current active Apps Script deployment is Version 42, independently read in Manage deployments with the existing URL, domain-only access and deploying-owner execution. Release run [39888673590](https://github.com/Grantauch/the-desk/actions/runs/39888673590) and its artifact match all five normalized source hashes at `dec34de`; current main has identical Apps Script files. Netlify production `6adb6ab62f3d769755b5d68e` is ready on `82deafce4e1e6fedcd4adab49ae2527774920aea`. These observations supersede older pending-release/Version 39/41 notes below.

The deployed protected synthetic smoke passed during this audit: companion visit verified without attendance, request STARTED, return RETURNED_COUNTABLE, evidenceUsed 1, synthetic pass voided, membership deactivated and production facts unchanged. No real student PIN was used. Actual student field use remains separate.

The new offline foundation has 16 passing migration/death-policy cases, including an actual Apps Script source round trip in a synthetic workbook. The existing 20 companion cases and all 440 classroom behaviors pass. Canonical `npm run verify` passed all 18 stages: zero Astro errors/warnings, 53 routes, 136 HTML files and 4618 local references, 13 releases/117 sealed files. PR #223 remains a draft: its exact source passed 29 local synthetic tests, and a knocked-out-seat raid stall was independently reproduced. No prototype module was merged.

The import planner, data contracts, 12-species design candidates, authentication/persistence architecture and implementation plan are under `apps/checklings-foundation/` and `docs/checklings/`. These are foundation deliverables; no new student UI, database, game service, live migration or expanded-game production release is implied. Focused offline browser regression could not start locally because Chromium was unavailable and its official download returned an invalid archive; no local browser pass is claimed. Protected review and later real-database/Chromebook pilot gates remain required. Detailed evidence and limitations: [Batch 01](../checklings/BATCH-01.md).

## October 22 Checkling-only PIN visits — release review

Owner: Codex, branch `codex/checkling-visit-without-attendance`. The reusable synthetic student already exists in a separate demo class, but normal check-in rejects an unscheduled period and outside-class hours before opening the pet. Daily Check-In now offers **visit Checkling only** on both PIN screens. It verifies the PIN with the existing school-account and throttling controls, permits only the same student's class choices, and returns the companion without issuing an attendance/pass action proof. Normal attendance windows, fresh-action PINs, points, and shared-screen clearing are preserved. Private demo credentials stay out of this repository.

Focused validation passed: 20 Checkling server scenarios, all 440 classroom-service behaviors, and 15 offline Chromium journeys. Added journeys cover weekend visits to an unscheduled period at 320/390/1440, both Google-recognized and teacher PIN screens, adoption and reload, class selection, and WCAG A/AA. The isolated live synthetic release check also verifies that the companion PIN endpoint leaves workbook facts unchanged. Canonical `npm run verify` passed all stages (53 routes, 136 HTML files, 4618 local references, 13 sealed releases/117 files). Protected merge, guarded Apps Script deployment and live readback remain separate pending gates; actual classroom use remains FIELD_PENDING.

## October 22 America's Most Hated — research workspace release review

Owner: Codex, PR 219. The expanded five-round organizer is additive; the original sealed HTML remains byte-identical to main. The audit corrected coach state and exception clearing at shared-device sign-out, preservation of PIN-restored receipts, restoration length baselines, collection of the actual source-defense prompt, required hypothesis/defense draft checks, and evidence-link contrast. The process disclosure now appears before the first research field. Passive counters are readable on demand instead of announcing typing updates to screen readers; actionable feedback retains its live status. The canonical verification launcher also works on Windows by invoking the npm CLI through Node.

Focused Chromium acceptance passed real clipboard limits and bibliography exceptions, the documented accessible/prior-work override, all five draft checkpoints, keyboard edits, chronology validation, rubric, timer, save-service outage/reload, fresh-device PIN recovery, delayed server acknowledgement, and shared-device clearing through reload. Every round passed WCAG A/AA at 320, 390 and 1366 pixels, plus keyboard/reduced-motion navigation. Automated server journeys use synthetic students in an isolated runtime of the actual Turn In code. Canonical npm run verify passed locally: 53 built routes, 136 HTML files, 4618 local references, 13 releases and 117 sealed files. The classroom redirect is forced to avoid shadowing by the sealed original. CI retains every gate with a 40-minute budget after run 39816669934 reached 30 minutes during its five-real-minute town observation. Full browser acceptance, protected CI, merge and exact production readback are separate pending release evidence. Actual classroom use remains FIELD_PENDING.

Local browser verification identified a screenshot-only timeout on the 28,127-pixel-tall desktop USH9 page after its WCAG and layout assertions passed. A standalone full-page capture succeeded close to the ten-second action timeout. Screenshots now have their own 30-second bound; interaction limits, accessibility assertions and screenshot requirements remain intact. The normal Beyond the Scoreboard unit-materials link also reaches the expanded workspace, with browser acceptance following the materials dialog through to the working organizer at each viewport. Citation-link contrast is scoped away from action links so their hover states retain readable contrast; the lab browser audit includes the hovered action at each width.

## October 21 Dry County 0.6 — review branch

Adds 72 living residents, shifts/errands, destination traffic and parking, witness memories, business hours and real interior customers, background deliveries, and distance-based simulation budgets. The scale audit reduces oversized cars, gives six body types distinct shared render/collision dimensions, broadens infill-house sizes and adds restrained adult variation. Existing saved cash and progression are retained; town clock and bounded memories are additive.

Local canonical full verification passed (53 built routes, 128 HTML files and 4,542 references), alongside 77 gameplay checks and 10 town checks. Desktop/phone/landscape gameplay browser journeys and four-size/fourteen-room art verification passed. A wide fallback font caused phone title overflow; it is corrected. Deterministic Main Street observation recorded 54 pedestrians, 10 drivers, 46 business visits, 4 deliveries and 6 parking arrivals. The independent five-real-minute Chromium observation and final-head protected check remain in progress. Netlify production remains on 104cc8066bcdaf48a13dbc429fdb874f912fe403; no promotion or merge occurred. Field use remains pending.

## October 20 Dry County businesses and home progression

Dry County 0.3 adds 17 walkable interiors, individual counter conversations, legal trading with cents and stock, three concealed speakeasies found through trust or clue jobs, and moonshine buyers. Vehicle purchases now take place at Cole Motor Company. Hardware supplies staged construction at the home lot, and bought furniture can be placed in the finished house. The County Supplier goal requires three discoveries, twelve delivered crates and a finished home; its $100 reward pays once.

The first protected run passed all 34 gameplay checks, canonical full verification, existing site browser acceptance and the new desktop/phone/landscape Dry County journeys on 72986a674fa08ff00c8a1eb4a46e9df5ac4fb298. Automated review then identified misleading remote garage buttons, repairs selecting another nearby vehicle, and income pausing during active interior exploration. All three are corrected, with 16 focused checks passing and 36 total Node regression checks now defined. Clue-job dialogue now states the discovery hint directly. Protected rechecks remain pending on the corrected head. The review branch includes Node regression checks and Chromium acceptance for desktop, phone and landscape, in addition to the canonical release and protected browser checks. Protected checks, merge, exact Netlify deployment and player field use remain separate pending evidence. Existing cash, weapons, cars and owned clubs are retained; inventory, market, discoveries and home data are additive.

## October 8 private review and Classroom handoff checkpoint

## Current checkpoint - October 16 golf polish

Reviewed student independence, historical precision and reading access. Added a four-step start, contextual definitions, source-ID examples, four verdict definitions, worked expected-strokes arithmetic, complete paper formulas and observed image descriptions. Lab directions now define useful comparisons and the exact travel-grant cap. A week with no activities is labeled no participation; sign-out and recovery restore the appropriate lab controls. Existing answer IDs and save format are preserved.

Synthetic browser coverage now checks the participation edge case, actual-travel grant cap, a valid water plan, shared-device control reset and later recovery. The canonical full gate passed, including the 600-game balance check, server suites, manifests, Astro check (zero errors/warnings), build and static validation (120 HTML / 4509 references / 81 sealed files). Independent arithmetic passed 28 cases across all four cards; all 38 saved field IDs and size limits remain stable, with maximum answer JSON under 45000 characters. The private eight-page guide was updated and visually checked. This source checkpoint still requires protected CI browser checks and exact Netlify production verification. Actual classroom use remains pending.

## Previous checkpoint - October 16 golf Special Edition

Added Golf: Who Gets to Play? for 5th hour Beyond the Scoreboard, an eighteen-chapter, roughly 11,000-word student page with fifteen source images, four recorded investigations and a 100-point test-grade assessment. The substitute plan, scoring anchors and model checks remain in a private PDF outside public source. All model numbers are labeled invented; later portraits have dates; the business case is bounded to 2022-2023.

The shared save runtime now supports an opt-in 15-second pause / 30-second maximum wait for cloud saves, a top-of-lesson PIN recovery panel, explicit Save now acknowledgement, and a confirmation before replacing a stale tab with an account draft. Normal hubs keep their one-minute cadence. Golf card, settings, run records, notes and drafts travel through the shared collector. The student instructions distinguish local and confirmed account copies and advise entering the PIN each session before editing across devices.

Turn In server checks passed 39/39; StoryHub manifests passed without warnings; nineteen golf files are sealed at about 1.5 MiB. Astro check passed with zero errors and warnings. All substantive canonical full-gate suites passed, including the 600-game balance check. Missing new-page metadata was repaired; a fresh build/static validation passed with 53 generated routes, 120 HTML files, 4509 references and 8 releases / 81 sealed files. Local Chromium is absent, so the required protected CI browser gate must run the new cross-device, stale-tab and continuous-save cases. PR 188 passed the protected build and browser gate and merged as bffee813123265b063e3bf25ed3992f85fbc51ec. Netlify deploy 6ad1b7a43fd9ab551d5aff3e was ready on that exact commit. Hosted visual review passed; 19 sealed lesson files plus the shared save runtime matched production byte hashes. Actual classroom use remains pending.


The teacher ruled out student browser extensions. This follow-up corrects the stale sign-in message, adds a private Review worksheet to the existing Turn In workbook, and gives students a Classroom link after a confirmed finish. Students still choose Turn In or Mark as done in Classroom themselves. Exact class/lesson assignment URLs can be configured in private Classroom Links; blank, unsafe or ambiguous mappings use Classroom home. No assignment identifiers are guessed, and no school workbook IDs, roster data or private links are committed.

The native Review is installed, with class, lesson and status filters, readable current answers, last save time and the preserved last finish time. Hidden Review Roster derives active class memberships without changing Hall Pass Roster. Native Sheets tests using invented students passed class/lesson isolation, Finished / In progress / No saved work received, later edits after finishing, and the status filter. Server tests passed 39/39 and student browser checks passed 19/19 across all 33 answer hubs, including final handoff visibility, unsafe link fallback and class changes.

Canonical full release verification passed via the exact verify:full command after the Windows wrapper reported spawnSync npm.cmd EINVAL: 53 built pages, 115 HTML files, 4456 local references and 7 releases / 62 sealed assets. The finished student receipt was visually inspected with an invented student and local backend. Protected website publication remains pending. The client supports existing live v7.1 immediately; v8 source adds optional exact links and a daily owner roster refresh. Google browser account verification currently blocks updating the existing Apps Script deployment. Private review is live with the initial roster snapshot; scheduled refresh and exact-link delivery are not yet activated. One real class cycle remains FIELD_PENDING. This checkpoint supersedes the older extension-dependent integration proposal below.

## October 8 progress and finished work checkpoint

Changed answers save quietly about once a minute after PIN identification. Account saves update a private Progress row per student, hub and enrolled class. The Progress view includes readable answers, latest save time, In progress / Finished status and last finished time. Only the Turn In button records a finished snapshot in Turn Ins. Later edits return the current view to In progress while preserving the finished snapshot. No repeating background scan is needed; setup removes the former automatic finishing trigger and migrates existing work additively. Historical Auto rows remain preserved as automatic captures.

Server checks passed 36/36 and browser checks passed 16/16, including minute timing, subsequent edits, refresh/shared Chromebook behavior, lost WiFi and 35 simultaneous submissions on a flaky network. The live v6 editor source matched main before editing. Canonical npm run verify passed (53 built pages, 115 HTML files, 4,456 local references and 7 StoryHub releases / 62 sealed assets); Apps Script v7.1 is live on the unchanged endpoint and setup completed. The first live contention test landed 35/35 Turn Ins but only 32/35 autosaves within three attempts, so site publication was held. After reducing work inside the write lock and matching retry backoff to the browser, the live simultaneous retest passed 35/35 Turn Ins and 35/35 autosaves. Successful-attempt medians / maxima were 16.384 / 29.462 seconds for Turn In and 7.773 / 17.048 seconds for autosave; these exclude prior retry attempts. The final v7.1 isolated sequential progress/finish/edit proof passed for 35 invented students (slowest complete cycle 6.271 seconds); automatic finishing triggers are zero. Test mode is disabled after testing. PR #183 merged as a878796f454c730fac94a78c68baeee645c77a23 and production desk-save.js matched the released bytes on live readback. A real class cycle remains FIELD_PENDING.

## October 8 automatic Turn In checkpoint

Identified nonblank drafts can submit after 30 minutes without changes, checked by one 15-minute trigger. Automatic rows are labeled Auto and manual rows Pressed. Current roster/class validation, recent-draft filtering and durable comparison with the newest submission prevent wrong-class and repeated submissions. Blank, inactive, unassigned, legacy and over-48-hour drafts are skipped. Up to 35 drafts are handled per run, with backlog retained for later runs. Autosave acknowledges only after the sheet write and flush succeed.

The Turn In server suite passed 30/30, including 35 synthetic student drafts, cache eviction and recovery after an interrupted flush without duplicates. A browser regression covers PIN login, autosave metadata and automatic submission after tab closure. Local Chromium installation is blocked by unavailable download bytes. Canonical npm run verify passed: 53 built pages, 115 validated HTML files, 4,456 local references and 7 verified StoryHub releases / 62 sealed files. Apps Script editor access returned 502 connection refused on both attempts, so no project, trigger, workbook or deployment was changed. This remains review source, not a live release; the existing deployment must be updated and setup run before activation. Live synthetic and real-class evidence remain pending.

The teacher clarified that manually created Google Classroom assignments must also be marked turned in. This draft does not implement that integration. Google’s official turnIn API requires the student owner and the developer project that created the coursework or an add-on attachment. GoClassroom currently uses only the teacher’s browser session. A student-side extension and district-approved Chromebook installation are the remaining integration route; no student authorization or Classroom write was attempted.

# GrantDesk repair status

## Current checkpoint — October 19 Jeopardy Showtime visuals

Progressive Era Jeopardy v2.1.0 adds an original interpretive city illustration, locally bundled licensed display font, brass-framed board, category symbols, team podiums and dedicated Daily Double styling. Short clue entrances, answer reveals and score celebrations follow the teacher effects control and system reduced-motion setting. The visual artwork is identified as an illustration rather than historical evidence.

83 focused browser checks pass, including a complete sixty-clue match, scoring, saved-game transfer, accessibility, 720px projector layout, effects controls, reduced motion and decorative-asset failure. All seventy regular clues and the final question bank exactly match the approved baseline; saved-game compatibility is preserved. A self-contained offline edition embeds artwork and font and passed disconnected scoring and refresh/resume. The predecessor remains privately archived. Canonical full verification passed via the expanded Windows verify:full command: 53 generated pages, 122 HTML files, 4521 local references and 81 sealed assets. Protected review, exact Netlify production commit and real classroom use remain separate checks.

## Current checkpoint — October 19 Jeopardy unanswered wagers

The final scoring review caught two ways an unanswered, locked Daily Double could end without losing the wager. Both No correct response and closing the unanswered clue now apply the same single miss ruling as Incorrect. The close control explicitly says End clue as missed. Ordinary untouched clues still return to the board without scoring, and Undo restores the wager and score. The original clue bank and saved-game format remain compatible.

74 focused browser checks pass, including the two unanswered-wager routes, single resolution and undo, alongside the complete 60-clue game, accessibility, transfer and projector tests. Build and static validation pass. The initial release merged through PR #191 after protected CI and a hosted-preview playthrough; this scoring correction receives its own protected review before final production acceptance.

## Current checkpoint — October 19 Progressive Era Jeopardy v2

Added a separate Progressive Era classroom game with original clue writing. A full match plays 60 different clues in two rounds, followed by one of three final prompts. An optional 10-clue empire category replaces Big Ideas. Every clue includes an answer, a short explanation and a hint. The existing reusable Jeopardy template and earlier course games remain preserved.

Teacher controls include one to six teams, short/full matches, friendly/classic scoring, optional steals, half-value hints, hot streaks, sound and celebration. Daily Doubles and finals lock wagers; each final response is graded once. Undo restores scores and clue state. Automatic browser saves and downloaded saves support recovery and moving between computers. No student service, online buzzer or account is involved.

70 focused browser checks passed, including a complete 60-clue game and exact final totals, wager limits, hint deductions, steal lockout, streaks, undo, refresh recovery and saved-file transfer. Accessibility checks passed on setup, board, clue answer, results and phone board. Viewports from 320 to 1280 pixels and a compact 720-pixel projector layout passed. The standalone HTML opened offline and scored a clue. All full verification stages passed using the expanded Windows command and resuming after restoring five pre-existing files to their exact tracked bytes. Astro reported zero errors; the build produced 53 pages; static validation checked 122 HTML files and 4,519 local references, with 81 sealed assets verified. Protected publication remains a separate gate; classroom play remains FIELD_PENDING.

## Current checkpoint — October 5 hub saving and Turn In

Students were losing hub work and forgetting to copy answers out. Nine of the 33 hubs with answer boxes saved nothing, the rest saved only to one Chromebook, and on shared carts the next student could open the last student's answers. `public/hubs/desk-save.js` now runs on all 33: answers save per tab, a fresh tab is blank, the hall pass PIN saves work to the student's account so it follows them to any Chromebook, a Turn In panel sends answers to a private sheet and confirms only after the sheet has them, and the browser asks before leaving work that was never turned in or copied. The new `apps-script/turn-in/` web app is separate from Hall Pass and reads its roster only. `turn-in:test` (20) and `turn-in:browser` (14, including 35 simultaneous turn ins on a flaky network) pass, and canonical verification passed. Deployed Oct 5. The first live load test caught a real failure: without the script lock, 35 simultaneous turn ins kept only 5 rows while every student was told it worked. Version 3 writes under the lock with the sheet opened beforehand, and the live retest landed 35 of 35 unique rows, slowest 20.6 seconds when all 35 press at once. The hubs now point at the live web app.

## Final combined checkpoint — October 5 morning

PR #177 now includes both the competitive balance lab and the planned phase #178 game-feel work, with main's October 5 lesson release preserved. Full integrated canonical verification passed: 600 balance games, all gameplay/pose/feel/art/audio/resource/publishing checks, 0 errors/0 warnings, 53 built routes, 115 HTML files/4,423 local references, and seven releases/62 sealed StoryHub files. Release archetypes span 31.3–70.3% with every original threshold retained. Required protected CI and hosted verification are pending for this combined head; production remains blocked by exhausted Netlify deploy credits.

## Current checkpoint — October 4 Blacktop game feel

PR #177 includes the planned phase #178 game feel: existing slides, plants, catches, rebound reaches, landing compression, contact recoil and shot follow-through; brief bounded impact pauses/camera punches, collision-based sound, clutch crowd, green-release and possession/clock feedback. Before integration of the October 5 lesson release, full canonical verification passed, including dedicated feel regressions, 600 seeded balance games, existing gameplay/pose/art/audio checks, 53 built routes and 103 HTML files/4,347 references. Release archetypes span 31.3–70.3%; the separate 240-game deep archetype sample spans 31.3–70.8%, within every original balance limit. Chrome quick-game start, keyboard shooting, pause and quit were exercised in full/reduced effects without captured errors. The pre-release timing and original dust RNG trigger are preserved. GitHub PR #178 was used by the separate lesson release, which is preserved. The final combined check, merge and exact production verification remain separate evidence; Netlify production deploys are paused for exhausted credits.

## Current checkpoint — October 4 Blacktop competitive balance lab

The expanded balance gate and full browser acceptance receive a thirty-minute CI job budget. The earlier fifteen-minute limit cancelled the final browser-game pass after canonical verification and 48 extended browser cases passed. The complete protected build passed for e0e1a45ce50f922c4c69d7c1157021aa1f9493ac; a new complete check is required for the final combined game-feel and October 5 lesson integration. All required checks and assertions remain present.

PR #177 passed full canonical verification and the complete 600/824-game release/deep samples. Independent mirrored seeds cover every Quick Crew/archetype matchup, all eight courts/four rules, three difficulties, shot-quality attempts/makes, scoring mix and defensive/rebound frequencies. Final Trickster/Big redistribution retains equal 36-point base budgets and all original balance thresholds. Release Quick Crews span 21.9–75.0% wins; archetypes 31.3–71.9%. Deep archetypes span 31.3–70.8%. Crown Rules caps a deep Double Crown possession at +6/-2, with matching help text. The website build has 0 errors/0 warnings, 53 routes, 103 HTML files/4,347 references and all seven sealed releases verified. Required GitHub checks, merge and exact live verification remain separate evidence. Production publication is blocked by exhausted Netlify deploy credits; the existing site remains online.

## Current checkpoint — October 4 Robber Barons eight-player completion

PR #166 merged at 1342a6aa3287e52efa4d5476d9e5282b7dc33fb5 after the protected build passed. All 24 card/face/piece assets on its hosted preview match the finished source bytes. A hosted eight-player shared-screen game decoded all eight pieces, completed a purchase and advanced the turn without captured JavaScript errors. Published Firebase rules match the eight-seat source; live synthetic tests accepted all eight claims and writes and rejected the ninth seat, outsider writes, stale move versions and global game listing. Actual independent Chrome/in-app browsers hosted, joined, selected Gould/Frick, rolled and purchased businesses with synchronized cash/turns. No existing game or student record was changed. Netlify production deploy 6ac3035e9f966b0008697448 was explicitly skipped because account deploy credits are exhausted. Existing production remains online; classroom/network validation remains FIELD_PENDING.

## Current checkpoint — October 4 Blacktop Kings choice artwork v4

Ten original generated illustrations replace four repeated mode scenes and five player-style scenes, with a separate empty locker room behind the customizable animated player. The fictional casts vary in skin tone, face, hair, build, clothing and setting, including white, Black, Latino, East Asian and South Asian players. Actions explain preparation, pickup play, head-to-head rivals, a saved lineup challenge, attacking the rim, deep shooting, passing, handles and rebounding. Existing layout, card dimensions and labels are preserved. Skill cards contain the full action; mode art retains faces at the top of shallow phone cards. Earlier asset files remain preserved in their versioned directories.

The active catalog has 35 images totaling 5,557,080 bytes, within the existing 6 MB budget. All images decoded; desktop and 390-pixel menu/creator views were inspected. Player-style selection and artwork-ready input/focus preservation passed. Blocking v4 pictures retained original menu art, all five style controls, four identity fields and the preview. Actual match start/pause/resume/quit passed without creating a persistent career save. The saved edition decoded its own relative assets and reached active gameplay.

Existing Blacktop geometry/detail/soundtrack/loader checks, JavaScript syntax and whitespace checks, and the canonical full verification gate passed: 53 built routes, 103 HTML files, 4,346 local references and 62 sealed release files. A fresh Windows checkout's newline conversion was repaired to exact tracked bytes before the sealed-file gate; those baseline files have no source diff. Full-resolution originals, prompts, optimized assets, gallery and playable review copy are preserved in the additive local v4 package. Protected publication and exact public verification are separate gates pending at this source checkpoint; visual preference and ordinary play feedback remain user judgments.

## Current checkpoint — October 3 Blacktop Kings court details v3

Eleven additional generated images add worn steel and translucent glass backboards, six fictional neighborhood spectators, a sideline bench with bags/cooler/towels, jersey mesh and stitched hoop padding. V3 adds 548,432 optimized bytes; all 34 assets total 5,275,586 bytes. Materials follow existing projected geometry and player animation. Board shake/shatter, hoop target/rim/net, customizable team colors and jersey numbers retain their existing behavior. Night spectators receive a cached darker treatment; pending or failed images retain original drawings.

All 34 images decoded and all eight final court renders were visually inspected. Actual Lincoln Lot match start/pause/resume/quit and 390-pixel menu review passed. Blocking every v3 image retained a working match; no persistent career save was created. Focused board/padding/spectator regressions, existing geometry/audio/loader checks and the full canonical verification gate passed. Protected publication and exact production evidence remain pending at this source checkpoint. Original PNGs, prompts and earlier editions are preserved; ordinary player feedback remains pending.

## Current checkpoint — October 3 Blacktop Kings artwork expansion

Added ten original generated assets using the approved v1 court paintings as the style reference: four menu panels, five player-style illustrations and a transparent pebbled basketball. V2 adds 1,792,930 optimized bytes; both batches total 4,727,154 bytes across 23 images. The Career tile and animated creator/locker preview retain the customizable player in front of the new locker-room setting. Other mode tiles and player-style cards gain decorative illustrations. Crown shots retain their special ball color.

Local browser checks decoded all 23 images, inspected desktop and 390-pixel menu/creator layouts, verified player-style selection, and preserved typed value, field identity and focus during an image-ready repaint. Blocking all v2 images retained original menu art, all five style choices and four identity fields without creating a career save. Actual Boardwalk quick-game start, pause, resume and quit passed. Geometry, audio and image-loader regressions and the full canonical verification gate passed. PR #171 merged through the protected release path. Netlify production deploy `6ac0c0235747d300077b39de` reported exact commit `544150c4d822ae8c186d41f351b1992993acdc33` ready on October 3. All 23 public images and five integration files matched source SHA-256, and public match start/pause/resume/quit passed. Ordinary player feedback remains pending.

## Current checkpoint — October 3 Blacktop Kings generated artwork

Added 13 original generated image assets on top of PR #169's cel-shaded broadcast presentation: eight location-specific backdrops with murals and props, three court surface textures, a transparent impact burst and a crown trophy. Public WebP derivatives total 2,934,224 bytes. Court geometry, scoring, animated players, customization, saves and soundtrack logic retain the existing behavior. Images load lazily with deduplicated requests; completed images repaint static scenery and previews, while pending or failed images use the original canvas art. The new impact sprite is omitted in reduced effects and attract mode.

All eight court scenes and floor textures were rendered and visually inspected. Local browser checks passed actual quick-game start, pause, resume and quit, 390-pixel menu layout, trophy decoding and reduced-effect behavior. Blocking all generated image requests retained original artwork, working menu buttons and no persistent career changes. Image-loader regressions, existing court/audio checks and the full canonical verification gate passed. PR #169 and #170 merged through the protected release path. Netlify production deploy `6ac0b8d01e41fe0008306c39` reported exact commit `4cb16ea31dd1c8802c125d58645c2636caddd6dc` ready on October 3. Ordinary player feedback remains pending; the source and v1 review package are preserved.

## Current checkpoint — October 3 Blacktop Kings soundtrack

Replaced the synthesized music sequencer with the provided recordings, in order: The Asphalt Throne, then Canvas on the Concrete, repeating. One media player continues across menus, matches and Crown-shot events. The existing music volume and master sound controls pause and resume playback without restarting the song; basketball effects and crowd remain separate. The game attempts playback on opening, then retries after the first player gesture when browser autoplay rules block it. The source recordings are preserved, and the public copies retain their original bytes.

Soundtrack regression checks passed order, repetition, navigation continuity, mute/resume, volume, autoplay rejection/retry and bounded load-error recovery. Browser review decoded both MP3s and exercised real ended-event transitions by seeking near the end of each recording; it checked the volume slider and sound toggle. Publication and live-site playback are separate release steps, pending at this source checkpoint.

## Current checkpoint — October 3 Blacktop Kings visual review

Focused visual revision based on `claude/sleepy-gauss-ycw39g` at `8b4c4a5e9d702ad072c274556e10abf2bc460dc4`. Sneakers now have a fitted heel, flatter forefoot, separate tongue, side panels, laces and outsole. Player builds have stronger silhouettes and a relaxed neutral stance; the face, hairline, facial hair, glasses and jersey coverage were reconciled. Jersey numbers remain readable when facing either direction. The player preview and title use quieter lighting and typography.

The positive basket's perimeter arc previously connected to the opposite corner endpoints, producing diagonal lines. Painting now shares one correctly ordered arc, with two-inch line widths, dashed inner free-throw semicircles and restricted-area arcs. The existing streetball radius and scoring boundaries are retained. `blacktop:test` checks corner alignment, mirrored geometry, arc continuity and inside/outside scoring, and is part of the full verification chain.

Focused browser review inspected player builds, footwear close-ups, representative action poses, the court, the creator at 390 pixels and a quick game at 1440 pixels. A local art harness rendered 1,056 height/build/facing/shoe/pose combinations without an exception. Quick-game start, pause and quit were exercised. A separately packaged single-file review edition started a match. Render cases are a technical check, not proof of every combination's visual quality or observed enjoyment. Production publication and field play remain separate, unperformed steps; the Claude baseline is preserved.

## Current checkpoint — September 30 Theodore Roosevelt StoryHub

Added the approved cinematic Roosevelt exhibit at `/hubs/ush9-theodore-roosevelt.html` and its Story Hubs catalog card. The finished thirty-second opening, archival images, licensed music attribution, primary-source notes and conservation epilogue are included. Canonical verification passed with 53 built routes, 101 HTML files and 4316 local references. Focused browser acceptance passed seven cases at 320/390/1440 pixels and reduced motion, including WCAG A/AA; the 30.06-second film decoded and played, and the sources and chapter controls passed. Broader browser UI passed 54 cases and extended UI passed 48. The existing game browser suite, protected GitHub build, merge and exact Netlify production evidence remain separate gates. Classroom use remains unobserved.

## Current checkpoint — September 28 THE LEAGUE game

Added a new, standalone Beyond the Scoreboard sports-ownership game at `/hubs/the-league.html`, with links from Games and the course resource list. Solo play supplies five computer rivals; classroom play uses 2–6 teams on one shared screen. Eight eras include scarce auctions, expiring talent, one investment per team, dice-based seasons, labor/relocation choices, automatic money and standings, browser saves, portable save files, undo, optional sound, a discussion timer, and early finish after a season. Historical sources are linked in the game; fictional mechanics are labeled.

Engine acceptance passed 567 assertions/groups, including 550 complete stress games across all supported team counts and extreme spending policies. A separate 3,000-game simulation and 900 solo-policy runs exercise scripted strategies, not observed student enjoyment. Browser acceptance passed 41 checks covering complete solo runs at 1440/390/320 pixels, 2/6-team classroom modes and projector layouts, early finish, reload/undo/import/export, denied storage, and automated WCAG A/AA. The standalone HTML backup completed a round and an early finish with the network disabled. The Windows `npm run verify` wrapper fails before running its child command with `spawnSync npm.cmd EINVAL`; its exact `verify:full` gate passed when run directly, including 53 built routes and static/sealed-asset validation. The newer Robber Barons release was merged into this branch to preserve concurrent work. Production remains pending the protected PR, required GitHub check, merge, exact Netlify commit, and live game readback. Classroom timing and enjoyment remain unobserved.

## Current checkpoint — September 9 Daily Check-In contention repair

Apps Script Version 23 now contains the targeted replacement for the shared-lock Daily Check-In write path. Each arrival is stored first as a private, student/date-specific, idempotent inbox event; student and teacher state include pending events immediately; an idle request, teacher poll, one-minute owner trigger, or daily cleanup writes the inbox to `Daily Check-ins` in one batch. Pass capacity and queue mutations keep their existing shared lock.

The release preserved schema `2026-09-05-session-a`, the five-file Apps Script project, stable `/exec`, existing deployment ID, school-domain access, existing workbook, late-sign-in review, teacher absences, streaks, and Hall Pass rules. The old 202-count card did not carry forward because the new contention counter covers Hall Pass operations only; Daily Check-In no longer retries that lock.

Release evidence: local 73 handoff mappings, structural suite, and 311 behavioral checks across 20 areas passed. New cases prove that a refused workbook lock still returns a recorded student state, an interrupted response can safely replay its consumed proof, a thirty-student burst remains visible to the teacher before Sheet flush, replayed inbox data cannot duplicate a row, and only the teacher or owned trigger can invoke the public flusher. The dependency-complete GitHub gate and browser checks passed, [PR #71](https://github.com/Grantauch/the-desk/pull/71) merged as `47ce8b0ae085528ba7c6cef36a1d2c4c7ccfaa42`, and [the in-place deployment workflow](https://github.com/Grantauch/the-desk/actions/runs/34375381483) released Version 23. The protected synthetic smoke returned `ok: true` with production facts unchanged; student, kiosk, check-in, and teacher modes initialized without errors. Real-class field evidence remains pending.

## Current checkpoint — September 7 acceptance corrections

This checkpoint supersedes older unprotected-main, direct-main editor, and Netlify sign-in blockers below. Earlier sections and evidence are retained as history.

- Main protection is verified through GitHub: required `build` check from GitHub Actions, strict up-to-date checks, required PR, admin enforcement, no force pushes or branch deletion (problem 11).
- The recovered Sol release is production-ready at exact commit `f2d4daff1cc7d7c5bd731d4989a4fe75688f58dd`, Netlify deploy `6a9f151117ec3f000812b557`, published September 7 at 19:49:17 UTC. Authenticated Netlify read closes the old fingerprint blocker (10/39). This is the baseline, not evidence that the new corrections are live.
- Local publishers now upload the exact verified commit to a review branch and preserve the checkout, including later edits and commits made during upload. Same-commit retries reuse the branch. The web editor already follows the review flow; no new production editor write was made (12/58).
- Current calendar titles derive from each course's `currentUnit`; valid later teaching months are supported. Changing the unit requires one title edit, and missing or duplicate course units fail verification.
- Browser acceptance covers nine routes at 320, 390 and 1440 pixels, full-page WCAG A/AA including contrast, keyboard search/focus/Enter, course/calendar agreement, timer pause/reset/fullscreen, and first-screen daily actions with normal and reduced motion. **42 browser cases passed**, plus **5 separate source checks**. External services are stubbed offline; this is not live student-service validation. CI keeps screenshots and scan reports, plus traces on failure.
- Canonical local verification passed: 298 Hall Pass behavior checks, 11 tools checks, 3 classroom-state checks, 48 resource/gate fixtures, 21 publishing integration checks; Astro 0 errors/0 warnings/2 existing hints; 52 routes, 68 HTML files and 3851 local references. Sealed StoryHub assets passed. Local phone and desktop screenshots inspected.

Correction PR, GitHub checks, and the exact production fingerprint will be recorded in the release task after publication. Hall Pass runtime and private data are unchanged; real-class validation remains `FIELD_PENDING`.

## Historical checkpoints

Updated 2026-09-06. Authority: revised launch capsule. Baseline: `4513ae7543ef42aa6c2152b34a443e5ff0e28cd7`. The [machine-readable ledger](repair-status.json) records all 73 IDs, dependencies, and current evidence.

Batch 0.5 is complete. Problems 14 and 19 are VERIFIED at implementation commit `e5297d2fe4a116ef78559faf1dfffbaade6abe57`, pushed to `main` with matching remote SHA. [GitHub Actions canonical verify passed](https://github.com/Grantauch/the-desk/actions/runs/33983159223). Problem 40 is also VERIFIED by that successful push. The nineteen previously completed items remain PUSHED pending exact Netlify deployment correlation; they have not been reopened or reimplemented. Baseline GitHub Actions passed. Live first-day and tax pages match the baseline after line-ending normalization.

PASS: 64 handoff checks; structural Hall Pass suite; 89 runtime checks; 11 tools fixtures; 46 resource/release fixtures; Astro 0 errors, 0 warnings, 8 hints; build 51 routes; 66 HTML files and 2709 local references. Final verification preserved all 172 tracked and new source/document paths byte-for-byte, including the dependency preflight. All four dependency-availability scenarios passed.

No older checkout work was recovered or merged. Former VERIFY_LOCAL entries without subsequent repair evidence remain OPEN. Preserve the Version 8 recovery branch. The foundation release did not migrate or deploy Apps Script. The Hall Pass repair is deployed and synthetically verified as Version 18. No real student PIN is used.

| ID | Status | Evidence / next action |
| --- | --- | --- |
| 1 | VERIFIED | Version 18; 298 runtime checks and full gate pass; native migration and deployed protected synthetic smoke pass. FIELD_PENDING. |
| 2 | VERIFIED | Version 18; 298 runtime checks and full gate pass; native migration and deployed protected synthetic smoke pass. FIELD_PENDING. |
| 3 | VERIFIED | Version 18; 298 runtime checks and full gate pass; native migration and deployed protected synthetic smoke pass. FIELD_PENDING. |
| 4 | VERIFIED | Version 18; 298 runtime checks and full gate pass; native migration and deployed protected synthetic smoke pass. FIELD_PENDING. |
| 5 | VERIFIED | Version 18; 298 runtime checks and full gate pass; native migration and deployed protected synthetic smoke pass. FIELD_PENDING. |
| 6 | VERIFIED | Version 18; 298 runtime checks and full gate pass; native migration and deployed protected synthetic smoke pass. FIELD_PENDING. |
| 7 | VERIFIED | Version 18; 298 runtime checks and full gate pass; native migration and deployed protected synthetic smoke pass. FIELD_PENDING. |
| 8 | VERIFIED | Version 18; 298 runtime checks and full gate pass; native migration and deployed protected synthetic smoke pass. FIELD_PENDING. |
| 9 | OPEN | Shared verification is implemented; production execution remains unverified. Branch protection (11) is separate. |
| 10 | PUSHED | Netlify is configured to call the canonical npm run verify command, matching GitHub Actions and local publishing. Exact Netlify production execution remains unverified until dashboard access is available. |
| 11 | OPEN | Live GitHub API reports admin and push permission. main branch-protection endpoint reports Branch not protected (404). Earlier external authority blocker cleared; no settings changed in this batch. |
| 12 | OPEN | Narrow authenticated editor writes remain intentional. Netlify verification backstop is pushed; production execution remains unverified. |
| 13 | PUSHED | Editor save/rebuild/confirm copy. Launch capsule reports implementation and tests at 002b302; included in baseline 4513ae7. Do not reimplement. |
| 14 | VERIFIED | Canonical six-stage verify implemented; GitHub Actions calls it once; check dependency preflight added. START-HERE and CLAUDE document the command. Final canonical verify passed with 46 resource/release fixture groups and unchanged source/data checksums. Pushed to main and remote SHA confirmed. GitHub Actions canonical verify passed: https://github.com/Grantauch/the-desk/actions/runs/33983159223 |
| 15 | VERIFIED | Policy settled in specification: live-data:check remains a separate health check, excluded from deterministic verification. |
| 16 | VERIFIED | Resource sync uses the shared eligibility helper, preserves linked and null/empty/absent-href coming-soon resources and assignments, validates both outputs before writes, exports only public fields, and preserves private source files. |
| 17 | VERIFIED | Local editor listing and assignment validation use shared eligibility. Coming-soon status is visible; an actual HTTP save/publish fixture preserves placeholders and private-only assignment history while rejecting concurrent mutations. |
| 18 | VERIFIED | Ordinary local/editor publishing never runs resources:sync. The full gate and synthetic editor publication pass without private inventories; public catalog and private source bytes are preserved. |
| 19 | VERIFIED | Read-only catalog/assignment validator and shared eligibility helper implemented, without private inventories. Archived unapproved resource removed only from public JSON; baseline history and Drive source preserved. 136 resources, 128 links, 8 placeholders. Final canonical verify passed with 46 resource/release fixture groups and unchanged source/data checksums. Pushed to main and remote SHA confirmed. GitHub Actions canonical verify passed: https://github.com/Grantauch/the-desk/actions/runs/33983159223 |
| 20 | PUSHED | First-day instructional dates and no-school rows. Launch capsule reports implementation and tests at 002b302; site:validate negative-tested; included in baseline 4513ae7. Do not reimplement. |
| 21 | PUSHED | US History 9 scope reaches the present. Launch capsule reports implementation and tests at 002b302; site:validate; included in baseline 4513ae7. Do not reimplement. |
| 22 | PUSHED | BTS September milestone: inventing american sport. Launch capsule reports implementation and tests at 002b302; included in baseline 4513ae7. Do not reimplement. |
| 23 | OPEN | Grant must decide the claim-specific mapping from Supported and complicated labels to the fixed verdict vocabulary before implementation. |
| 24 | OPEN | Open per revised capsule. |
| 25 | PUSHED | Syllabus-aligned periods and BTS unit names. Launch capsule reports implementation and tests at 002b302; included in baseline 4513ae7. Do not reimplement. |
| 26 | PUSHED | Civil Rights & the Soundtrack of a Movement. Launch capsule reports implementation and tests at 002b302; included in baseline 4513ae7. Do not reimplement. |
| 27 | OPEN | Open per revised capsule. |
| 28 | OPEN | Open per revised capsule. |
| 29 | OPEN | Open per revised capsule. |
| 30 | OPEN | Open per revised capsule. |
| 31 | VERIFIED | Version 18; 298 runtime checks and full gate pass; native migration and deployed protected synthetic smoke pass. FIELD_PENDING. |
| 32 | VERIFIED | Version 18; 298 runtime checks and full gate pass; native migration and deployed protected synthetic smoke pass. FIELD_PENDING. |
| 33 | VERIFIED | Version 18; 298 runtime checks and full gate pass; native migration and deployed protected synthetic smoke pass. FIELD_PENDING. |
| 34 | VERIFIED | Version 18; 298 runtime checks and full gate pass; native migration and deployed protected synthetic smoke pass. FIELD_PENDING. |
| 35 | PUSHED | Version 17 source snapshot and fingerprint. Launch capsule reports implementation and tests at 4513ae7; included in baseline 4513ae7. Do not reimplement. |
| 36 | PUSHED | Versions 14-16 unsafe rollback warnings. Launch capsule reports implementation and tests at 4513ae7; included in baseline 4513ae7. Do not reimplement. |
| 37 | VERIFIED | OPERATIONS.md reflects Version 18, current policy, safe recovery and pending classroom observation. |
| 38 | OPEN | Open per revised capsule. |
| 39 | BLOCKED_EXTERNAL | No exact Netlify deployment fingerprint exposed by current GitHub status/deployment APIs. Existing browser tab listed at Netlify login; UI inspection timed out. Stop fingerprint pursuit and continue independent Batch 1 work. |
| 40 | VERIFIED | Windows Git push to main succeeded at e5297d2fe4a116ef78559faf1dfffbaade6abe57 and git ls-remote confirmed the same SHA. Current GitHub API reports admin and push permission. Write authority tested once; do not re-diagnose historical setup. |
| 41 | OPEN | Not assigned in the revised remaining register; no closure claimed. Read this specification ID only when selected. |
| 42 | PUSHED | Group sizes use Math.ceil. Launch capsule reports implementation and tests at 002b302; tools:test fixtures; included in baseline 4513ae7. Do not reimplement. |
| 43 | PUSHED | Cold call identifies roster slots. Launch capsule reports implementation and tests at 002b302; tools:test fixtures; included in baseline 4513ae7. Do not reimplement. |
| 44 | PUSHED | Timer uses wall clock. Launch capsule reports implementation and tests at 002b302; tools:test fixtures; included in baseline 4513ae7. Do not reimplement. |
| 45 | OPEN | Open per revised capsule. |
| 46 | OPEN | Open per revised capsule. |
| 47 | PUSHED | GD1 packed-text and private-note copy. Launch capsule reports implementation and tests at 002b302; included in baseline 4513ae7. Do not reimplement. |
| 48 | PUSHED | 2026 head-of-household tax bound. Launch capsule reports implementation and tests at 002b302; site:validate; included in baseline 4513ae7. Do not reimplement. |
| 49 | OPEN | Open per revised capsule. |
| 50 | OPEN | Open per revised capsule. |
| 51 | OPEN | Open per revised capsule. |
| 52 | PUSHED | README courses and commands. Launch capsule reports implementation and tests at 4513ae7; included in baseline 4513ae7. Do not reimplement. |
| 53 | PUSHED | CLAUDE stack and maintenance rules. Launch capsule reports implementation and tests at 4513ae7; included in baseline 4513ae7. Do not reimplement. |
| 54 | PUSHED | EDITING conventions corrected. Launch capsule reports implementation and tests at 4513ae7; included in baseline 4513ae7. Do not reimplement. |
| 55 | PUSHED | START-HERE publishing routes. Launch capsule reports implementation and tests at 4513ae7; included in baseline 4513ae7. Do not reimplement. |
| 56 | PUSHED | Curriculum eligibility and documented href-only gap. Launch capsule reports implementation and tests at 4513ae7; included in baseline 4513ae7. Do not reimplement. |
| 57 | PUSHED | Stale root jeopardy copies removed; canonical hubs retained. Launch capsule reports implementation and tests at 4513ae7; included in baseline 4513ae7. Do not reimplement. |
| 58 | VERIFIED | Both legacy batch scripts delegate to publish.bat and the shared publisher. No automatic all-files staging or index-lock deletion. Intended batches, failure stops, source stability, upload retry and remote SHA confirmation are covered with synthetic repositories. |
| 59 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 60 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 61 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 62 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 63 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 64 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 65 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 66 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 67 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 68 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 69 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 70 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 71 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 72 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |
| 73 | PRESERVE_VERIFIED | Preserved per revised capsule; existing handoff, structural Hall Pass, and runtime regression suites passed locally. No reimplementation and no new classroom field claim. |

Next executable task: continue independent website/content/accessibility repairs or repository protection (11). Exact Netlify production verification (10/39) needs authenticated dashboard access.

Problem 11 is now OPEN because administrator access is available; main currently has no branch protection. The START-HERE follow-up is complete. The curriculum publishing gaps are resolved in the current batch. Problem 23 still requires Grant's content mapping. Problem 39 is BLOCKED_EXTERNAL: no deployment fingerprint exposed by GitHub, and the currently available Netlify/GitHub browser session requires sign-in. No exact deployment is inferred. This does not block independent release work.

### Hall Pass release complete — September 6

Released September 6, 2026 at 1:00 AM America/Detroit on the existing deployment, from source commit a7ea2b25358ba9dc686a299730b32b492e4da339. All five files were saved, the editor reloaded, and each file read back and matched to tested source. The manifest, stable /exec, owner execution and school-domain-only access were preserved.

The native synthetic migration rehearsal passed twice without further changes. The focused live migration preserved original facts in six existing sheets and all prior setting values. Schema: 2026-09-05-session-a.

The Version 18 web-app synthetic smoke completed at 1:01:44 AM: STARTED, RETURNED_COUNTABLE, evidenceUsed 1; test pass voided, synthetic membership deactivated, production facts unchanged. The result was recovered from the execution log after a browser interruption, without repeating the test. No real student PIN or email was used. Synthetic workbook URLs remain private.

Full canonical verify and GitHub Actions passed, including 298 behavioral checks. Real classroom field verification remains FIELD_PENDING. Versions 14-16 remain unsafe to redeploy.

[GitHub Actions passed](https://github.com/Grantauch/the-desk/actions/runs/34012833475). [Release fingerprint](../../apps-script/snapshots/hall-pass/version-18-live-2026-09-06/FINGERPRINT.md). Student, kiosk, daily check-in and teacher entry checks passed after deployment.

### Publishing/resource safeguards — September 6

Problems 16–18 and 58 are verified in local and GitHub checks. Problem 10 is pushed, with Netlify production execution unverified. Full canonical verify PASS: 64 handoff checks, structural suite, 298 Hall Pass behavioral checks, 11 classroom-tool checks, 47 resource/gate fixtures, 17 publishing/resource integration checks, StoryHub validation, Astro 0 errors/0 warnings (8 existing hints), 51 built routes, 66 HTML files/2709 references. All 202 source/document paths retained identical checksums.

The new integration checks use temporary local repositories and a local editor HTTP fixture, with no external test uploads. They cover failed checks, unchanged source/private inventories, preserved coming-soon assignments, unrelated changes, Git locks, concurrent saves, remote divergence, cancelled confirmation and failed-upload recovery. The ordinary authoring inventory was not synced.

Implementation `adb14b472bf7d57eed1d1218558eda5e732acf5b` was pushed to main and the remote SHA matched. [Canonical GitHub Actions verification passed](https://github.com/Grantauch/the-desk/actions/runs/34054617391). The homepage, resources, editor, pass and check-in routes returned HTTP 200 after the push; availability does not prove the deployed source version. Netlify dashboard sign-in is required for the exact deployment fingerprint and production gate verification. Apps Script Version 18 and the private workbook are unchanged.

## November 6 mobile lesson reflow

Owner: Codex. The production viewport sweep found horizontal scrolling in the Reconstruction Case File, Constitution Day, The Jungle, The Square Deal, Follow the Money, and the Robinson, MKUltra and Muckrakers review guides. The phone Explore menu also extended beyond the bottom of the screen, cutting off the last link even when scrolled as far as it could go. The batch adjusts layout sizing and keeps the lesson and game interactions. The extended Chromium suite measures reflow on all eight routes and follows the last Explore link at 320, 390 and 1440 pixels. The sealed USH9 L014 drawer needs a separate release review. Protected review, publication and managed Chromebook acceptance remain pending.

## November 8 Don’t Worry About It mobile form

Owner: Codex. At 320 pixels the production page grew to 326 pixels after loading its web fonts. The student header's Name and Hour labels kept the automatic minimum width of their inputs. Letting the labels shrink keeps the fields inside the form and keeps the Pacific map independently scrollable. The browser regression uses wider input font metrics with external fonts blocked, so it can reproduce the failure offline. Protected review and publication are separate.

## September 7 website design edition

Built on main d18e7c1 in a separate checkout. Adds dimensional field notes, course-cover styling, a keyboard-accessible page finder, tool jump links, and fullscreen timer presentation. Hall Pass and Daily Check-In shortcuts remain green. Browser checks passed on six representative routes at 390, 768, and 1440 pixels; search, timer countdown, and fullscreen entry/exit passed without browser errors. Existing StoryHub asset bytes were normalized locally to their committed LF form for Windows verification; no StoryHub content changes. Production push and live confirmation are recorded in the release task after verification. No Apps Script or private-data changes.

Final local canonical verify PASS: 52 built routes, 68 HTML files, 3851 local references; Astro 0 errors and 0 warnings. Final user revision places green Daily Check-In and Hall Pass cards above the hero and changes the notebook to look closer. Browser page-finder empty results, Escape focus restoration, keyboard reopening and Enter navigation also passed.

## Turn In and GoClassroom connection — October 8, 2026

Live Turn In v3 and the connected client were verified read-only. The initial downloadable patch is superseded. New source repairs make draft acknowledgements durable, authenticate submission retries, deduplicate against persisted rows, and reject oversized answers rather than truncate them. GoClassroom v0.9.33 adds the teacher’s private submission sheet as an explicitly selected hub/period source for one Classroom assignment, with verified-email matching and the existing draft-grade protections. Synthetic verification is recorded separately from deployment.

Apps Script v5 deployment, Windows app installation, and a school-account field cycle remain pending. The connected desktop was offline, and the Apps Script browser sign-in could not load. See `apps-script/turn-in/DEPLOY.md` for the existing-deployment update.

Source verification passed: Turn In server 26/26, desk-save browser 14/14, GoClassroom deep regression and private-sheet bridge checks, and a synthetic 35-student browser preview. Windows build and school-account activation remain separate.


## The Fighter editorial rebuild — October 15, 2026

Implemented a complete visual and instructional rebuild at the existing route. Real film and Lowell photography replaces decorative skyline and boxer drawings. Three scene checkpoints replace generic tactics and fictional family meters. An after-viewing record disclosure distinguishes the film from actual chronology. A final argument requires two scenes and a counterargument. Local optimized assets replace remote photo dependencies; shared desk-save remains the only answer persistence and Turn In runtime.

Local focused verification passed: five responsive/reduced-motion cases with zero WCAG violations, image decoding, choice/note restoration and backup export. Fighter-specific synthetic submission persisted four written answers and three choices exactly once with their prompts. Shared Turn In browser suite passed 19/19 including 35 concurrent synthetic students; server tests passed 39/39. Manifest, Astro and static checks passed. Canonical full verification is running and protected build is still required before merge. Review branch and production deployment remain separate evidence; classroom field verification remains pending.

## October 20 Dry County map and atmosphere

The 0.4 map pass uses all eight additional aerial references to define western fields/woodland, the northern common and downtown rail/Saginaw blocks. The playable west margin expands, the coarse road through the woodlot is removed, downtown side streets and the curved western lane are traced, and 27 fixed period-adapted footprints replace arbitrary business placement. Houses follow street frontages outside reserved land. Brick, siding, awnings, chimneys, pitched roofs, stone walks and gravel/macadam surfaces replace generic blocks and modern roof equipment.

All 57 synchronous gameplay/map checks pass in the available JavaScript runtime, including all job-location routes, every storefront approach and hidden jug reachability. Pursuit fixtures start away from automatic garage respray; roadblocks fit the narrower mapped streets. Independent footprint/rail clearance, reserved-land and full walking-approach regressions are added, with desktop/phone/landscape street screenshots alongside the existing interior journeys. Canonical protected checks, merge, exact Netlify production commit and player field use remain separate pending evidence.


## October 20 Dry County midnight edition

Final phone inspection caught and corrected a conflicting top/bottom minimap rule that stretched its background over the play area. Browser coverage now asserts that the minimap wraps its contents and stays inside all four viewports.

Build 0.5 adds original illustrated title artwork, cached shingle and metal roof materials, projected windows, road patina, warm shop entrances, detailed business interiors and responsive HUD refinement. Existing geography, collisions, economy and saves are preserved. Review PR #202 initially passed the full local verification chain, protected GitHub build and hosted Netlify preview. Integration with main `83db125` preserves PR #203's newer police search and rival crew behavior; all 77 combined gameplay checks and the desktop, phone and landscape browser journeys pass locally. Four-viewport title and fourteen-room rendering checks also pass and are included in protected CI. Full verification of the combined release is running; its final protected build, production deployment and player hardware acceptance remain separate. See `docs/dry-county/NOIR-ART.md` for scope, asset provenance, performance limits and generation prompt.

## Gemini assistant connection - October 21, 2026

Owner-only on-demand GitHub draft helper, authenticated bounded Netlify API, and shared public assistant handoff brief prepared. Focused regression suite passes. Full verification, protected merge, production readback, API account test, and local subscribed Google login are separate pending evidence.


## Checkling and Pond integration — October 21, 2026

Prepared on an isolated branch. Checkling is embedded in the existing private Daily Check-In: the existing PIN action and school-day calendar remain authoritative for attendance, points, late review and growth. Four original species and per-class pet names follow the verified login across devices; cosmetic play never records attendance. Optional pet storage failures do not hide the official confirmation. No sheet, trigger or roster-schema migration is added.

Pond is a static Games sandbox with the supplied particle engine and scenes, 20-step undo, browser save/restore, validated JSON import/export, muted initial sound, keyboard brush controls and reduced-motion handling. The editable source and locked app build remain separate from the root site's dependencies; read-only fingerprints prevent stale bundles.

Focused verification passed: 12 synthetic companion server checks, all 440 existing Hall Pass/Daily Check-In behaviors, Turn In 39/39, six particle/save checks, both app build/type checks, and six responsive production-browser journeys with zero WCAG A/AA violations. Astro has zero errors/warnings; static validation passes 131 HTML files and 4576 local references. All 18 full-release stages passed across the initial canonical run and resuming from resources:validate after extending its explicit stage-contract fixture for the new suites. The original command stopped at that stale fixture; an uninterrupted final full run was not repeated. Protected workflow `39717873895` passed every release/browser check, and PR #217 merged as `deff07421a29e60db9fb5b79e7cb04765ac8514d`. Netlify production `6ad98a531434a56a17d487f7` is ready on that exact commit; all 17 Pond/art files match source SHA-256 and the public links are verified. The separate existing-deployment Apps Script release, protected synthetic live smoke and classroom use remain pending. The publishing branch preserves the newer Dry County flight integration and tests from main `3e71b3d`. Handoff: `docs/checkling-pond/README.md`.

Publication follow-up: production preflight `39715268796` passed against Version 39. All five live file hashes match main `3e71b3d`; stable URL, DOMAIN access, USER_DEPLOYING execution and absence of an unpublished editor draft are verified. Prior main CI `39712617542` reached its deadline during browser acceptance after a ten-minute diagnostic audit. The report now bounds registry requests and explicitly distinguishes unavailable results from clean audits; focused timeout/error/advisory regressions run before the report. All release/browser gates and the existing deadline remain in place.


## Checkling little-world development — October 21, 2026

Owner: Codex; isolated branch `codex/checkling-habitat`. Source prepared for protected review. Adds four species personalities, daily thoughts, interactive greetings, five official-streak habitats and keepsakes, progress, a matching game and an untimed three-to-five-step memory trail. The original snack activity remains. Games write no classroom points or attendance and retain no persistent history. Habitat selection is validated by the server against the official best streak; legacy clients/preferences stay compatible in the existing bounded property record. No schema migration or service URL/access change.

Focused tests pass: 17 companion server scenarios, all 440 classroom-service behaviors, and seven offline browser journeys covering responsive 320/390/1440 games, earned home save/reload, keepsakes, student switching, reduced motion and shared-screen handoff/idle privacy, with zero WCAG A/AA violations. The focused browser fixture now serves the published static sandbox directly and blocks external services. Protected CI, production deployment, authenticated synthetic smoke and classroom observation remain separate pending evidence.

Checkling layout follow-up: seven browser journeys also verify complete rendering of an uninterrupted 18-character wide name at 320/390/1440 without clipping. The habitat upgrade remains in protected review; the foundation public site is deployed as recorded above.

Checkling release checkpoint — October 22: protected workflow `39721575066` passed the complete release and browser gates for head `355cbb6`. Refreshed Apps Script preflight `39721202948` passed; live Version 39, all five live source hashes, stable URL, domain-only access and deploying-owner execution match the earlier preflight exactly, with no unpublished draft. Main subsequently merged unrelated golf/ByteSize work; its changes are being preserved in this review branch before rerunning protected CI. Deployment and protected live smoke remain pending.

Checkling merge checkpoint — October 22: protected workflow `39820930189` passed every release/browser gate, including all 440 classroom-service behaviors and seven companion journeys. PR #218 merged as `716d1666dd099d85ddea99cd3e2e14961c186240`. The guarded existing-deployment release is recorded below. Protected live smoke and actual classroom use remain pending.

## Checkling production release — October 22, 2026

2026-10-22: guarded release workflow 39825119574 deployed Apps Script Version 40 from merged commit 716d1666dd099d85ddea99cd3e2e14961c186240. All five normalized source hashes read back from Google exactly match the tested repository files. Live Version 39 source matched both prior preflights before replacement; no unpublished draft was overwritten. Existing deployment ID, stable URL, DOMAIN access and USER_DEPLOYING execution are preserved. No workbook migration. Authenticated synthetic release check, live mode review and classroom field use remain pending; the shared browser sign-in could not be reopened because browser security policy blocked access.

Netlify production 6ada4b18137a124e6a72299b is ready on the same merge commit (published 2026-10-22T17:52:12.423Z); all 17 public Pond/art files match source SHA-256, totaling 1370757 bytes.

## Checkling protected live verification — October 22, 2026

Teacher-reported authenticated production release check passed on October 22, 2026: ok=true; request=STARTED; return=RETURNED_COUNTABLE; evidenceUsed=1; testPassVoided=true; testMembershipDeactivated=true; productionFactsUnchanged=true; syntheticOnly=true. Schema 2026-09-21-backend-b and client contract 2026-09-22-all-teacher-rpcs match the release. This is the teacher-supplied result, not an agent-observed browser execution. Live mode visual review and an actual classroom cycle remain pending.


## Checkling startup freeze — October 22, 2026

Owner: Codex; isolated branch `codex/checkling-startup-fix`. The authenticated live teacher page reproduces the loading freeze and an invalid-token syntax error. Its served script contains an unterminated `https:` artwork string: HtmlService stripped the literal URL remainder as a comment. Because all entry modes share that script, student pass, check-in, kiosk and teacher startup are affected before bootstrap runs.

The existing Index.html now escapes the URL slashes while preserving the exact artwork destination. Server code, workbook schema, PIN/attendance/point rules and deployment URL/access are unchanged. Regression coverage replays the observed truncation, parses all four modes and checks the artwork URL. Existing structural/handoff checks, all 440 service behaviors and 17 Checkling server scenarios pass. All 11 offline Chromium browser journeys pass, including the four entry-mode startups, responsive companion/Pond interactions, artwork, accessibility and shared-screen privacy. Canonical `npm run verify` passed all 18 stages (53 built routes, 135 HTML files, 4601 local references, 13 releases/117 sealed files). Protected CI, guarded production release and live page readback remain separate pending evidence.


## Checkling startup fix live — October 22, 2026

Owner: Codex. PR #221 merged as `7a6111d11e5df028a212fac0ad4597c0c5d8e7c1` after protected workflow `39833478519` passed. Merged-main workflow `39840265487` also passed. Guarded release [39845770698](https://github.com/Grantauch/the-desk/actions/runs/39845770698) deployed Apps Script **Version 41** on the existing URL, preserving DOMAIN access and USER_DEPLOYING execution.

Live Chrome checks pass for teacher, student, kiosk and Daily Check-In: the teacher dashboard renders, student entry forms appear, and the website's `/check-in/` and `/pass/` launch links reach their expected modes. The served Checkling artwork URL retains its escaped slashes, and the fresh Check-In page reports no application script errors.

The authenticated Version 41 synthetic release check passes: `ok=true`, request `STARTED`, return `RETURNED_COUNTABLE`, evidence used `1`, test pass voided, test membership deactivated, `productionFactsUnchanged=true` and `syntheticOnly=true`. Schema and client contract match the existing release contract. The private test workbook URL and real student information are omitted. This is live release verification; actual classroom use remains **FIELD_PENDING**.

## October 26 America's Most Hated — Load My Work

Owner: Codex, branch `fix/americas-most-hated-load-work`. The research workspace now exposes a Load My Work link and PIN recovery panel immediately after the opening section. It reuses the existing shared save service, hub identifier and answer keys. Students can recover earlier account saves on another Chromebook and confirm Save now before leaving. Explicit account recovery also restores saved rubric selections instead of retaining conflicting choices from the current tab. Existing recovery replacement confirmation, PIN clearing, shared-device sign-out and server-acknowledged Turn In remain in use.

Canonical `npm run verify` passed all 18 stages, including 39/39 Turn In service checks, Astro with zero errors and warnings, a 53-route production build, 136 HTML files, 4,618 local references and all 13 releases / 117 sealed files. Added Chromium acceptance scenarios cover the visible button, PIN validation, offline failures, cancelled and accepted replacement, all five research rounds, rubric restoration, confirmed saving and 320/390/1366 accessibility. These new browser scenarios could not run locally because Chromium is unavailable and its download failed. Feature code is recorded in local commit `99820cd4943ecfafb15bfe6b9cc7b53a81bfcc6c`. Source publication and production release are now explicitly authorized. Protected CI must run the added browser scenarios before merge; the exact production commit and visible recovery control require separate deployment readback. Classroom verification remains pending.


## November 6 USH9 L014 typography and contrast

Owner: Codex. Browser text bounds traced the sealed Unions and Collective Bargaining page's horizontal overflow to large headings and the membership statistic. The CSS bounds those sizes and allows fallback wrapping, and raises the contrast of chapter numbers and footer text. Only the L014 release manifest was resealed. Focused build and asset verification passed, and four Chromium cases passed layout and automated WCAG A/AA at 320, 390 and 1440 pixels including reduced motion. Protected review and production remain separate.

## StoryHub work controls — October 26, 2026

Owner: Codex. Source repaired and focused verification passed on `feat/storyhub-work-panel`; protected review pending. Common controls cover the 47-page catalogue (36 written assignments, 11 reading pages). Turn In v9 adds checked revisions, account-token/PIN matching and validated receipts; the client reports storage failures and preserves conflicts. Server tests 51/51, final work browser 34/34, Astro check and StoryHub assets pass. Canonical full verification completed; final added server checks pass independently. The broader browser command stopped on unchanged The League 320px overflow in the local runtime; its remaining work-save/Jeopardy/companion stages passed independently. See [the audit and release sequence](../storyhub/SAVE-LOAD-AUDIT-2026-10-26.md). No website or Apps Script deployment is claimed. Automatic approval review blocked the Google Accounts origin; existing-project activation needs explicit authorization. Classroom cycle remains pending.


## Thirty Seven Days ByteSize — October 27, 2026

Owner: Codex, completing Grant’s explicitly assigned `claude/ush9-bytesize-thirty-seven-days` branch. The original draft remains preserved. The finished student route is `/hubs/ush9-bytesize-thirty-seven-days.html`, with catalog/sitemap registration, four maps, ten dated crisis steps, eight MAIN practice choices and three written responses using the shared save controls. Story DNA, image provenance, corresponding map source and GPL notice are complete.

Focused offline Chromium acceptance passed at 320, 390 and 1440 pixels: map selection and drill, hints/reset, empire filters, timeline limits/scrubbing, Western Front layers, MAIN corrections, keyboard navigation, refresh recovery, blank shared-device tabs and synthetic Turn In. Both color schemes passed WCAG A/AA; reduced motion, image decoding, unique IDs and no-script guides passed. Cross-device recovery also passed at all three widths against the synthetic service. Reproducible acceptance: `node storyhub/stories/USH9/JULY1914/verify.mjs`.

The canonical full gate is running. Protected GitHub build, merge, exact Netlify production deployment and classroom field use remain separate pending evidence. No student service or real PIN was used in tests.


## October 28 — Pixel Camp school integration

Owner: Codex; branch `codex/pixel-camp-school-integration`. School camp opens inside the existing private Daily Check-In after a verified PIN and class selection. The original Checkling, name and earned homes remain authoritative; official streak and attendance are read from the existing summary. Bounded game saves use a new private Checkling Camps tab with optimistic revisions, idempotent retry IDs and one previous camp snapshot. Game actions never create school points, attendance or pass events. PIN/session credentials and membership keys remain in the school host; the sandbox receives only game data and its own companion/official summary. No student camp is stored in localStorage. Explicit earlier browser-save import, undo and file export remain available.

Focused server scenarios pass 29/29, including existing companion regressions. The classroom runtime passes 440 behaviors; existing companion/Pond browser acceptance passes 15/15. New school browser acceptance covers 320/390/1440, actual PIN RPCs against the synthetic Apps Script runtime, cross-session saves, failed and lost responses, import/undo, stale writes and shared-device privacy. Canonical verification passed locally; protected run `40708519822` passed every full-release and browser gate on `fc1cc605f0c4a1eaaaf2fa074c7b3617eebd7ebd`. The approved World War I hub from main `fb929c1` is preserved in the combined release. [PR #255](https://github.com/Grantauch/the-desk/pull/255) records final combined-source checks and merge; [release-control issue #28](https://github.com/Grantauch/the-desk/issues/28) records the actual guarded Apps Script version/deployment. These audit records, rather than a source commit alone, establish deployment. Authenticated synthetic live smoke and classroom use are separate field evidence. No live student credentials or records are used for verification.


## October 28 — ready PR release batch

Owner: Codex; branch `codex/pr-release-batch-20261028`. Integrates ready PRs #126, #220, #222, #248 and #252 on main `161630ccb804251cf9adf176725a43fe232d5ca6`. The visible release completes twelve Hidden History cases and adds Glomar questions, evidence sorting and Turn In. Historical Hall Pass/Checkling release records are reconciled while preserving the current release-control authority, school Pixel Camp integration and later repair entries. No Apps Script runtime or deployment is changed. Draft Schoolwide/Checklings work is excluded.

Full canonical `npm run verify` passed on the combined source: Astro reported zero errors and warnings; the production build contains 54 generated routes, with 155 HTML files / 5,233 local references validated and 27 releases / 193 sealed files verified. Whitespace and historical audit checks pass. Protected combined-source checks, merge and exact Netlify deployment remain separate pending gates. Classroom use remains separate field evidence.


## Pixel Camp 6 — founder journeys and workshop, October 28, 2026

Four original three-chapter founder journeys, repeatable renewable supply gathering, eight craftable keepsakes and two camp-goal tracks are implemented. Original founder PNG/GIF artwork and existing progress are preserved. Private school saves use the existing verified PIN/class session and bounded version 3; formats 1/2 remain supported, with newer controls gated and unsupported journey-file imports refused without replacing progress. Game actions create no attendance, points or passes.

32 focused rules/save checks and the complete companion browser suites pass. The six new journeys exercise all three Mochi chapters, actual crafting, download/reload, 320/390/1366 layouts, automated WCAG A/AA, native modal keyboard behavior, school formats 1/2/3, lost acknowledgement/retry and account clearing. A two-line native path-separator repair fixes the existing Windows Pond browser fixture. The full canonical gate passed all 18 stages from the recovered source: 54 routes, 156 HTML files, 5,238 local references and 27 sealed releases/193 assets. Protected CI, website deployment and guarded school deployment/readback remain pending at this source checkpoint. Authenticated live smoke and observed classroom/device use remain separate. See [the release behavior and verification notes](../checklings-pixel-camp-six.md).


## October 29 School Pixel Camp pause � release review

Owner: Codex, branch `checklings/teacher-pause-20261029`. The private teacher dashboard can pause school play without changing attendance, passes, companion identity or save version3. Server enforcement rejects new camp opens and writes while still acknowledging already committed retries. A workbook setting, authenticated current teacher contract, shared-lock reauthorization and audit/rollback protect the control. Updated active camps retain unconfirmed progress, offer native file export/check again/explicit return, and retry retained saves on resume. Existing session privacy clearing stays authoritative. See [behavior and evidence boundaries](../checklings-teacher-pause.md).

Predecessor Pixel Camp6 is now merged and production verified: PR263/0d34f49, main and standalone24files matched, school45 through40811503146 preserved all five source hashes and deployment access. Authenticated live isolated v3 save/reload smoke passed with productionFactsUnchanged=true. The new pause release passed57focused cases,440school behaviors, all companion browser suites and the full18-stage canonical gate (54routes,156HTML,5238references,27sealedreleases/193assets). Protected CI, merge, deployment and its live smoke remain pending. Real classroom/device use and the12-species expansion gates remain separate.


## October 29 Founder field guide - release review

Owner: Codex, branch `checklings/founder-guide-20261029`. A journal guide describes the four existing founders using live engine identities, routines and signatures, with the camp's actual discoveries, badges, chapters and keepsake status. Student nicknames remain separate. Existing trail/story/practice controls provide the next action; an unfinished spar is resumed without a free reset or switch. Original eight PNG/GIF fingerprints are frozen in companion verification. No save field, school RPC, care scale or species/art replacement is introduced.

Nine original-art/roster cases and five guide browser journeys pass, covering three widths/WCAG A/AA, escaped names, read-only views, actual progress, exact download/reload, active-spar preservation, legacy/current school saves and shared-device clearing. Full canonical verification passed all18stages (54routes,156HTML,5238references,27sealedreleases/193assets), with66focused cases and all companion browser suites. Protected CI and production deployment remain pending. The independent [first12 handoff review](../checklings/reviews/2026-10-29-art-contract.md) records concrete image-checker defects and identity conflicts; new-species art admission remains unapproved. The preceding 6.1 release is already live on both websites and school46, with authenticated synthetic pause/resume/v3 smoke and unchanged production facts. Actual classroom/device acceptance remains separate.


## October 29 Workshop build plans - release review

Owner: Codex, branch `checklings/workshop-plan-20261029`. Existing recipes show actual/required supplies and native labeled progress. A temporary trail plan guides the next resource or free rest and returns to the exact Build control. Locked special keepsakes lead to their journey; completed journey hints recognize already-built keepsakes. Existing engine costs/unlocks, original art, format3 saves and private school46 remain unchanged. No new species, saved field or school command.

Eight focused browser journeys pass, including three widths with zero automated WCAG A/AA violations, actual gathering/building, exact costs/reload/export, surplus counts, free rest, plan changes/cancellation, active-spar preservation, school formats1/2/3 and shared-device/attendance isolation. Full18-stage canonical verification passed:66focused cases,440HallPass behaviors,54routes,156HTML,5238references,27sealedreleases/193assets. Complete companion browser regression and final8workshop journeys also pass. Protected CI, merge and new deployment remain pending. Predecessor6.2 is now production verified: PR267/51edfc4, protected40889584028 and main40894399886 checks passed, both websites matched24files each, school46 source unchanged and fresh authenticated synthetic save/pause/retry passed. Independent peer and physical classroom acceptance remain separate. See [workshop behavior](../checklings/workshop-plan.md).


## WWI museum route recovery and Blender batch - November 4

Owner: Codex, issue #306. Netlify production builds were skipped for account credit exhaustion. Published already-built merged PR #305 deploy 6aea7da4775e0c260094143d at 2026-11-04T01:43:30.298Z. Both museums, both URL forms and both existing Arsenal GLBs returned HTTP 200. No route code change was needed. Vickers, 18-pounder and Camel sources/exports are implemented. New-batch browser/protected checks and deployment remain pending. See assets/wwi-blender/README.md for asset budgets, references and limitations.

Batch 1: full local npm run verify passed (165 HTML / 5429 references); four WebGL scenarios at 1440x900 and 1366x768 passed with five successful GLBs or five deliberate fallbacks and no uncaught errors. PR #307 protected checks pending. Batch 2 SBR/wire/Wex implemented; browser validation pending.

Batch 2 initial four desktop/Chromebook scenarios passed with eight GLBs and eight synthetic fallbacks, no uncaught errors. Flame alignment corrected after visual inspection. Batch 3 Zeppelin and U-boat sources/exports implemented; all eight remaining Arsenal exhibits now have Blender assets. Protected checks and new batch production release remain separate and pending.

Over the Top: rounded Blender sandbag source and 1924-byte GLB implemented, preserving the same two InstancedMeshes and original fallback geometry. New trench-model browser/protected checks and release pending.

Initial trench browser journeys passed all seven stops, trench-part labels and synthetic model failure; reducing bag geometry from 252 to 44 triangles after software-renderer measurements. All ten Arsenal model requests and all ten fallback scenarios passed at both viewports before final hull correction; corrected-ship repeat pending.

## November 6 Curiosity Desk catalog outage

Owner: Codex. Production health run [42278965733](https://github.com/Grantauch/the-desk/actions/runs/42278965733) failed on the Curiosity feed. Anonymous requests reproduced HTTP 502 across all five collections. The repair gives each collection a selected archive artifact with a locally served WebP, source credit, primary-source question and original record link. The browser continues to request live records on demand and preserves an open context panel when the live response arrives. The scheduled feed check still measures the live service.

Six Chromium cases at 320, 390 and 1440 pixels passed the outage and delayed-live-response journeys, including keyboard reveal and automated WCAG A/AA. Some external record pages refused requests from the audit environment. Protected review, Netlify publication and school-network acceptance are separate.
## November 19 Route Tree alternative assignments publication

Owner Codex, PR #415 / tracker P415. The Route Tree chooser leads to balanced A/B alternatives: five NFL cases, one other-sport connection, five evidence checks and three 90–110 word responses each. A supports guided comparison; B asks for independent argument, source criticism and counterargument. The complete earlier edition keeps its original account identity and answer fields.

Focused Chromium passed at 320, 390 and 1440 pixels with ordinary/reduced motion, keyboard image controls, native disclosures, fit and WCAG A/AA. Synthetic accounts running the real Turn In code passed complete A/B saving, refresh, cross-device restoration, two submissions, shared-device isolation and recovery of the five original responses. No real student service was contacted.

Release review reproduced 109 invisible narrative elements without JavaScript: the preserved edition had lost its original `no-js` class. Restoring the class in the HTML and authoring script fixes the failing regression; the release manifest is resealed. The browser server also uses the platform path separator for Windows/Linux parity. Full canonical `npm run verify` exited 0 on the integrated source: 55 built routes, 186 HTML files and 5,997 local references. Earlier protected checks passed the author's head; these release fixes still require fresh exact-head protected checks, normal merge and exact Netlify/live-browser proof. Physical classroom acceptance remains pending.

## Pearl Harbor Story Hub 2.0

Owner Codex, branch feat/pearl-harbor-storyhub. The Astro edition adds a historical briefing, twelve documentary chapters and a reusable contextual dock. The scope is open exploration. The companion, captioned media, historical data, source notes and implementation guide are part of this change.

Focused built-browser checks passed for desktop and touch widths through 320 pixels, keyboard and touch controls, map and timeline synchronization, reading position, reduced motion, interrupted media and fallbacks. The current candidate goes through the protected full site gate, followed by a Netlify revision check and an independent test on grant-desk.com. Managed Chromebook and classroom acceptance remain open.

## November 27 Hall Pass teacher-audit retry

A teacher retry after a pass, check-in, late review, or absence row has already committed now repairs the missing audit row and finishes queue cleanup instead of writing a second attendance row. A teacher check-in does not take credit for an arrival the student already recorded. The local Hall Pass runtime passed 453 checks. This is source only: it does not deploy Apps Script or change the RC2 installer, VERSION.json flags, or the Apps Script deploy workflow.

## November 30 Nuremberg courtroom scene

Owner Codex, issue #422. The verdict section now displays the existing local Truman Library photograph 72-906 instead of a schematic courtroom illustration. The complete 800 by 632 frame has no contrast filter. Its caption identifies defendants and counsel about 1946, links the source record and distinguishes the trial from the executions. The official record and public domain rights were rechecked. The local photograph and original SVG bytes are unchanged.

Before screenshots at 320, 390, 1366 and 1920 pixels and reduced motion record the earlier fixed crop. Focused Chromium passed all four widths, reduced motion, blocked external image hosts, image decoding, WCAG A/AA, keyboard reveal, tab draft restoration, no JavaScript and the normal PIN gate. The real Turn In code with fictional accounts passed PIN entry, autosave, second-device restoration and final submission against current main. Full canonical `npm run verify` exited 0: zero type-check errors or warnings, 62 built pages, 211 validated HTML files, 6,850 local references, 38 sealed releases and 406 sealed files. Protected CI, merge, Netlify publication and public browser acceptance remain separate checkpoints. This is one bounded part of #422; the sitewide overhaul remains open.

## November 30 Chicago baseball archival context

Owner Codex, issue #422. The opening of Not In The Room now shows the existing complete 1876 Chicago White Stockings composite print. A visible caption connects the pictured club to the owner governance argument, names the medium and links its U.S. public domain source. It explicitly distinguishes the print from a photograph of the owners' meeting. The 194,417 byte image, original SVG and existing catalog artwork are unchanged. A reproduced expanded charter label contrast failure is corrected with the existing ink color.

Focused Chromium passed 320, 390, 1366 and 1920 pixels, reduced motion, no JavaScript, image decoding, full proportional frame, keyboard charter expansion, reserve bidding/reset, pay/freedom feedback, fit, expanded-state WCAG A/AA and normal PIN gate. The real Turn In code with fictional accounts passed PIN entry, autosave, second-device recovery and final submission. Assignment scripts and answer fields remain byte identical. Full canonical npm run verify exited 0: zero errors or warnings, 63 built pages, 212 HTML files, 6,934 local references, 38 releases and 407 sealed files. Protected CI, normal merge, exact Netlify publication and hosted browser acceptance remain separate pending checkpoints. This completes only one bounded visual improvement within the broader #422 work.


## December 15 Olympiad catalog discovery

Issue #422 / Team Desk #494: the already published Olympiad lesson was absent from the student Story Hubs catalog. Appended its card using the existing Athens stadium photograph, registered the assignment work panel and class-period estimate, and taught the catalog save regression to open its notebook before checking responsive Turn In controls. The lesson HTML and shared runtime are unchanged. Protected CI, normal merge and live catalog/navigation verification remain separate release gates; classroom acceptance is pending.


## December 16 The Margin comparison feedback

Issue #422 / Team Desk #532: both Johnstown comparison readouts now expose polite atomic status updates, and their choices expose a single selected state through aria-pressed. Keyboard focus remains on the activated choice. Historical explanations, the visual meter, all answer fields, assignment identity, artwork and shared saving code are preserved. Baseline and candidate responsive keyboard, accessibility and tab-save checks precede protected CI; normal merge and hosted acceptance remain separate release checkpoints. Physical classroom and screen-reader acceptance are pending.


## December 17 Death Harvest notes keyboard access

Issue #422 / Team Desk #538: the click-only notes header is now a native disclosure button with aria-expanded and aria-controls. The closed notes body is hidden from keyboard navigation. Notes storage, clear/download and student answers are preserved along with narrative, artwork, assignment identity and shared saving runtime. Baseline keyboard limitation is directly reproduced; baseline axe reports no automated violations. Focused responsive keyboard/save checks precede protected CI and separate hosted acceptance. Physical classroom and screen-reader acceptance remain pending.


## December 17 Northwoods notes keyboard access

Issue #422 / Team Desk #553: the click-only notes header is now a native disclosure button with aria-expanded and aria-controls. The closed notes body is hidden from keyboard navigation. Notes storage, clear/download and student answers are preserved along with narrative, artwork, assignment identity and shared saving runtime. Baseline keyboard limitation is directly reproduced; baseline axe reports no automated violations. Focused responsive keyboard/save checks precede protected CI and separate hosted acceptance. Physical classroom and screen-reader acceptance remain pending.


## December 17 Margin notes keyboard access

Issue #422 / Team Desk #555: the click-only notes header is now a native disclosure button with aria-expanded and aria-controls. The closed notes body is hidden from keyboard navigation. Notes storage, clear/download and student answers are preserved along with narrative, artwork, assignment identity and shared saving runtime. Baseline keyboard limitation is directly reproduced; baseline axe reports no automated violations. Focused responsive keyboard/save checks precede protected CI and separate hosted acceptance. Physical classroom and screen-reader acceptance remain pending.


## December 17 Debt notes focus return

Issue #422: closing the notes drawer with its Close button or Escape restores focus to the Notes trigger. Escape while the drawer is closed leaves focus unchanged. Two targeted script replacements reverse exactly to the original HTML; narrative, artwork, notes session storage, all answer fields and shared account saving are preserved. Focused responsive tests precede protected CI and separate hosted acceptance. Physical classroom and screen-reader acceptance remain pending.

The same responsive baseline audit reproduced a WCAG AA text-contrast failure in the merged Populist stream. Its opacity increases from .45 to .75, retaining the fade, dimensions, animation and historical comparison.


## December 17 They Said No record confirmation focus

Issue #422 / Team Desk #572, owner Codex: attaching a sample record hides its button and now moves keyboard focus to the revealed confirmation when that button held focus. Automatic completion leaves unrelated focus alone. One targeted substitution reverses exactly to baseline; historical narrative, artwork, answer identities and shared save runtime are preserved. Baseline/candidate browser QA, protected CI and hosted acceptance are recorded separately in the release receipt. Physical classroom and screen-reader acceptance remain pending.
