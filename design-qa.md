# Design QA

## Evidence

- Source visual truth:
  - `C:\Users\ADMINI~1\AppData\Local\Temp\codex-clipboard-4254daa5-d91e-4bf1-8929-a98263700c8e.png` (246 × 76 px): saved/activity-count status to remove.
  - `C:\Users\ADMINI~1\AppData\Local\Temp\codex-clipboard-3a10af6e-55a0-4862-b73d-d1e034819713.png` (560 × 54 px): explanatory subtitle to remove.
  - `C:\Users\ADMINI~1\AppData\Local\Temp\codex-clipboard-9629c604-7bb7-42a5-ab28-be8cde658e7d.png` (298 × 58 px): yellow station eyebrow to remove.
- Browser-rendered implementation:
  - `qa/topbar-compact-full.png` (1265 × 712 px capture at a 1280 × 720 CSS viewport).
  - `qa/topbar-compact-focused.png` (1265 × 57 px focused header crop).
- Combined comparison input: `qa/comparison-topbar-compact.png` (1265 × 145 px).
- State: default desktop editor after initial data loading.

## Full-view comparison evidence

The full browser capture confirms the workspace now begins directly beneath a compact header, returning 38 CSS pixels of vertical space to the editor and preview without changing their horizontal proportions.

## Focused comparison evidence

The combined image places all three removed source snippets above the revised header. None of those text elements remain. The implementation retains only the product title on the left and the existing primary save action on the right.

## Findings

- No actionable P0, P1, or P2 findings remain.
- Fonts and typography: the remaining title uses a compact 22 px display size; the removed eyebrow, subtitle, and status text no longer contribute competing hierarchy.
- Spacing and layout rhythm: measured header height is exactly 58 CSS px versus the former 96 CSS px, a 40% reduction. Padding is 9 px vertically and 30 px horizontally.
- Colors and visual tokens: the existing navy header gradient and yellow primary action are preserved.
- Image quality and asset fidelity: no new imagery or substitute assets were introduced.
- Copy and content: only “活动海报工作台” and “保存本月” remain in the header, matching the requested scope.

## Comparison history

1. Initial implementation used a 58 px minimum height, but the original save-button padding forced the measured header to 64 px (33% reduction).
2. The header-specific save-button padding was tightened from 11 px to 8 px vertically.
3. Post-fix browser evidence measures the header at 58 px, confirming the requested 40% reduction.

## Primary interactions tested

- Initial loading completes with the save action present and available.
- The save action retains its loading/disabled behavior; only the separate status text display was removed.
- Browser console errors checked: none.

## Follow-up polish

- No P3 follow-up is required for this scoped change.

## Date-filtered activity editor pass

### Evidence

- Source visual truth: `C:\Users\32236\AppData\Local\Temp\codex-clipboard-ef18b27e-4ba8-447d-9734-4df5836692d0.png` (555 × 576 px).
- Browser-rendered implementation:
  - `D:\USERs\Desktop\活动安排表\.codex-tmp\qa-date-filter-viewport.png` (970 × 986 px).
  - `D:\USERs\Desktop\活动安排表\.codex-tmp\qa-date-filter-region.png` (389 × 537 px).
  - `D:\USERs\Desktop\活动安排表\.codex-tmp\qa-date-filter-comparison.png` (1000 × 580 px; source left, implementation right).
- Browser viewport: 970 × 986 CSS px at device pixel ratio 1.25. The implementation region was captured at its native 389 × 537 screenshot size; both sides were normalized to 576 px high only for the side-by-side comparison.
- State: six activities exist in July, the draft date is 2026-07-03, and only the three activities on that date are rendered in the editor list.

### Full-view comparison evidence

The full viewport confirms that the selected date remains in the existing “新增活动” form and the filtered list remains directly beneath that form without changing the editor or poster layout.

### Focused comparison evidence

The side-by-side comparison confirms that the existing card structure, navy date block, editable title/time/category/type fields, copy action, delete action, borders, radii, and vertical rhythm are preserved. The requested heading is now `2026/07/03的活动`, while the implementation intentionally retains the app's narrower 390 px editor width.

### Findings

- No actionable P0, P1, or P2 findings remain.
- Fonts and typography: the dynamic full-date heading uses the existing section-heading hierarchy; card labels and controls retain the established weights, sizes, line heights, and truncation behavior.
- Spacing and layout rhythm: three filtered cards fit in the activity section without overlap or clipping; existing gaps, padding, radii, and action alignment are preserved.
- Colors and visual tokens: navy date blocks, neutral control backgrounds, blue copy links, and red delete links match the source and existing product tokens.
- Image quality and asset fidelity: no image assets are involved in this editor region; the comparison uses the real browser-rendered controls rather than approximations.
- Copy and content: “本月活动” is replaced with the selected full date plus “的活动”; the empty state now refers to “该日期” rather than the whole month.

### Comparison history

1. Initial implementation filtered the rows and generated the dynamic heading correctly.
2. Browser interaction exposed that programmatic/manual date entry can defer the controlled update until focus leaves the native date control. A blur synchronization handler was added.
3. Post-fix browser evidence shows the form date at 2026-07-03, the heading at `2026/07/03的活动`, three visible cards, and six total monthly activities.

### Primary interactions tested

- Changed the date from 2026-07-01 to 2026-07-03 and moved focus out of the date control.
- Verified the heading changed to `2026/07/03的活动`.
- Verified the monthly total remained six while only three matching-date cards were shown.
- Verified a date with multiple activities preserves editable rows and existing copy/delete controls.
- Checked browser console errors: none.

### Follow-up polish

- No remaining P3 items for this scoped change.

final result: passed
