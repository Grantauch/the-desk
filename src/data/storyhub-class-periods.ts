// storyhub-class-periods.ts: how many class periods each StoryHub fills.
//
// The Lesson Press shows this on every product and prices by it: one period $4.99,
// two periods $7.99, three or more $9.99. ByteSize hubs are 0.5 (half a period).
// A class period here means about 55 minutes of student work.
//
// Measured Dec 12 2026 from each hub page: reading at 150 words a minute, 4 minutes
// per written answer (2 for a short answer box), plus 10 minutes for interactives
// and video. Up to 65 minutes counts as one period, up to 125 as two, and so on,
// which leaves ten minutes of slack for the estimate. When Turn In reading data
// shows real times for a hub, change its number here.
//
// Add a line for every new StoryHub. The store build stops on a hub without one.

export const classPeriods: Record<string, number> = {
  'ush9-world-at-war': 2, // about 66 min, 4,473 words, 7 answers
  'ush9-self-evident': 1, // about 44 min on its own page
  'ush9-self-evident-part-two': 1, // about 52 min, 2,706 words, 6 answers; its own lesson
  'ush9-government-of-laws': 1, // about 48 min on its own page
  'ush9-government-of-laws-part-two': 1, // about 45 min, 2,208 words, 5 answers; its own lesson
  'ush9-who-gets-a-say': 1, // about 50 min, 2,418 words, 6 answers; its own lesson (Dec 20 2026 split)
  'ush9-who-gets-a-say-part-two': 1, // about 45 min, 2,288 words, 5 answers; its own lesson
  'ush9-double-security': 1, // about 45 min, 2,238 words, 5 answers; its own lesson (Dec 20 2026 split)
  'ush9-double-security-part-two': 1, // about 51 min, 2,579 words, 6 answers; its own lesson
  'ush9-the-paper-wall': 1, // about 49 min, 2,843 words, 5 answers; its own lesson (Dec 20 2026 split)
  'ush9-the-paper-wall-part-two': 1, // about 52 min, 3,278 words, 5 answers; its own lesson
  'ush9-semester-review': 1, // about 45 min, 2,600 words, 6 answers
  'ush9-after-the-handshake': 2, // about 68 min, 4,166 words, 8 answers
  'ush9-hold-the-line': 1, // about 42 min on its own page
  'ush9-hold-the-line-part-two': 1, // about 46 min, 2,427 words, 5 answers; its own lesson
  'ush9-the-map-moved': 1, // about 45 min on its own page
  'ush9-the-map-moved-part-two': 1, // about 45 min, 2,289 words, 5 answers; its own lesson
  'ush9-there-ought-to-be-a-law': 1, // about 55 min on its own page
  'ush9-there-ought-to-be-a-law-part-two': 1, // about 50 min, 3,024 words, 5 answers; its own lesson
  'ush9-whose-job': 1, // about 65 min, 3,820 words, 8 answers
  'ush9-nobody-turn-me-around': 1, // about 47 min on its own page
  'ush9-nobody-turn-me-around-part-two': 1, // about 45 min, 2,842 words, 4 answers; its own lesson
  'ush9-the-wall-comes-down': 1, // about 50 min, 2,958 words, 5 answers; its own lesson (Dec 20 2026 split)
  'ush9-the-wall-comes-down-part-two': 1, // about 47 min, 2,612 words, 5 answers; its own lesson
  'ush9-rust-and-chrome': 1, // about 50 min on its own page
  'ush9-rust-and-chrome-part-two': 1, // about 40 min, 2,166 words, 4 answers; its own lesson
  'ush9-lone-superpower': 1, // about 52 min on its own page
  'ush9-lone-superpower-part-two': 1, // about 48 min, 3,369 words, 4 answers; its own lesson
  'ush9-everything-after': 1, // about 55 min (3,718 words, 5 answers) on its own page
  'ush9-everything-after-part-two': 1, // about 56 min, 3,873 words, 5 answers; its own lesson
  'ush9-choosing-sides': 1, // about 53 min on its own page
  'ush9-choosing-sides-part-two': 1, // about 53 min, 3,389 words, 5 answers; its own lesson
  'ush9-old-enough': 1, // about 54 min on its own page
  'ush9-old-enough-part-two': 1, // about 42 min, 2,368 words, 4 answers; its own lesson
  'ush9-living-room-war': 1, // about 45 min on its own page
  'ush9-living-room-war-part-two': 1, // about 52 min, 2,692 words, 6 answers; its own lesson
  'ush9-the-reflecting-pool': 2, // about 66 min, 3,975 words, 8 answers
  'ush9-help-wanted': 1, // about 53 min, 2,904 words, 6 answers; its own lesson (Dec 20 2026 split)
  'ush9-help-wanted-part-two': 1, // about 46 min, 2,376 words, 5 answers; its own lesson
  'ush9-same-cloth': 1, // about 43 min on its own page
  'ush9-same-cloth-part-two': 1, // about 47 min, 2,478 words, 5 answers; its own lesson
  'ush9-two-societies': 1, // about 55 min on its own page
  'ush9-two-societies-part-two': 1, // about 37 min, 1,654 words, 4 answers; its own lesson
  'ush9-who-has-standing': 1, // about 54 min on its own page
  'ush9-who-has-standing-part-two': 1, // about 48 min, 3,370 words, 4 answers; its own lesson
  'ush9-the-fine-print': 1, // about 48 min on its own page
  'ush9-the-fine-print-part-two': 1, // about 45 min, 3,452 words, 3 answers; its own lesson
  'ush9-seventy-two-years': 1, // about 50 min on its own page
  'ush9-seventy-two-years-part-two': 1, // about 47 min, 2,507 words, 5 answers; its own lesson
  'ush9-over-here': 1, // about 45 min on its own page
  'ush9-over-here-part-two': 1, // about 53 min, 2,803 words, 6 answers; its own lesson
  'ush9-harlem-sound-1': 1, // about 44 min, 1,498 words, 6 answers; its own lesson (Dec 20 2026 split)
  'ush9-harlem-sound-1-part-two': 1, // about 50 min, 1,750 words, 7 answers; its own lesson
  'ush9-harlem-sound-2': 1, // about 44 min, 1,478 words, 6 answers; its own lesson (Dec 20 2026 split)
  'ush9-harlem-sound-2-part-two': 1, // about 45 min, 1,622 words, 6 answers; its own lesson
  'ush9-wwii-1943': 1, // about 46 min, 2,413 words, 5 answers; its own lesson (Dec 20 2026 split)
  'ush9-wwii-1943-part-two': 1, // about 46 min, 2,420 words, 5 answers; its own lesson
  'ush9-wwii-1941-infamy': 1, // about 48 min, 2,156 words, 6 answers; its own lesson (Dec 20 2026 split)
  'ush9-wwii-1941-infamy-part-two': 1, // about 48 min, 1,450 words, 7 answers; its own lesson
  'ush9-wwii-1939': 1, // about 62 min, 2,943 words, 8 answers; its own lesson (Dec 20 2026 split)
  'ush9-wwii-1939-part-two': 1, // about 68 min, 2,150 words, 17 answers (12 short); its own lesson
  'ush9-wwii-1942-turning-tides': 1, // about 52 min, 2,061 words, 7 answers; its own lesson (Dec 20 2026 split)
  'ush9-wwii-1942-turning-tides-part-two': 1, // about 52 min, 2,170 words, 7 answers; its own lesson
  'ush9-1938-the-storm-gathers': 1, // about 44 min, 2,170 words, 5 answers; its own lesson (Dec 20 2026 split)
  'ush9-1938-the-storm-gathers-part-two': 1, // about 55 min, 1,600 words, 14 answers (11 short); its own lesson
  'ush9-the-piece-of-paper': 1, // about 33 min, 756 words, 5 answers
  'ush9-wwii-1944-great-crusade': 1, // about 52 min, 2,650 words, 6 answers; its own lesson (Dec 20 2026 split)
  'ush9-wwii-1944-great-crusade-part-two': 1, // about 44 min, 2,125 words, 5 answers; its own lesson
  'curriculum-when-america-broke': 1, // about 54 min (1,178 words, 9 answers) on its own page
  'curriculum-when-america-broke-part-two': 1, // about 49 min, 997 words, 8 answers; its own lesson
  'curriculum-when-america-broke-part-three': 1, // about 45 min, 980 words, 7 answers; its own lesson
  'curriculum-america-on-the-brink': 1, // about 62 min, 2,767 words, 9 answers
  'curriculum-alphabet-soup': 1, // text drawn by script, set by hand
  'curriculum-great-depression-chronicle': 1, // text drawn by script; chapters 1-5, 12 answers
  'curriculum-great-depression-chronicle-part-two': 1, // chapters 6-8, 6 answers
  'curriculum-great-depression-chronicle-part-three': 1, // chapter 9, the repatriation case file, 17 answers
  'curriculum-great-depression-chronicle-part-four': 1, // chapters 10-11, 12 answers
  'curriculum-the-price-of-peace': 1, // about 38 min, 2,076 words, 4 answers
  'curriculum-the-world-on-the-table': 1, // about 33 min, 3,098 words, 1 answer
  'curriculum-the-kingfish': 1, // steps 1-5, 8 written answers
  'curriculum-the-kingfish-part-two': 1, // steps 6-10, 12 written answers
  'curriculum-wall-street-1929': 2, // text drawn by script, set by hand
  'curriculum-roaring-twenties-chronicle': 2, // text drawn by script, set by hand
  'curriculum-america-at-a-crossroads': 1, // text drawn by script; one investigation, 60 min, 11 answers
  'curriculum-america-at-a-crossroads-part-two': 1, // one investigation, 40-60 min, 7 answers
  'curriculum-america-at-a-crossroads-part-three': 1, // one investigation, 60 min, 11 answers
  'curriculum-america-at-a-crossroads-part-four': 1, // one investigation, 60-75 min, 14 answers
  'bts-redeem-team': 1, // about 33 min, 3,217 words, 1 answer
  'ush9-roaring-twenties-nation-divided': 1, // about 34 min, 2,682 words, 2 answers
  'hh-lcn-rise': 1, // about 31 min, 386 words, 5 answers
  'mosquito-bowl': 2, // about 81 min, 3,790 words, 12 answers
  'the-long-fuse': 3, // three part documentary, set by hand
  'pearl-harbor': 1, // 45 to 55 minute documentary, set by hand
  'bts-who-pays-for-friday-night': 1, // about 47 min, 2,838 words, 5 answers
  'bts-the-route-tree': 2, // parts A and B together, about 84 min
  'bts-route-tree-a': 1, // about 43 min, 3,417 words, 3 answers
  'bts-route-tree-b': 1, // about 41 min, 3,210 words, 3 answers
  'ush9-bytesize-why-they-fought': 1, // about 40 min, 917 words, 6 answers (Dec 17 2026: grown to a full period)
  'bts-bytesize-number-81': 1, // about 42 min, 1,261 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-they-couldnt-stop': 1, // about 37 min, 1,914 words, 4 answers
  'bts-23-months': 1, // about 43 min, 2,208 words, 5 answers
  'bts-bytesize-who-let-him-back': 0.5, // about 38 min, 1,541 words, 5 answers
  'hh-down-the-rabbit-hole': 1, // about 38 min, 2,696 words, 3 answers
  'hh-bytesize-habbakuk': 1, // about 44 min, 1,444 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-bytesize-philadelphia-experiment': 1, // about 44 min, 1,446 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-bytesize-project-pigeon': 0.5, // about 29 min, 1,385 words, 3 answers
  'hh-bytesize-iceworm': 0.5, // about 30 min, 1,519 words, 3 answers
  'hh-bytesize-acoustic-kitty': 0.5, // about 29 min, 1,349 words, 3 answers
  'hh-bytesize-bat-bombs': 1, // about 45 min, 1,604 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-bytesize-stargate': 1, // about 44 min, 1,558 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-bytesize-ghost-army': 0.5, // about 29 min, 1,372 words, 3 answers
  'hh-bytesize-mincemeat': 1, // about 45 min, 1,584 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-bytesize-the-thing': 1, // about 44 min, 1,528 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-bytesize-sea-spray': 1, // about 44 min, 1,472 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-bytesize-moon-hoax': 1, // about 44 min, 1,563 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-bytesize-glomar': 1, // about 45 min, 1,968 words, 6 answers
  'ush9-bytesize-the-line-that-wouldnt-move': 0.5, // about 31 min, 1,687 words, 3 answers
  'ush9-bytesize-thirty-seven-days': 1, // about 41 min, 3,180 words, 3 answers
  'ush9-bytesize-marne': 0.5, // about 40 min, 2,325 words, 4 answers
  'bts-bytesize-zero-points': 1, // about 42 min, 1,256 words, 6 answers (Dec 17 2026: grown to a full period)
  'bts-bytesize-the-girlfriend': 1, // about 43 min, 1,319 words, 6 answers (Dec 17 2026: grown to a full period)
  'bts-bytesize-weights-in-the-fish': 1, // about 42 min, 1,132 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-bytesize-nuremberg': 0.5, // about 38 min, 1,556 words, 5 answers
  'bts-golf-special-edition': 4, // about 244 min, 12,606 words, 38 answers
  'bts-americas-most-hated': 2, // about 122 min, 5,055 words, 20 answers
  'bts-americas-most-hated-exemplar': 1, // about 41 min, 1,969 words, 5 answers
  'bts-the-fighter': 1, // about 34 min, 1,443 words, 4 answers
  'hh-living-history-01-before-the-web': 1, // about 28 min, 2,420 words, 1 answer
  'hh-living-history-02-device-in-your-pocket': 1, // about 24 min, 1,748 words, 1 answer
  'hh-living-history-03-hallways-went-quiet': 1, // about 23 min, 1,632 words, 1 answer
  'ush9-theodore-roosevelt': 1, // about 47 min, 2,177 words, 6 answers
  'ush9-bytesize-cleveland-harrison': 0.5, // about 39 min, 1,664 words, 5 answers
  'ush9-bytesize-garfield-arthur': 1, // about 41 min, 1,899 words, 5 answers
  'ush9-bytesize-grant-hayes': 1, // about 42 min, 2,151 words, 5 answers
  'hh-shines-in-the-dark': 1, // about 45 min, 3,117 words, 4 answers
  'hh-never-use-the-word': 1, // about 48 min, 2,985 words, 5 answers
  'hh-too-successful': 1, // about 46 min, 2,711 words, 5 answers
  'hh-sheer-poppycock': 1, // about 49 min, 3,117 words, 5 answers
  'hh-dont-worry-about-it': 1, // about 46 min, 2,763 words, 5 answers
  'hh-fermi-paradox': 1, // about 40 min (1,540 words, 3 answers, one video) on its own page
  'hh-fermi-paradox-part-two': 1, // about 40 min, 1,773 words, 3 answers, one video; its own lesson
  'ush9-indianapolis': 1, // about 49 min, 3,172 words, 5 answers
  'hh-the-ship-nobody-missed': 1, // about 49 min, 2,509 words, 6 answers
  'hh-nothing-but-black-sea': 1, // about 51 min, 2,908 words, 6 answers
  'ush9-i-seen-my-opportunities': 1, // about 50 min, 2,087 words, 7 answers
  'hh-who-pressed-record': 2, // about 67 min, 2,293 words, 11 answers
  'bts-two-minutes-four-seconds': 1, // about 55 min, 1,614 words, 9 answers
  'bts-whats-my-name': 1, // about 50 min, 2,162 words, 13 answers (12 short)
  'hh-who-took-the-files': 1, // about 65 min, 3,192 words, 17 answers (16 short)
  'ush9-who-paid-for-it': 1, // about 39 min, 2,237 words, 7 answers (6 short)
  'ush9-who-paid-for-it-part-two': 1, // about 33 min, 1,995 words, 5 answers (4 short)
  'ush9-l016-the-one-that-passed': 1, // about 55 min, 4,072 words, 5 answers
  'ush9-l016b-they-said-no': 1, // about 58 min, 4,477 words, 5 answers
  'ush9-s01-the-margin': 1, // about 61 min, 4,409 words, 6 answers
  'hh-s01-the-desk-it-stopped-at': 1, // about 58 min, 3,964 words, 6 answers
  'bts-s01-the-death-harvest': 1, // about 63 min, 4,662 words, 6 answers
  'bts-s02-the-entry-list': 1, // about 43 min, 3,436 words, 3 answers
  'hh-s02-the-first-englishman': 1, // about 54 min, 4,465 words, 4 answers
  'ush9-s03-the-last-morning': 1, // about 32 min, 1,869 words, 3 answers
  'ush9-l012-loaded-with-dynamite': 1, // about 34 min, 2,050 words, 3 answers
  'ush9-s04-the-weavers-son': 1, // about 41 min, 2,591 words, 4 answers
  'ush9-l014-unions': 1, // about 50 min, 3,315 words, 5 answers
  'ush9-l015-who-showed-up': 2, // about 72 min, 6,570 words, 5 answers
  'bts-l03-not-in-the-room': 1, // about 51 min, 2,807 words, 6 answers
  'hh-l06-two-sources': 1, // about 51 min, 2,863 words, 6 answers
  'ush9-l018-the-debt-didnt-move': 1, // about 53 min, 3,176 words, 6 answers
  'hh-l03-week-roswell-became-roswell': 1, // about 24 min, 2,345 words, loads in parts
  'ush9-the-other-half': 1, // about 35 min, 1,592 words, 4 answers
  'ush9-the-paper-trail': 1, // about 44 min, 1,452 words, 6 answers (Dec 17 2026: grown to a full period)
  'ush9-the-jungle': 1, // about 44 min, 1,529 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-follow-the-money': 1, // about 43 min, 1,424 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-room-1018a': 1, // about 43 min, 1,308 words, 6 answers (Dec 17 2026: grown to a full period)
  'hh-burn-the-files': 1, // about 42 min, 1,259 words, 6 answers (Dec 17 2026: grown to a full period)
  'bts-the-scouting-report': 1, // about 43 min, 1,332 words, 6 answers (Dec 17 2026: grown to a full period)
  'bts-the-bargain': 1, // about 41 min, 1,010 words, 6 answers (Dec 17 2026: grown to a full period)
  'bts-who-lost-when-robinson-won': 1, // about 42 min, 1,184 words, 6 answers (Dec 17 2026: grown to a full period)
  'ush9-wwii-1940': 1, // about 42 min, 1,170 words, 6 answers; its own lesson (Dec 20 2026 split)
  'ush9-wwii-1940-part-two': 1, // about 46 min, 1,270 words, 7 answers; its own lesson
  'bts-final-review': 2, // about 70 min, 4,600 words, 9 answers, 10 practice questions
  'bts-final-exam': 1, // about 50 min, 1,500 words, 11 answers with about 565 words of writing
  'hh-case-file': 3, // three day exam project: 32 answers, research time, presentations on a fourth day
  'bts-the-olympiad': 2, // about 68 min: seven era readings, seven responses and evidence interactives
};
