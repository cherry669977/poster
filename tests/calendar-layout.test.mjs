import assert from "node:assert/strict";
import test from "node:test";

import { buildPosterRowsForDays } from "../app/calendar-layout.ts";
import { validateTemplateCalendar } from "../app/excel-import.ts";

const expectedLayouts = new Map([
  [28, { lengths: [6, 6, 6, 6, 4], columns: [6, 6, 6, 6, 6] }],
  [29, { lengths: [6, 6, 6, 6, 5], columns: [6, 6, 6, 6, 6] }],
  [30, { lengths: [6, 6, 6, 6, 6], columns: [6, 6, 6, 6, 6] }],
  [31, { lengths: [6, 6, 6, 6, 7], columns: [6, 6, 6, 6, 7] }],
]);

for (const [daysInMonth, expected] of expectedLayouts) {
  test(`${daysInMonth} 天月份使用正确的展示卡片网格`, () => {
    const rows = buildPosterRowsForDays(daysInMonth);
    assert.deepEqual(rows.map((row) => row.days.length), expected.lengths);
    assert.deepEqual(rows.map((row) => row.columns), expected.columns);
    assert.deepEqual(rows.flatMap((row) => row.days),
      Array.from({ length: daysInMonth }, (_, index) => index + 1));
  });
}

test("导入模板必须与当前编辑月份及完整天数一致", () => {
  const februaryDates = Array.from({ length: 28 }, (_, index) => ({
    month: 2,
    day: index + 1,
  }));
  assert.deepEqual(validateTemplateCalendar(februaryDates, "2026-02"), {
    month: "2026-02",
    monthNumber: 2,
    daysInMonth: 28,
  });
  assert.throws(
    () => validateTemplateCalendar(februaryDates.slice(0, 27), "2026-02"),
    /完整包含 1 日至 28 日/,
  );
  assert.throws(
    () => validateTemplateCalendar(februaryDates, "2026-04"),
    /当前编辑的是 4 月，上传模板是 2 月/,
  );
});
