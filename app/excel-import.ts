import { strFromU8, unzipSync } from "fflate";

export type ImportedCategory = "政治类" | "治理类" | "服务类";

export type ImportedActivity = {
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  title: string;
  category: ImportedCategory;
};

type ParsedCell = {
  row: number;
  column: number;
  raw: string;
  text: string;
  styleIndex: number;
  type: string;
};

export type MonthDay = {
  month: number;
  day: number;
};

export function daysInCalendarMonth(year: number, month: number) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error("月份无效");
  }
  return new Date(year, month, 0).getDate();
}

export function validateTemplateCalendar(
  templateDates: MonthDay[],
  selectedMonth: string,
) {
  const selectedMatch = selectedMonth.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  if (!selectedMatch) throw new Error("当前编辑月份无效");
  if (!templateDates.length) {
    throw new Error("未识别到“X月X日”的日期标题，请使用活动导入模板");
  }

  const year = Number(selectedMatch[1]);
  const monthNumber = Number(selectedMatch[2]);
  const importedMonth = templateDates[0].month;
  if (templateDates.some((date) => date.month !== importedMonth)) {
    throw new Error("一个 Excel 文件中只能导入同一个月份");
  }
  if (importedMonth !== monthNumber) {
    throw new Error(
      `当前编辑的是 ${monthNumber} 月，上传模板是 ${importedMonth} 月，请选择对应月份的模板`,
    );
  }

  const daysInMonth = daysInCalendarMonth(year, monthNumber);
  const importedDays = new Set(templateDates.map((date) => date.day));
  const missingDays = Array.from({ length: daysInMonth }, (_, index) => index + 1).filter(
    (day) => !importedDays.has(day),
  );
  const invalidDays = [...importedDays].filter((day) => day < 1 || day > daysInMonth);
  if (
    importedDays.size !== templateDates.length ||
    missingDays.length > 0 ||
    invalidDays.length > 0
  ) {
    throw new Error(
      `${monthNumber} 月共有 ${daysInMonth} 天，模板必须完整包含 1 日至 ${daysInMonth} 日`,
    );
  }

  return { month: selectedMonth, monthNumber, daysInMonth };
}

const RELATIONSHIP_NS =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

function xmlDocument(files: Record<string, Uint8Array>, filePath: string) {
  const content = files[filePath];
  if (!content) throw new Error(`Excel 文件缺少 ${filePath}`);
  const document = new DOMParser().parseFromString(strFromU8(content), "application/xml");
  if (document.querySelector("parsererror")) throw new Error("Excel 文件内容无法解析");
  return document;
}

function elementsByLocalName(root: Document | Element, name: string) {
  return Array.from(root.getElementsByTagNameNS("*", name));
}

function normalizeZipPath(basePath: string, target: string) {
  const parts = `${basePath}/${target}`.replaceAll("\\", "/").split("/");
  const normalized: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") normalized.pop();
    else normalized.push(part);
  }
  return normalized.join("/");
}

function firstWorksheetPath(files: Record<string, Uint8Array>) {
  const workbook = xmlDocument(files, "xl/workbook.xml");
  const firstSheet = elementsByLocalName(workbook, "sheet")[0];
  if (!firstSheet) throw new Error("Excel 中没有可导入的工作表");

  const relationId =
    firstSheet.getAttributeNS(RELATIONSHIP_NS, "id") ?? firstSheet.getAttribute("r:id");
  if (!relationId) throw new Error("Excel 工作表关系无效");

  const relationships = xmlDocument(files, "xl/_rels/workbook.xml.rels");
  const relationship = elementsByLocalName(relationships, "Relationship").find(
    (item) => item.getAttribute("Id") === relationId,
  );
  const target = relationship?.getAttribute("Target");
  if (!target) throw new Error("Excel 工作表路径无效");

  return target.startsWith("/")
    ? target.replace(/^\/+/, "")
    : normalizeZipPath("xl", target);
}

function sharedStrings(files: Record<string, Uint8Array>) {
  if (!files["xl/sharedStrings.xml"]) return [];
  const document = xmlDocument(files, "xl/sharedStrings.xml");
  return elementsByLocalName(document, "si").map((item) =>
    elementsByLocalName(item, "t")
      .map((text) => text.textContent ?? "")
      .join(""),
  );
}

