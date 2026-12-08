# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
A solo UX researcher or product designer running moderated usability sessions. During a session they sit at a laptop beside a video call or a test device, watching a participant work through tasks, and write notes while also moderating. Teammates sometimes take notes too and send them over afterward.

## Product Purpose
Thinkaloud Kit is a free note-taker for moderated usability tests. The researcher sets up a task script, takes timestamped, tagged notes live, and turns them into a rainbow sheet (findings × participants) and a short research brief. Success: a researcher finishes the last session with synthesis mostly done, without touching a spreadsheet.

## Positioning
- Private: participant data never leaves the researcher's own browser. No account, no upload, no server.
- Fast in the live moment: keyboard-first capture (1–5 picks a tag, Enter saves, the time stamps itself) that keeps up with a session.
- Free forever: no paid tier, no trial.
Real alternatives are Optimal Workshop's Reframer, Dovetail and Condens, and the free rainbow-spreadsheet template most researchers use.

## Operating Context
Used during live moderated sessions of 30–60 minutes, usually 5–8 per study, often in a split window next to Zoom or Meet. Synthesis happens right after the sessions or at the end of the study. Output goes out as CSV, a Markdown brief or a JSON backup. Notes from several observers are merged by exchanging JSON files.

## Capabilities and Constraints
- Views: Home, Create (test and tasks), Ready (participant, options), Session (one task open at a time), Done (summary and SUS), Review (one task open, notes into findings).
- Notes are plain text; a note starting with a quotation mark is a quote. Task outcomes: pass, struggle, fail, skipped.
- Storage: IndexedDB with a localStorage mirror; backup, restore and merge use JSON files.
- Stack: Vite + React + TypeScript, plain CSS. Static hosting.
- Not included: Word or PDF reports, more than one test open at a time, live sync.

## Brand Commitments
- Name: "Thinkaloud Kit". (It was "fieldnote" during development; storage keys keep that prefix.)
- Calm, never loud: the interface sits next to a live session and must not pull attention from the participant.
- Outcome colors: green for passed, amber for struggled, red for failed, violet for quotes. Never colour alone.
- Never use Inter.

## Evidence on Hand
- The sample study "Campus Transit Study" is synthetic demo data. No real users, testimonials or usage numbers exist yet, so none should be claimed.

## Product Principles
1. The participant gets the researcher's attention; the tool takes as little of it as possible.
2. Privacy is structural, not a setting.
3. One thing open at a time. Finished steps fold to a line.
4. Synthesis should build up during the sessions, not come after them.

## Accessibility & Inclusion
WCAG 2.2 AA. Everything must be usable by keyboard. Tag meaning is never shown by color alone.
