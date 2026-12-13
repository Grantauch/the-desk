# StoryHub Gold Standard v2

## Quality floor, not a template

StoryHub repeats research discipline, narrative control, source transparency, accessibility, performance, and QA. It does not repeat L014's navy palette, industrial motifs, sticky-image rhythm, two-door comparison, typography, controls, or section compositions by default.

The guiding line is:

> Repeat the production discipline. Reinvent the experience.

## Story DNA

Before asset generation or visible HTML/CSS work, define:

- tone
- palette
- typography
- texture
- shape language
- motion grammar
- interaction signature
- density rhythm
- archival behavior
- ending language

The identity should arise from the subject and the approved visual evidence.

## Asset-first art direction

Images create the historical world. HTML carries information. Scrolling can carry time. Motion can carry causation, scale, direction, pressure, or change. Interaction should carry understanding.

Prefer source-first stylization when a strong photograph, portrait, engraving, building, machine, street, map, artifact, document, newspaper, battlefield, or other authentic visual source exists. Preserve factual structure and reinterpret the surface. When no reliable source exists, use a clearly interpretive reconstruction rather than fake archival evidence.

## Named-person visual anchor

When a main narrative section materially introduces or discusses a named historical person, provide a reliable visual identity anchor while students are learning the name whenever a likeness exists.

Preference order:

1. period photograph
2. period engraving/drawing
3. source-derived stylization
4. later reliable portrait
5. clearly identified interpretive reconstruction when no reliable likeness survives

## Asset-to-interface translation

The HTML should feel born from the approved asset set. Before final CSS/interaction design, translate the images into the interface:

- sample palette from the assets
- let edge treatment and texture influence boundaries and controls
- choose typography that belongs beside the artwork
- let spacing follow each scene's composition rather than a universal grid
- use safe zones as intentional layout territory
- make controls look native to the story world
- solve image/HTML transitions as art-direction problems

The target is to erase the seam between artwork and interface.

## Motion grammar

Ask: **What should move in this story, and what historical idea does that movement teach?**

Possible motion families include expansion, geography, accumulation, compression, collision, stoppage, fragmentation, branching, replacement, and reveal. They are vocabulary, not a checklist. A familiar motion can return when its function and art direction genuinely belong to the new story.

## Interaction value

An interaction earns its place when changing it changes what a student can understand, compare, notice, predict, or remember.

For every interaction answer:

1. What historical idea does it teach?
2. What does the student change or choose?
3. What meaningful information, comparison, consequence, or feedback appears?
4. Would static text communicate the idea just as well?
5. Does the visual form belong to this StoryHub's identity?

A control that only animates or decorates is unfinished. Improve strong interaction ideas instead of deleting them just because they are flashy.

## Creative pressure tests

Prefer questions over blanket visual prohibitions:

- Does this composition belong to this historical moment, or is it merely convenient?
- Does this interaction teach something static text cannot teach as well?
- Does this treatment serve the story, or merely make it look expensive?
- If a familiar mechanic returns, has it been re-authored for this lesson?
- Does the interface look born from the assets?

Hard prohibitions are most useful for factual accuracy, privacy, accessibility, safety, broken responsive behavior, and proven technical failure modes.

## Class length

A StoryHub is built to fill one class period, about 55 minutes of student work. In practice that means roughly 3,000 words of reading and five or six written answers of 150 words or less, along with the interactives, images and Turn In the rest of this standard requires.

When the material needs more room, the hub is built as a Two Period StoryHub on purpose. It gets a natural stopping point near the middle, where a student can close the tab and pick up the next day from autosave. Two periods holds about 6,000 words and nine to eleven written answers. Anything longer is planned as a documentary or a project from the start.

ByteSize hubs fill half a period, about 1,300 words with three to five answers.

Length still follows the content. A thin topic makes a short one period hub, and nothing is padded to reach a word count. What changes is that every hub declares its length before it ships: add its line to `src/data/storyhub-class-periods.ts` with the measured minutes. The Lesson Press labels and prices every product from that number, and the store build stops on a hub that has none.

After classes use a hub, the Turn In reading map (seconds each section was on screen while the student was active, and how far down the page they got) replaces the estimate.

## Technical floor

- student-readable without the teacher present
- semantic HTML and visible focus states
- keyboard and touch operable
- reduced-motion meaning preserved
- no core information dependent on hover
- responsive from small Chromebook windows through Promethean display
- natural scrolling; no scroll-jacking
- optimized public image derivatives
- transparent sources/corrections
- smooth enough for school Chromebooks

## Reference implementation

USH9 L014 — Unions & Collective Bargaining is Reference Implementation 001. It proves the medium and the process. It is not the visible template for future StoryHubs.