function themeColors(files: Record<string, Uint8Array>) {
  const themePath = Object.keys(files).find((name) => /^xl\/theme\/theme\d+\.xml$/.test(name));
  if (!themePath) return [];
  const document = xmlDocument(files, themePath);
  const scheme = elementsByLocalName(document, "clrScheme")[0];
  if (!scheme) return [];

  return Array.from(scheme.children).map((item) => {
    const color = item.firstElementChild;
    return color?.getAttribute("val") ?? color?.getAttribute("lastClr") ?? "";
  });
}

function styleFillColors(files: Record<string, Uint8Array>) {
  if (!files["xl/styles.xml"]) return [];
  const document = xmlDocument(files, "xl/styles.xml");
  const theme = themeColors(files);
  const fillsElement = elementsByLocalName(document, "fills")[0];
  const cellXfsElement = elementsByLocalName(document, "cellXfs")[0];
  if (!fillsElement || !cellXfsElement) return [];

  const fills = Array.from(fillsElement.children).map((fill) => {
    const foreground = elementsByLocalName(fill, "fgColor")[0];
    if (!foreground) return "";
    const rgb = foreground.getAttribute("rgb");
    if (rgb) return rgb.slice(-6);
    const themeIndex = Number(foreground.getAttribute("theme"));
    return Number.isFinite(themeIndex) ? theme[themeIndex] ?? "" : "";
  });

  return Array.from(cellXfsElement.children).map((style) => {
    const fillId = Number(style.getAttribute("fillId") ?? 0);
    return fills[fillId] ?? "";
  });
}

function columnNumber(reference: string) {
  const letters = reference.match(/[A-Z]+/i)?.[0]?.toUpperCase() ?? "";
  return [...letters].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;
}

function parseCells(files: Record<string, Uint8Array>, worksheetPath: string) {
  const strings = sharedStrings(files);
  const document = xmlDocument(files, worksheetPath);
  const cells = new Map<string, ParsedCell>();

  for (const cell of elementsByLocalName(document, "c")) {
    const reference = cell.getAttribute("r") ?? "";
    const row = Number(reference.match(/\d+/)?.[0] ?? 0) - 1;
    const column = columnNumber(reference);
    if (row < 0 || column < 0) continue;

    const type = cell.getAttribute("t") ?? "n";
    const raw = elementsByLocalName(cell, "v")[0]?.textContent ?? "";
    let text = raw;
    if (type === "s") text = strings[Number(raw)] ?? "";
    if (type === "inlineStr") {
      text = elementsByLocalName(cell, "t")
        .map((item) => item.textContent ?? "")
        .join("");
    }
    if (type === "b") text = raw === "1" ? "TRUE" : "FALSE";

    cells.set(`${row}:${column}`, {
      row,
      column,
      raw,
      text: text.trim(),
      styleIndex: Number(cell.getAttribute("s") ?? 0),
      type,
    });
  }

  return cells;
}

