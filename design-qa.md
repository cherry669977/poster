# Design QA

## Evidence

- Source visual truth:
  - `C:\Users\32236\AppData\Local\Temp\codex-clipboard-6236a773-f425-432c-82e7-2027e2452d46.png` (three activities, 634 × 374 px)
  - `C:\Users\32236\AppData\Local\Temp\codex-clipboard-f19f7437-9e4d-4e7d-bd6d-a948750b55c1.png` (four activities, 499 × 296 px)
- Browser-rendered implementation:
  - `D:\USERs\Desktop\活动安排表\.codex-tmp\qa-final-full.png` (full application, 1265 × 712 px)
  - `D:\USERs\Desktop\活动安排表\.codex-tmp\qa-export-size-full.png` (poster rendered at 1600 × 900 CSS px)
  - `D:\USERs\Desktop\活动安排表\.codex-tmp\qa-three-comparison.png`
  - `D:\USERs\Desktop\活动安排表\.codex-tmp\qa-four-comparison.png`
- Browser viewport: 1280 × 720 CSS px.
- Focused card CSS size: 255.16 × 150.90 px.
- Focused card screenshot: 252 × 149 px because the in-app capture was 1265 × 712 for a 1280 × 720 viewport.
- Density normalization:
  - Three-activity implementation crop was scaled to 634 px wide and compared on a 634 × 374 canvas.
  - Four-activity implementation crop was scaled to 499 px wide and compared on a 499 × 296 canvas.
- State:
  - Classic blue poster theme.
  - Three activities in one day and four activities in another day.
  - Excel import state verified with `8月.xlsx`: 2026-08, 31 days, 68 activities.

## Full-view comparison evidence

The source visuals are focused card crops rather than a full application screen. The full browser capture was therefore used to verify that the new Excel import panel fits the existing editor hierarchy and that the populated poster remains readable without changing the surrounding product layout. No full-screen source target was available for a broader fidelity comparison.

## Focused comparison evidence

- Three activities: the post-fix card matches the reference hierarchy with a prominent date, bold time, regular-weight activity type, and a larger colored activity-name tag. All three items fit without overflow.
- Four activities: the post-fix card preserves the reference two-column arrangement. Time and activity type occupy two compact lines; the activity-name tag follows immediately without the former empty line. All four items fit without overflow.

## Findings

- No actionable P0, P1, or P2 findings remain.
- Fonts and typography: date hierarchy is preserved; three-activity export uses 16 px body text, 18.4 px time text, and 14.08 px tags; four-activity export uses 12.48 px body text, 13.73 px time text, and 11 px tags.
- Spacing and layout rhythm: the three-item layout uses a compact vertical stack; the four-item layout uses two equal columns and two equal rows. Browser measurements show `scrollHeight === clientHeight` for both card modes.
- Colors and visual tokens: existing orange date, navy copy, and red/green/blue category colors are preserved.
- Image quality and asset fidelity: no new raster or substitute visual assets were introduced; comparison captures use the real rendered poster.
- Copy and content: QA fixture content differs from the reference examples intentionally, while the information structure is the same.

## Comparison history

1. Earlier three-activity state: activity text was visibly too small. The hidden line-box spacing was removed, export-scale typography was increased, and group spacing was rebalanced.
2. Earlier four-activity state: the activity type and colored activity-name tag were separated by excess vertical space, and both were too small. Each item was changed to a compact flex column, text sizes were increased, and the two-column grid gaps were tightened.
3. Post-fix evidence: the focused comparison images show the revised hierarchy and spacing; browser measurements confirm no card overflow at the 1600 × 900 export size.

## Primary interactions tested

- Selected the Excel import control and uploaded the provided `.xlsx` file through the browser file chooser.
- Verified automatic month change to 2026-08.
- Verified 68 imported activities and a final calendar day of 31.
- Verified three-item and four-item card rendering after import.
- Triggered JPG generation and received the success state.
- Checked browser console errors: none.

## Follow-up polish

- P3: the live editor preview intentionally stays more compact than the exported poster because it shares the screen with the editor; exported JPG/PDF typography is enlarged at poster widths of 900 px and above.

final result: passed
