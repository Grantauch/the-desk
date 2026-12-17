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
  'ush9-self-evident': 2, // the set: Part One here about 44 min (2,033 words, 5 answers) plus Part Two
  'ush9-self-evident-part-two': 1, // about 52 min, 2,706 words, 6 answers; sold inside ush9-self-evident
  'ush9-government-of-laws': 2, // the set: Part One here about 48 min (2,144 words, 6 answers) plus Part Two
  'ush9-government-of-laws-part-two': 1, // about 45 min, 2,208 words, 5 answers; sold inside ush9-government-of-laws
  'ush9-who-gets-a-say': 2, // about 73 min, 3,733 words, 10 answers
  'ush9-double-security': 2, // about 73 min, 3,807 words, 10 answers
  'ush9-the-paper-wall': 2, // about 73 min, 4,972 words, 8 answers
  'ush9-semester-review': 1, // about 45 min, 2,600 words, 6 answers
  'ush9-after-the-handshake': 2, // about 68 min, 4,166 words, 8 answers
  'ush9-hold-the-line': 2, // the set: Part One here about 42 min (2,456 words, 4 answers) plus Part Two
  'ush9-hold-the-line-part-two': 1, // about 46 min, 2,427 words, 5 answers; sold inside ush9-hold-the-line
  'ush9-the-map-moved': 2, // the set: Part One here about 45 min (2,250 words, 5 answers) plus Part Two
  'ush9-the-map-moved-part-two': 1, // about 45 min, 2,289 words, 5 answers; sold inside ush9-the-map-moved
  'ush9-there-ought-to-be-a-law': 2, // the set: Part One here about 55 min (3,731 words, 5 answers) plus Part Two
  'ush9-there-ought-to-be-a-law-part-two': 1, // about 50 min, 3,024 words, 5 answers; sold inside ush9-there-ought-to-be-a-law
  'ush9-whose-job': 1, // about 65 min, 3,820 words, 8 answers
  'ush9-nobody-turn-me-around': 2, // the set: Part One here about 47 min (2,583 words, 5 answers) plus Part Two
  'ush9-nobody-turn-me-around-part-two': 1, // about 45 min, 2,842 words, 4 answers; sold inside ush9-nobody-turn-me-around
  'ush9-the-wall-comes-down': 2, // about 75 min, 4,706 words, 9 answers
  'ush9-rust-and-chrome': 2, // the set: Part One here about 50 min (3,063 words, 5 answers) plus Part Two
  'ush9-rust-and-chrome-part-two': 1, // about 40 min, 2,166 words, 4 answers; sold inside ush9-rust-and-chrome
  'ush9-lone-superpower': 2, // the set: Part One here about 52 min (3,361 words, 5 answers) plus Part Two
  'ush9-lone-superpower-part-two': 1, // about 48 min, 3,369 words, 4 answers; sold inside ush9-lone-superpower
  'ush9-everything-after': 2, // the set: Part One here about 55 min (3,718 words, 5 answers) plus Part Two
  'ush9-everything-after-part-two': 1, // about 56 min, 3,873 words, 5 answers; sold inside ush9-everything-after
  'ush9-choosing-sides': 2, // the set: Part One here about 53 min (3,469 words, 5 answers) plus Part Two
  'ush9-choosing-sides-part-two': 1, // about 53 min, 3,389 words, 5 answers; sold inside ush9-choosing-sides
  'ush9-old-enough': 2, // the set: Part One here about 54 min (2,974 words, 6 answers) plus Part Two
  'ush9-old-enough-part-two': 1, // about 42 min, 2,368 words, 4 answers; sold inside ush9-old-enough
  'ush9-living-room-war': 2, // the set: Part One here about 45 min (2,198 words, 5 answers) plus Part Two
  'ush9-living-room-war-part-two': 1, // about 52 min, 2,692 words, 6 answers; sold inside ush9-living-room-war
  'ush9-the-reflecting-pool': 2, // about 66 min, 3,975 words, 8 answers
  'ush9-help-wanted': 2, // about 72 min, 4,248 words, 9 answers
  'ush9-same-cloth': 2, // the set: Part One here about 43 min (2,583 words, 4 answers) plus Part Two
  'ush9-same-cloth-part-two': 1, // about 47 min, 2,478 words, 5 answers; sold inside ush9-same-cloth
  'ush9-two-societies': 2, // the set: Part One here about 55 min (3,715 words, 5 answers) plus Part Two
  'ush9-two-societies-part-two': 1, // about 37 min, 1,654 words, 4 answers; sold inside ush9-two-societies
  'ush9-who-has-standing': 2, // the set: Part One here about 54 min (3,661 words, 5 answers) plus Part Two
  'ush9-who-has-standing-part-two': 1, // about 48 min, 3,370 words, 4 answers; sold inside ush9-who-has-standing
  'ush9-the-fine-print': 2, // the set: Part One here about 48 min (2,717 words, 5 answers) plus Part Two
  'ush9-the-fine-print-part-two': 1, // about 45 min, 3,452 words, 3 answers; sold inside ush9-the-fine-print
  'ush9-seventy-two-years': 2, // the set: Part One here about 50 min (3,014 words, 5 answers) plus Part Two
  'ush9-seventy-two-years-part-two': 1, // about 47 min, 2,507 words, 5 answers; sold inside ush9-seventy-two-years
  'ush9-over-here': 2, // the set: Part One here about 45 min (2,286 words, 5 answers) plus Part Two
  'ush9-over-here-part-two': 1, // about 53 min, 2,803 words, 6 answers; sold inside ush9-over-here
  'ush9-harlem-sound-1': 2, // about 70 min, 2,763 words, 11 answers
  'ush9-harlem-sound-2': 2, // about 70 min, 2,726 words, 11 answers
  'ush9-wwii-1943': 2, // about 69 min, 3,722 words, 9 answers
  'ush9-wwii-1941-infamy': 2, // about 80 min, 2,969 words, 13 answers
  'ush9-wwii-1939': 3, // about 129 min, 3,754 words, 24 answers
  'ush9-wwii-1942-turning-tides': 2, // about 83 min, 3,382 words, 13 answers
  'ush9-1938-the-storm-gathers': 2, // about 104 min, 2,995 words, 19 answers
  'ush9-the-piece-of-paper': 1, // about 33 min, 756 words, 5 answers
  'ush9-wwii-1944-great-crusade': 2, // about 77 min, 3,778 words, 11 answers
  'curriculum-when-america-broke': 3, // the set of three pages: Part One here about 54 min (1,178 words, 9 answers)
  'curriculum-when-america-broke-part-two': 1, // about 49 min, 997 words, 8 answers; sold inside curriculum-when-america-broke
  'curriculum-when-america-broke-part-three': 1, // about 45 min, 980 words, 7 answers; sold inside curriculum-when-america-broke
  'curriculum-america-on-the-brink': 1, // about 62 min, 2,767 words, 9 answers
  'curriculum-alphabet-soup': 1, // text drawn by script, set by hand
  'curriculum-great-depression-chronicle': 2, // text drawn by script, set by hand
  'curriculum-the-price-of-peace': 1, // about 38 min, 2,076 words, 4 answers
  'curriculum-the-world-on-the-table': 1, // about 33 min, 3,098 words, 1 answer
  'curriculum-the-kingfish': 1, // text drawn by script, set by hand
  'curriculum-wall-street-1929': 2, // text drawn by script, set by hand
  'curriculum-roaring-twenties-chronicle': 2, // text drawn by script, set by hand
  'curriculum-america-at-a-crossroads': 2, // text drawn by script, set by hand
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
  'ush9-bytesize-why-they-fought': 0.5, // about 29 min, 798 words, 4 answers
  'bts-bytesize-number-81': 0.5, // about 32 min, 1,161 words, 4 answers
  'hh-they-couldnt-stop': 1, // about 37 min, 1,914 words, 4 answers
  'bts-23-months': 1, // about 43 min, 2,208 words, 5 answers
  'bts-bytesize-who-let-him-back': 0.5, // about 38 min, 1,541 words, 5 answers
  'hh-down-the-rabbit-hole': 1, // about 38 min, 2,696 words, 3 answers
  'hh-bytesize-habbakuk': 0.5, // about 28 min, 1,172 words, 3 answers
  'hh-bytesize-philadelphia-experiment': 0.5, // about 28 min, 1,169 words, 3 answers
  'hh-bytesize-project-pigeon': 0.5, // about 29 min, 1,385 words, 3 answers
  'hh-bytesize-iceworm': 0.5, // about 30 min, 1,519 words, 3 answers
  'hh-bytesize-acoustic-kitty': 0.5, // about 29 min, 1,349 words, 3 answers
  'hh-bytesize-bat-bombs': 0.5, // about 29 min, 1,332 words, 3 answers
  'hh-bytesize-stargate': 0.5, // about 29 min, 1,282 words, 3 answers
  'hh-bytesize-ghost-army': 0.5, // about 29 min, 1,372 words, 3 answers
  'hh-bytesize-mincemeat': 0.5, // about 29 min, 1,313 words, 3 answers
  'hh-bytesize-the-thing': 0.5, // about 28 min, 1,257 words, 3 answers
  'hh-bytesize-sea-spray': 0.5, // about 28 min, 1,214 words, 3 answers
  'hh-bytesize-moon-hoax': 0.5, // about 29 min, 1,286 words, 3 answers
  'hh-bytesize-glomar': 1, // about 45 min, 1,968 words, 6 answers
  'ush9-bytesize-the-line-that-wouldnt-move': 0.5, // about 31 min, 1,687 words, 3 answers
  'ush9-bytesize-thirty-seven-days': 1, // about 41 min, 3,180 words, 3 answers
  'ush9-bytesize-marne': 0.5, // about 40 min, 2,325 words, 4 answers
  'bts-bytesize-zero-points': 0.5, // about 36 min, 1,185 words, 5 answers
  'bts-bytesize-the-girlfriend': 0.5, // about 36 min, 1,251 words, 5 answers
  'bts-bytesize-weights-in-the-fish': 0.5, // about 35 min, 1,053 words, 5 answers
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
  'hh-fermi-paradox': 2, // the set: Part One here about 40 min (1,540 words, 3 answers, one video) plus Part Two
  'hh-fermi-paradox-part-two': 1, // about 40 min, 1,773 words, 3 answers, one video; sold inside hh-fermi-paradox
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
  'ush9-the-paper-trail': 1, // about 32 min, 1,221 words, 4 answers
  'ush9-the-jungle': 1, // about 33 min, 1,304 words, 4 answers
  'hh-follow-the-money': 1, // about 32 min, 1,181 words, 4 answers
  'hh-room-1018a': 1, // about 31 min, 1,080 words, 4 answers
  'hh-burn-the-files': 1, // about 31 min, 1,023 words, 4 answers
  'bts-the-scouting-report': 1, // about 31 min, 1,108 words, 4 answers
  'bts-the-bargain': 1, // about 29 min, 788 words, 4 answers
  'bts-who-lost-when-robinson-won': 1, // about 30 min, 952 words, 4 answers
  'ush9-wwii-1940': 2, // about 72 min, 1,768 words, 13 answers
  'bts-final-review': 2, // about 70 min, 4,600 words, 9 answers, 10 practice questions
  'bts-final-exam': 1, // about 50 min, 1,500 words, 11 answers with about 565 words of writing
  'hh-case-file': 3, // three day exam project: 32 answers, research time, presentations on a fourth day
  'bts-the-olympiad': 2, // about 68 min: seven era readings, seven responses and evidence interactives
};