function excelSerialMonthDay(serial: number, uses1904Dates: boolean): MonthDay | null {
  if (!Number.isFinite(serial) || serial < 1) return null;
  const base = uses1904Dates ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const date = new Date(base + Math.floor(serial) * 86_400_000);
  return { month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

function parseMonthDay(cell: ParsedCell, uses1904Dates: boolean): MonthDay | null {
  const textMatch = cell.text.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  if (textMatch) return { month: Number(textMatch[1]), day: Number(textMatch[2]) };

  if (cell.type === "d") {
    const date = new Date(cell.raw || cell.text);
    if (!Number.isNaN(date.getTime())) {
      return { month: date.getUTCMonth() + 1, day: date.getUTCDate() };
    }
  }

  const numeric = Number(cell.raw);
  return numeric > 20_000 ? excelSerialMonthDay(numeric, uses1904Dates) : null;
}

function parseTimeRange(cell: ParsedCell) {
  const normalized = cell.text.replace(/[–—－~～]/g, "-");
  const match = normalized.match(
    /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/,
  );
  if (!match) return null;

  const startHour = Number(match[1]);
  const startMinute = Number(match[2]);
  const endHour = Number(match[3]);
  const endMinute = Number(match[4]);
  if (
    startHour > 23 ||
    endHour > 23 ||
    startMinute > 59 ||
    endMinute > 59
  ) {
    return null;
  }

  return {
    startTime: `${String(startHour).padStart(2, "0")}:${String(startMinute).padStart(2, "0")}`,
    endTime: `${String(endHour).padStart(2, "0")}:${String(endMinute).padStart(2, "0")}`,
  };
}

function categoryFromColor(color: string, title: string): ImportedCategory {
  if (title.includes("红色影院")) return "政治类";
  if (!/^[0-9a-f]{6}$/i.test(color)) return "服务类";

  const red = Number.parseInt(color.slice(0, 2), 16);
  const green = Number.parseInt(color.slice(2, 4), 16);
  const blue = Number.parseInt(color.slice(4, 6), 16);
  if (red > green * 1.25 && red > blue * 1.25) return "政治类";
  if (green > red * 1.1 && green > blue * 1.1) return "治理类";
  return "服务类";
}

export function parseActivityWorkbook(buffer: ArrayBuffer, selectedMonth: string) {
  const files = unzipSync(new Uint8Array(buffer));
  const worksheetPath = firstWorksheetPath(files);
  const cells = parseCells(files, worksheetPath);
  const fills = styleFillColors(files);
  const workbook = xmlDocument(files, "xl/workbook.xml");
  const workbookProperties = elementsByLocalName(workbook, "workbookPr")[0];
  const uses1904Dates = workbookProperties?.getAttribute("date1904") === "1";

  const headers = [...cells.values()]
    .filter((cell) => cell.column % 2 === 0)
    .map((cell) => ({ cell, date: parseMonthDay(cell, uses1904Dates) }))
    .filter((item): item is { cell: ParsedCell; date: MonthDay } => Boolean(item.date))
    .sort((left, right) => left.cell.row - right.cell.row || left.cell.column - right.cell.column);

  const { month, monthNumber: importedMonth, daysInMonth } = validateTemplateCalendar(
    headers.map((header) => header.date),
    selectedMonth,
  );
  const headerRows = [...new Set(headers.map((header) => header.cell.row))];
  const activities: ImportedActivity[] = [];

  for (const header of headers) {
    if (header.date.day < 1 || header.date.day > daysInMonth) {
      throw new Error(`${importedMonth}月没有第 ${header.date.day} 天`);
    }

    const nextHeaderRow =
      headerRows.find((row) => row > header.cell.row) ??
      Math.max(...[...cells.values()].map((cell) => cell.row)) + 1;

    for (let row = header.cell.row + 1; row < nextHeaderRow; row += 2) {
      const timeCell = cells.get(`${row}:${header.cell.column}`);
      const locationCell = cells.get(`${row}:${header.cell.column + 1}`);
      const titleCell = cells.get(`${row + 1}:${header.cell.column}`);
      if (!timeCell?.text && !titleCell?.text) continue;

      if (!timeCell || !titleCell?.text) {
        throw new Error(`${importedMonth}月${header.date.day}日存在不完整的活动`);
      }
      const time = parseTimeRange(timeCell);
      if (!time) {
        throw new Error(
          `${importedMonth}月${header.date.day}日的时间“${timeCell.text}”格式不正确`,
        );
      }

      activities.push({
        date: `${month}-${String(header.date.day).padStart(2, "0")}`,
        startTime: time.startTime,
        endTime: time.endTime,
        location: locationCell?.text || "社区学校",
        title: titleCell.text,
        category: categoryFromColor(fills[titleCell.styleIndex] ?? "", titleCell.text),
      });
    }
  }

  const counts = new Map<number, number>();
  for (const activity of activities) {
    const day = Number(activity.date.slice(-2));
    const count = (counts.get(day) ?? 0) + 1;
    if (count > 4) throw new Error(`${importedMonth}月${day}日超过 4 项活动`);
    counts.set(day, count);
  }

  if (!activities.length) throw new Error("模板中没有可导入的活动");

  return { month, daysInMonth, activities };
}
