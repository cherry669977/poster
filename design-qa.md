# Design QA

## Evidence

- Source visual truth:
  - `C:\Users\ADMINI~1\AppData\Local\Temp\codex-clipboard-daa8dd3d-67f1-4a40-b6f2-543d4fa8706a.png` (28-day grid, 1164 × 578 px)
  - `C:\Users\ADMINI~1\AppData\Local\Temp\codex-clipboard-09d2f781-e866-48f3-9273-395c456bda23.png` (30-day grid, 1154 × 584 px)
  - `C:\Users\ADMINI~1\AppData\Local\Temp\codex-clipboard-cc3a8f4a-1a39-41ea-8a97-36b0e0c3bb60.png` (31-day grid, 1162 × 584 px)
- Browser-rendered implementation:
  - `qa/implementation-28.png` (2026-02)
  - `qa/implementation-30.png` (2026-06)
  - `qa/implementation-31.png` (2026-07)
- Side-by-side comparisons:
  - `qa/comparison-28.png`
  - `qa/comparison-30.png`
  - `qa/comparison-31.png`
- Browser viewport: 1800 × 1000 CSS px.
- State: empty classic-blue poster in 16:9 electronic-screen mode so the calendar topology is unobstructed.

## Full-view comparison evidence

Each supplied grid reference was placed beside the corresponding browser-rendered calendar and normalized to the reference dimensions. The comparisons cover the complete grid rather than a focused subsection because the requested fidelity surface is the row/column topology itself.

- 28 days: rows contain 6, 6, 6, 6, and 4 cards; the final two sixth-width slots remain navy.
- 30 days: five complete six-column rows.
- 31 days: the first four rows use six columns and the final row uses seven columns.

## Findings

- No actionable P0, P1, or P2 findings remain.
- Fonts and typography: orange day numbers and weekday labels retain the existing hierarchy and align consistently with the references.
- Spacing and layout rhythm: row heights, cell borders, and the partial/full final-row behavior match the three supplied layouts.
- Colors and visual tokens: the existing navy grid and orange date tokens are preserved.
- Image quality and asset fidelity: no substitute assets were introduced; all comparison images use the actual browser-rendered poster.
- Copy and content: weekday labels are generated from the selected calendar month, while the card count is generated from that month's real day count.

## Comparison history

1. Initial QA states confirmed the requested 28-, 30-, and 31-day topology against all three references.
2. A temporary month-preview hook was used only to capture equivalent visual states, then removed before the final build.
3. A fresh browser session loaded the final build at `2026-08`, rendered 31 cards as 6/6/6/6/7, and reported no console errors.

## Data and interaction verification

- Unit coverage verifies 28-, 29-, 30-, and 31-day row/card counts.
- Import validation requires the template month to equal the currently edited month.
- Import validation requires exactly one header for every real calendar day, rejecting missing, duplicate, extra, or wrong-month dates.
- The provided August workbook imports as 2026-08 with 31 days, 68 activities, and activity coverage on all 31 days.
- The same August workbook is rejected when the edited month is February.
- Production build completed successfully.

## Follow-up polish

- P3: reference and implementation captures have slightly different browser anti-aliasing and crop padding; these do not affect the calendar layout or exported poster.

final result: passed
