"use client";

import {
  type ChangeEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ArrowsInIcon } from "@phosphor-icons/react/ArrowsIn";
import { ArrowsOutIcon } from "@phosphor-icons/react/ArrowsOut";
import { CalendarBlankIcon } from "@phosphor-icons/react/CalendarBlank";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/MagnifyingGlass";
import { TrashIcon } from "@phosphor-icons/react/Trash";
import { UploadSimpleIcon } from "@phosphor-icons/react/UploadSimple";
import { buildPosterRowsForDays } from "./calendar-layout";
import { daysInCalendarMonth, parseActivityWorkbook } from "./excel-import";

type Category = "政治类" | "治理类" | "服务类";
type OutputFormat = "screen" | "a3";

type Activity = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  title: string;
  category: Category;
};

type ActivityDraft = Omit<Activity, "category"> & {
  category: Category | "";
};

type ScheduleConfig = {
  theme: string;
  stationName: string;
  subtitle: string;
};

type ThemePalette = {
  posterBg: string;
  cellBg: string;
  cellBorder: string;
  titleColor: string;
  headerColor: string;
  headerAccent: string;
  bodyInk: string;
  mutedInk: string;
};

type PosterTheme = {
  id: string;
  name: string;
  note: string;
  palette: ThemePalette;
  custom?: boolean;
};

const categories: Array<{ id: Category; color: string }> = [
  { id: "政治类", color: "#ef2929" },
  { id: "治理类", color: "#39a91b" },
  { id: "服务类", color: "#5d8fc8" },
];

const activityTypes = ["社区学校", "便民市集", "健康咨询室", "法律咨询室"];

const chineseMonthNames = [
  "一月",
  "二月",
  "三月",
  "四月",
  "五月",
  "六月",
  "七月",
  "八月",
  "九月",
  "十月",
  "十一月",
  "十二月",
];

const builtInThemes: PosterTheme[] = [
  {
    id: "classic",
    name: "经典蓝",
    note: "延续现有海报风格",
    palette: {
      posterBg: "#152063",
      cellBg: "#ffffff",
      cellBorder: "#152063",
      titleColor: "#f59a00",
      headerColor: "#ffffff",
      headerAccent: "#fff100",
      bodyInk: "#14205b",
      mutedInk: "#4e587d",
    },
  },
  {
    id: "civic",
    name: "清新政务",
    note: "明亮、清晰、现代",
    palette: {
      posterBg: "#e9f1ee",
      cellBg: "#ffffff",
      cellBorder: "#0c7167",
      titleColor: "#bd7f17",
      headerColor: "#123f43",
      headerAccent: "#0c7167",
      bodyInk: "#183f43",
      mutedInk: "#4b696a",
    },
  },
  {
    id: "festival",
    name: "节庆红",
    note: "适合节日和重点活动",
    palette: {
      posterBg: "#941b23",
      cellBg: "#fffaf0",
      cellBorder: "#941b23",
      titleColor: "#b21d28",
      headerColor: "#fff8df",
      headerAccent: "#ffd866",
      bodyInk: "#541c22",
      mutedInk: "#7d5052",
    },
  },
];

const defaultConfig: ScheduleConfig = {
  theme: "classic",
  stationName: "家在唐镇",
  subtitle: "乐唐党群服务站 · 给生活加点 TANG~",
};

function localMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function makeActivity(_month: string): ActivityDraft {
  return {
    id: newId(),
    date: "",
    startTime: "",
    endTime: "",
    location: "",
    title: "",
    category: "",
  };
}

function monthParts(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return { year, monthNumber };
}

function formatChineseMonth(month: string) {
  const { year, monthNumber } = monthParts(month);
  return `${year}年${monthNumber}月`;
}

function dayLabel(month: string, day: number) {
  const { year, monthNumber } = monthParts(month);
  return ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][
    new Date(year, monthNumber - 1, day).getDay()
  ];
}

function dateKey(month: string, day: number) {
  return `${month}-${String(day).padStart(2, "0")}`;
}

function sortActivities(rows: Activity[]) {
  return [...rows].sort((a, b) =>
    `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`),
  );
}

export default function Home() {
  const [month, setMonth] = useState(localMonth);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [config, setConfig] = useState<ScheduleConfig>(defaultConfig);
  const [customThemes, setCustomThemes] = useState<PosterTheme[]>([]);
  const [showThemeBuilder, setShowThemeBuilder] = useState(false);
  const [themeDraft, setThemeDraft] = useState<PosterTheme>({
    id: "",
    name: "我的新模板",
    note: "自定义配色",
    palette: { ...builtInThemes[0].palette },
    custom: true,
  });
  const [draft, setDraft] = useState<ActivityDraft>(() => makeActivity(localMonth()));
  const [format, setFormat] = useState<OutputFormat>("screen");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [activityQuery, setActivityQuery] = useState("");
  const [activityDay, setActivityDay] = useState("");
  const [monthPickerYear, setMonthPickerYear] = useState(
    () => monthParts(localMonth()).year,
  );
  const [, setMessage] = useState("正在读取本月活动…");
  const posterRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const monthPickerRef = useRef<HTMLDivElement>(null);
  const themes = useMemo(() => [...builtInThemes, ...customThemes], [customThemes]);
  const selectedTheme =
    themes.find((theme) => theme.id === config.theme) ?? builtInThemes[0];

  const daysInCurrentMonth = useMemo(() => {
    const { year, monthNumber } = monthParts(month);
    return daysInCalendarMonth(year, monthNumber);
  }, [month]);
  const posterRows = useMemo(
    () => buildPosterRowsForDays(daysInCurrentMonth),
    [daysInCurrentMonth],
  );
  const grouped = useMemo(() => {
    const map = new Map<string, Activity[]>();
    sortActivities(activities).forEach((activity) => {
      const rows = map.get(activity.date) ?? [];
      rows.push(activity);
      map.set(activity.date, rows);
    });
    return map;
  }, [activities]);
  const activityDates = useMemo(
    () => [...new Set(sortActivities(activities).map((activity) => activity.date))],
    [activities],
  );
  const filteredActivities = useMemo(() => {
    const query = activityQuery.trim().toLowerCase();
    const { monthNumber } = monthParts(month);

    return sortActivities(activities).filter((activity) => {
      if (activityDay && activity.date !== activityDay) return false;
      if (!query) return true;

      const day = Number(activity.date.slice(-2));
      const searchableText = [
        activity.date,
        `${monthNumber}月${day}日`,
        `${day}日`,
        dayLabel(month, day),
        activity.startTime,
        activity.endTime,
        activity.location,
        activity.title,
        activity.category,
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [activities, activityDay, activityQuery, month]);

  useEffect(() => {
    const syncFullscreenState = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", syncFullscreenState);
    syncFullscreenState();
    return () => document.removeEventListener("fullscreenchange", syncFullscreenState);
  }, []);

  useEffect(() => {
    if (!monthPickerOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!monthPickerRef.current?.contains(event.target as Node)) {
        setMonthPickerOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMonthPickerOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [monthPickerOpen]);

  useEffect(() => {
    const controller = new AbortController();
    setActivityQuery("");
    setActivityDay("");
    setLoading(true);
    setMessage("正在读取本月活动…");
    Promise.all([
      fetch(`/api/schedule?month=${encodeURIComponent(month)}`, {
        signal: controller.signal,
      }),
      fetch("/api/templates", { signal: controller.signal }),
    ])
      .then(async ([scheduleResponse, templateResponse]) => {
        const payload = await scheduleResponse.json();
        const templatePayload = await templateResponse.json();
        if (!scheduleResponse.ok) throw new Error(payload.error ?? "读取失败");
        if (templateResponse.ok) setCustomThemes(templatePayload.templates ?? []);
        setActivities(payload.activities ?? []);
        setConfig({ ...defaultConfig, ...(payload.config ?? {}) });
        setDraft(makeActivity(month));
        setMessage(payload.activities?.length ? "已同步线上数据" : "本月还没有活动");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setMessage("暂时无法连接，请稍后重试");
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [month]);

  function updateDraft<K extends keyof ActivityDraft>(
    key: K,
    value: ActivityDraft[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function addActivity() {
    if (!draft.date) {
      setMessage("请选择日期");
      return;
    }
    if (!draft.startTime) {
      setMessage("请选择开始时间");
      return;
    }
    if (!draft.endTime) {
      setMessage("请选择结束时间");
      return;
    }
    if (!draft.title.trim()) {
      setMessage("请先填写活动名称");
      return;
    }
    if (!draft.location) {
      setMessage("请选择活动类型");
      return;
    }
    if (!draft.category) {
      setMessage("请选择活动类别");
      return;
    }
    const nextActivity: Activity = {
      ...draft,
      title: draft.title.trim(),
      category: draft.category,
    };
    setActivities((rows) => sortActivities([...rows, nextActivity]));
    setDraft(makeActivity(month));
    setMessage("已加入列表，记得点击“保存本月”");
  }

  async function importExcel(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setMessage("Excel 文件不能超过 10 MB");
      return;
    }

    setImporting(true);
    setMessage(`正在读取 ${file.name}…`);
    try {
      const imported = parseActivityWorkbook(await file.arrayBuffer(), month);
      const importedActivities: Activity[] = imported.activities.map((activity) => ({
        ...activity,
        id: newId(),
        category: activity.category as Category,
      }));

      setActivities(sortActivities(importedActivities));
      setActivityQuery("");
      setActivityDay("");
      setDraft(makeActivity(month));
      setMessage(
        `已从 ${file.name} 导入 ${importedActivities.length} 项活动（${imported.daysInMonth} 天），确认后点击“保存本月”`,
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Excel 导入失败");
    } finally {
      setImporting(false);
    }
  }

  function updateActivity(id: string, patch: Partial<Activity>) {
    setActivities((rows) =>
      rows.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  }

  function duplicateActivity(activity: Activity) {
    setActivities((rows) =>
      sortActivities([...rows, { ...activity, id: newId() }]),
    );
    setMessage("已复制活动");
  }

  function clearAllActivities() {
    if (!activities.length) return;

    const confirmed = window.confirm(
      `确定清除${formatChineseMonth(month)}的全部 ${activities.length} 项活动吗？\n\n清除后需点击“保存本月”才会保存更改。`,
    );
    if (!confirmed) return;

    setActivities([]);
    setActivityQuery("");
    setActivityDay("");
    setMessage("已清除本月全部活动，点击“保存本月”后生效");
  }

  async function saveMonth() {
    setSaving(true);
    setMessage("正在保存…");
    try {
      const response = await fetch("/api/schedule", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ month, activities, config }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "保存失败");
      setMessage(`已保存 ${activities.length} 项活动`);
    } catch {
      setMessage("保存失败，请检查网络后重试");
    } finally {
      setSaving(false);
    }
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      setMessage("当前浏览器暂不支持全屏操作");
    }
  }

  function startThemeBuilder() {
    setThemeDraft({
      id: "",
      name: `${selectedTheme.name}副本`,
      note: "自定义模板",
      palette: { ...selectedTheme.palette },
      custom: true,
    });
    setShowThemeBuilder(true);
  }

  function updateThemeColor(key: keyof ThemePalette, value: string) {
    setThemeDraft((current) => ({
      ...current,
      palette: { ...current.palette, [key]: value },
    }));
  }

  async function createTemplate() {
    if (!themeDraft.name.trim()) {
      setMessage("请填写模板名称");
      return;
    }
    setMessage("正在新增模板…");
    try {
      const response = await fetch("/api/templates", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: themeDraft.name,
          note: themeDraft.note,
          palette: themeDraft.palette,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "新增失败");
      setCustomThemes((current) => [...current, payload.template]);
      setConfig((current) => ({ ...current, theme: payload.template.id }));
      setShowThemeBuilder(false);
      setMessage("新模板已保存，可用于所有月份");
    } catch {
      setMessage("新增模板失败，请稍后重试");
    }
  }

  async function deleteTemplate(theme: PosterTheme) {
    if (!theme.custom) return;
    const confirmed = window.confirm(
      `确定删除“${theme.name}”吗？已录入的活动不会受到影响。`,
    );
    if (!confirmed) return;

    setMessage("正在删除模板…");
    try {
      const response = await fetch(
        `/api/templates?id=${encodeURIComponent(theme.id)}`,
        { method: "DELETE" },
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "删除失败");
      setCustomThemes((current) => current.filter((item) => item.id !== theme.id));
      if (config.theme === theme.id) {
        setConfig((current) => ({ ...current, theme: "classic" }));
      }
      setMessage("模板已删除，活动数据不受影响");
    } catch {
      setMessage("删除模板失败，请稍后重试");
    }
  }

  async function renderPosterCanvas() {
    if (!posterRef.current) return;
    const { toSvg } = await import("html-to-image");
    const size =
      format === "a3"
        ? { width: 1414, height: 1000, outputWidth: 4961, outputHeight: 3508 }
        : { width: 1600, height: 900, outputWidth: 3840, outputHeight: 2160 };
    const exportHost = document.createElement("div");
    const exportPoster = posterRef.current.cloneNode(true) as HTMLDivElement;
    Object.assign(exportHost.style, {
      position: "fixed",
      left: "-100000px",
      top: "0",
      width: `${size.width}px`,
      height: `${size.height}px`,
      overflow: "hidden",
      pointerEvents: "none",
      zIndex: "-1",
    });
    Object.assign(exportPoster.style, {
      width: `${size.width}px`,
      height: `${size.height}px`,
      maxWidth: "none",
      aspectRatio: "auto",
      boxShadow: "none",
    });
    exportHost.appendChild(exportPoster);
    document.body.appendChild(exportHost);

    let posterSvg: string;
    try {
      await document.fonts.ready;
      await Promise.all(
        Array.from(exportPoster.querySelectorAll("img")).map(
          (image) =>
            new Promise<void>((resolve, reject) => {
              if (image.complete && image.naturalWidth > 0) {
                resolve();
                return;
              }
              image.onload = () => resolve();
              image.onerror = () => reject(new Error("海报Logo加载失败"));
            }),
        ),
      );
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      const posterBounds = exportPoster.getBoundingClientRect();
      const calendarBounds = exportPoster
        .querySelector(".calendar-grid")
        ?.getBoundingClientRect();
      if (
        !calendarBounds ||
        calendarBounds.width < posterBounds.width * 0.94 ||
        calendarBounds.height < posterBounds.height * 0.78
      ) {
        throw new Error("海报内容未铺满导出画布");
      }
      posterSvg = await toSvg(exportPoster, {
        width: size.width,
        height: size.height,
        backgroundColor: selectedTheme.palette.posterBg,
        style: {
          width: `${size.width}px`,
          height: `${size.height}px`,
          maxWidth: "none",
          aspectRatio: "auto",
          boxShadow: "none",
        },
      });
    } finally {
      exportHost.remove();
    }

    const posterImage = new Image();
    posterImage.decoding = "sync";
    posterImage.src = posterSvg;
    await new Promise<void>((resolve, reject) => {
      posterImage.onload = () => resolve();
      posterImage.onerror = () => reject(new Error("无法读取高清海报"));
    });
    const outputCanvas = document.createElement("canvas");
    outputCanvas.width = size.outputWidth;
    outputCanvas.height = size.outputHeight;
    const context = outputCanvas.getContext("2d");
    if (!context) throw new Error("无法创建图片画布");
    context.fillStyle = selectedTheme.palette.posterBg;
    context.fillRect(0, 0, outputCanvas.width, outputCanvas.height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(
      posterImage,
      0,
      0,
      outputCanvas.width,
      outputCanvas.height,
    );
    return outputCanvas;
  }

  async function downloadImage() {
    setMessage("正在生成高清图片…");
    try {
      const outputCanvas = await renderPosterCanvas();
      if (!outputCanvas) return;
      const dataUrl = outputCanvas.toDataURL("image/jpeg", 0.98);
      const link = document.createElement("a");
      link.download = `${monthParts(month).monthNumber}月活动安排表-${format === "a3" ? "A3打印" : "电子屏"}.jpg`;
      link.href = dataUrl;
      link.click();
      setMessage("高清 JPG 已下载");
    } catch {
      setMessage("图片生成失败，请使用“打印 / PDF”导出");
    }
  }

  async function exportPdf() {
    setMessage("正在生成 PDF…");
    try {
      const [outputCanvas, { jsPDF }] = await Promise.all([
        renderPosterCanvas(),
        import("jspdf"),
      ]);
      if (!outputCanvas) return;
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: format === "a3" ? "a3" : [320, 180],
        compress: true,
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      pdf.addImage(
        outputCanvas.toDataURL("image/jpeg", 0.98),
        "JPEG",
        0,
        0,
        pageWidth,
        pageHeight,
        undefined,
        "NONE",
      );
      pdf.save(
        `${monthParts(month).monthNumber}月活动安排表-${format === "a3" ? "A3打印" : "电子屏"}.pdf`,
      );
      setMessage("PDF 已下载");
    } catch {
      setMessage("PDF 生成失败，请稍后重试");
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <h1>活动海报工作台</h1>
        <div className="save-block">
          <button className="primary-button" onClick={saveMonth} disabled={saving || loading}>
            {saving ? "保存中…" : "保存本月"}
          </button>
          <button
            type="button"
            className="fullscreen-button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "退出全屏" : "进入全屏"}
            aria-pressed={isFullscreen}
            title={isFullscreen ? "退出全屏" : "进入全屏"}
          >
            {isFullscreen ? (
              <ArrowsInIcon size={18} weight="bold" aria-hidden="true" />
            ) : (
              <ArrowsOutIcon size={18} weight="bold" aria-hidden="true" />
            )}
            <span>{isFullscreen ? "退出全屏" : "全屏"}</span>
          </button>
        </div>
      </header>

      <section className="workspace">
        <aside className="editor-panel">
          <div className="panel-section">
            <div className="section-heading">
              <div>
                <h2>海报样式</h2>
              </div>
              <button className="text-button" onClick={startThemeBuilder}>
                ＋ 新增模板
              </button>
            </div>
            <div className="theme-grid">
              {themes.map((theme) => (
                <div className="theme-card-wrap" key={theme.id}>
                  <button
                    className={`theme-card theme-card-${theme.id} ${
                      config.theme === theme.id ? "is-selected" : ""
                    }`}
                    onClick={() =>
                      setConfig((current) => ({ ...current, theme: theme.id }))
                    }
                  >
                    <span
                      className="theme-swatch"
                      style={{
                        background: `linear-gradient(135deg, ${theme.palette.posterBg} 0 48%, ${theme.palette.cellBg} 49% 78%, ${theme.palette.headerAccent} 79%)`,
                      }}
                    />
                    <strong>{theme.name}</strong>
                    <small>{theme.note}</small>
                  </button>
                  {theme.custom && (
                    <button
                      className="delete-theme"
                      onClick={() => deleteTemplate(theme)}
                      aria-label={`删除模板${theme.name}`}
                      title="删除模板"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
            {showThemeBuilder && (
              <div className="theme-builder">
                <div className="builder-title">
                  <strong>新增海报模板</strong>
                  <button onClick={() => setShowThemeBuilder(false)}>关闭</button>
                </div>
                <label>
                  <span>模板名称</span>
                  <input
                    value={themeDraft.name}
                    onChange={(event) =>
                      setThemeDraft((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                  />
                </label>
                <div className="color-grid">
                  {[
                    ["posterBg", "海报主色"],
                    ["cellBg", "日期卡片"],
                    ["headerAccent", "标题强调"],
                    ["titleColor", "日期颜色"],
                    ["bodyInk", "正文颜色"],
                    ["mutedInk", "辅助文字"],
                  ].map(([key, label]) => (
                    <label key={key}>
                      <span>{label}</span>
                      <input
                        type="color"
                        value={themeDraft.palette[key as keyof ThemePalette]}
                        onChange={(event) =>
                          updateThemeColor(key as keyof ThemePalette, event.target.value)
                        }
                      />
                    </label>
                  ))}
                </div>
                <button className="add-button" onClick={createTemplate}>
                  保存为新模板
                </button>
              </div>
            )}
          </div>

          <div className="panel-section month-section">
            <div className="month-field" ref={monthPickerRef}>
              <span className="month-field-label" id="month-picker-label">
                编辑月份
              </span>
              <button
                type="button"
                className="month-picker-trigger"
                aria-labelledby="month-picker-label month-picker-value"
                aria-haspopup="dialog"
                aria-expanded={monthPickerOpen}
                onClick={() => {
                  setMonthPickerYear(monthParts(month).year);
                  setMonthPickerOpen((open) => !open);
                }}
              >
                <span id="month-picker-value">{formatChineseMonth(month)}</span>
                <CalendarBlankIcon size={22} weight="bold" aria-hidden="true" />
              </button>

              {monthPickerOpen && (
                <div
                  className="month-picker-popover"
                  role="dialog"
                  aria-label="选择月份"
                >
                  <div className="month-picker-header">
                    <button
                      type="button"
                      className="month-picker-nav"
                      onClick={() => setMonthPickerYear((year) => year - 1)}
                      aria-label="上一年"
                    >
                      ‹
                    </button>
                    <strong>{monthPickerYear}年</strong>
                    <button
                      type="button"
                      className="month-picker-nav"
                      onClick={() => setMonthPickerYear((year) => year + 1)}
                      aria-label="下一年"
                    >
                      ›
                    </button>
                  </div>
                  <div className="month-picker-grid">
                    {chineseMonthNames.map((monthName, index) => {
                      const monthNumber = index + 1;
                      const monthValue = `${monthPickerYear}-${String(monthNumber).padStart(2, "0")}`;
                      const isSelected = monthValue === month;
                      return (
                        <button
                          type="button"
                          key={monthName}
                          className={isSelected ? "is-selected" : ""}
                          aria-pressed={isSelected}
                          onClick={() => {
                            setMonth(monthValue);
                            setMonthPickerOpen(false);
                          }}
                        >
                          {monthName}
                        </button>
                      );
                    })}
                  </div>
                  <p className="month-picker-hint">请选择要编辑的月份</p>
                </div>
              )}
            </div>
            <span className="count-pill">{activities.length} 项活动</span>
          </div>

          <div className="panel-section add-activity-section">
            <div className="section-heading">
              <div>
                <h2>新增活动</h2>
              </div>
              <input
                ref={importInputRef}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={importExcel}
                hidden
              />
              <button
                className="text-button import-button"
                type="button"
                onClick={() => importInputRef.current?.click()}
                disabled={importing || loading}
              >
                <UploadSimpleIcon aria-hidden="true" size={14} weight="bold" />
                {importing ? "正在导入…" : "导入 Excel"}
              </button>
            </div>
            <div className="form-grid">
              <label className="activity-date-field">
                <span>日期</span>
                <div className="blankable-input">
                  <input
                    type="date"
                    min={`${month}-01`}
                    max={`${month}-${String(daysInCurrentMonth).padStart(2, "0")}`}
                    value={draft.date}
                    onChange={(event) => updateDraft("date", event.target.value)}
                    required
                  />
                  {!draft.date && <span className="input-placeholder">选择日期</span>}
                </div>
              </label>
              <label className="activity-time-field">
                <span>开始时间</span>
                <div className="blankable-input">
                  <input
                    type="time"
                    value={draft.startTime}
                    onChange={(event) => updateDraft("startTime", event.target.value)}
                    required
                  />
                  {!draft.startTime && (
                    <span className="input-placeholder">选择开始时间</span>
                  )}
                </div>
              </label>
              <label className="activity-time-field">
                <span>结束时间</span>
                <div className="blankable-input">
                  <input
                    type="time"
                    value={draft.endTime}
                    onChange={(event) => updateDraft("endTime", event.target.value)}
                    required
                  />
                  {!draft.endTime && (
                    <span className="input-placeholder">选择结束时间</span>
                  )}
                </div>
              </label>
              <label className="activity-title-field">
                <span>活动名称</span>
                <input
                  value={draft.title}
                  placeholder="例如：红色影院《乱世三义》"
                  onChange={(event) => updateDraft("title", event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") addActivity();
                  }}
                />
              </label>
              <label className="activity-select-field">
                <span>活动类型</span>
                <select
                  className={!draft.location ? "select-placeholder" : undefined}
                  value={draft.location}
                  onChange={(event) => updateDraft("location", event.target.value)}
                  required
                >
                  <option value="" disabled>
                    选择活动类型
                  </option>
                  {activityTypes.map((activityType) => (
                    <option key={activityType}>{activityType}</option>
                  ))}
                </select>
              </label>
              <label className="activity-select-field">
                <span>活动类别</span>
                <select
                  className={!draft.category ? "select-placeholder" : undefined}
                  value={draft.category}
                  onChange={(event) => updateDraft("category", event.target.value as Category)}
                  required
                >
                  <option value="" disabled>
                    选择活动类别
                  </option>
                  {categories.map((category) => (
                    <option key={category.id}>{category.id}</option>
                  ))}
                </select>
              </label>
            </div>
            <button className="add-button" onClick={addActivity}>
              ＋ 加入活动列表
            </button>
          </div>

          <div className="panel-section activity-section">
            <div className="section-heading">
              <div>
                <h2>本月活动</h2>
                <p>搜索定位后可直接修改、复制或删除</p>
              </div>
              {!!activities.length && (
                <button
                  className="clear-activities-button"
                  type="button"
                  onClick={clearAllActivities}
                  disabled={saving || loading}
                >
                  <TrashIcon size={14} weight="bold" aria-hidden="true" />
                  清空全部
                </button>
              )}
            </div>
            {!!activities.length && (
              <>
                <div className="activity-tools">
                  <div className="activity-search">
                    <MagnifyingGlassIcon size={16} weight="bold" aria-hidden="true" />
                    <input
                      type="search"
                      aria-label="搜索本月活动"
                      placeholder="搜索日期、名称、时间或类型"
                      value={activityQuery}
                      onChange={(event) => setActivityQuery(event.target.value)}
                    />
                  </div>
                  <select
                    className="activity-day-filter"
                    aria-label="按日期筛选活动"
                    value={activityDay}
                    onChange={(event) => setActivityDay(event.target.value)}
                  >
                    <option value="">全部日期</option>
                    {activityDates.map((date) => {
                      const day = Number(date.slice(-2));
                      const count = activities.filter((activity) => activity.date === date).length;
                      return (
                        <option value={date} key={date}>
                          {day}日 {dayLabel(month, day)} · {count}项
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div className="activity-filter-status" aria-live="polite">
                  <span>
                    显示 {filteredActivities.length} / {activities.length} 项
                  </span>
                  {(activityQuery || activityDay) && (
                    <button
                      type="button"
                      onClick={() => {
                        setActivityQuery("");
                        setActivityDay("");
                      }}
                    >
                      清除筛选
                    </button>
                  )}
                </div>
              </>
            )}
            <div className="activity-list">
              {!activities.length && (
                <div className="empty-state">
                  <span>日</span>
                  <p>还没有活动，从上方添加第一项吧。</p>
                </div>
              )}
              {!!activities.length && !filteredActivities.length && (
                <div className="empty-state compact-empty-state">
                  <span>搜</span>
                  <p>没有找到匹配的活动，请换个关键词或日期。</p>
                  <button
                    type="button"
                    onClick={() => {
                      setActivityQuery("");
                      setActivityDay("");
                    }}
                  >
                    查看全部活动
                  </button>
                </div>
              )}
              {filteredActivities.map((activity) => (
                <article className="activity-row" key={activity.id}>
                  <div className="row-date">
                    <strong>{Number(activity.date.slice(-2))}</strong>
                    <span>{dayLabel(month, Number(activity.date.slice(-2)))}</span>
                  </div>
                  <div className="row-fields">
                    <input
                      className="row-title"
                      aria-label="活动名称"
                      value={activity.title}
                      onChange={(event) =>
                        updateActivity(activity.id, { title: event.target.value })
                      }
                    />
                    <div className="row-meta">
                      <input
                        type="time"
                        aria-label="开始时间"
                        value={activity.startTime}
                        onChange={(event) =>
                          updateActivity(activity.id, { startTime: event.target.value })
                        }
                      />
                      <span>—</span>
                      <input
                        type="time"
                        aria-label="结束时间"
                        value={activity.endTime}
                        onChange={(event) =>
                          updateActivity(activity.id, { endTime: event.target.value })
                        }
                      />
                      <select
                        aria-label="活动类别"
                        value={activity.category}
                        onChange={(event) =>
                          updateActivity(activity.id, {
                            category: event.target.value as Category,
                          })
                        }
                      >
                        {categories.map((category) => (
                          <option key={category.id}>{category.id}</option>
                        ))}
                      </select>
                    </div>
                    <select
                      className="row-location"
                      aria-label="活动类型"
                      value={activity.location}
                      onChange={(event) =>
                        updateActivity(activity.id, { location: event.target.value })
                      }
                    >
                      {!activityTypes.includes(activity.location) && (
                        <option>{activity.location}</option>
                      )}
                      {activityTypes.map((activityType) => (
                        <option key={activityType}>{activityType}</option>
                      ))}
                    </select>
                  </div>
                  <div className="row-actions">
                    <button onClick={() => duplicateActivity(activity)} aria-label="复制活动">
                      复制
                    </button>
                    <button
                      className="danger-link"
                      onClick={() =>
                        setActivities((rows) => rows.filter((row) => row.id !== activity.id))
                      }
                      aria-label="删除活动"
                    >
                      删除
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </aside>

        <section className="preview-panel">
          <div className="preview-toolbar">
            <div>
              <strong>实时预览</strong>
              <span>修改内容后立即更新</span>
            </div>
            <div className="toolbar-actions">
              <div className="segmented-control" aria-label="输出尺寸">
                <button
                  className={format === "screen" ? "active" : ""}
                  onClick={() => setFormat("screen")}
                >
                  电子屏 16:9
                </button>
                <button
                  className={format === "a3" ? "active" : ""}
                  onClick={() => setFormat("a3")}
                >
                  A3 打印
                </button>
              </div>
              <button className="secondary-button" onClick={downloadImage}>
                下载 JPG
              </button>
              <button className="secondary-button" onClick={exportPdf}>
                导出 PDF
              </button>
            </div>
          </div>

          <div className="preview-stage">
            <div
              ref={posterRef}
              className={`poster poster-${selectedTheme.id} poster-${format}`}
              data-print-format={format}
              style={
                {
                  "--poster-bg": selectedTheme.palette.posterBg,
                  "--cell-bg": selectedTheme.palette.cellBg,
                  "--cell-border": selectedTheme.palette.cellBorder,
                  "--title-color": selectedTheme.palette.titleColor,
                  "--header-color": selectedTheme.palette.headerColor,
                  "--header-accent": selectedTheme.palette.headerAccent,
                  "--body-ink": selectedTheme.palette.bodyInk,
                  "--muted-ink": selectedTheme.palette.mutedInk,
                } as React.CSSProperties
              }
            >
              <header className="poster-header">
                <div className="poster-brand">
                  <img
                    src="/tangzhen-logo.png"
                    alt="家在唐镇 乐唐党群服务站 给生活加点 TANG"
                    width="852"
                    height="130"
                  />
                </div>
                <h2>
                  <b>{monthParts(month).monthNumber}</b>月活动安排表
                </h2>
                <div className="poster-legend">
                  {categories.map((category) => (
                    <span key={category.id}>
                      <i style={{ background: category.color }} />
                      {category.id}
                    </span>
                  ))}
                </div>
              </header>

              <div className="calendar-grid">
                {posterRows.map((row, rowIndex) => (
                  <div
                    className="calendar-row"
                    key={`row-${rowIndex}`}
                    style={
                      {
                        "--columns": row.columns,
                      } as React.CSSProperties
                    }
                  >
                    {row.days.map((day) => {
                      const dayActivities = grouped.get(dateKey(month, day)) ?? [];
                      const activityCount = Math.min(dayActivities.length, 4);
                      return (
                        <article
                          className={`calendar-cell activity-count-${activityCount}`}
                          data-activity-count={dayActivities.length}
                          key={day}
                        >
                          <h3>
                            <strong>{String(day).padStart(2, "0")}</strong>
                            <span>/{dayLabel(month, day)}</span>
                          </h3>
                          <div className="day-activities">
                            {dayActivities.map((activity) => (
                              <div className="poster-activity" key={activity.id}>
                                <p>
                                  <i />
                                  <strong>
                                    {activity.startTime}
                                    {activity.endTime ? `–${activity.endTime}` : ""}
                                  </strong>
                                  {activity.location && <span>/ {activity.location}</span>}
                                </p>
                                <b
                                  className={`category-tag tag-${activity.category} ${
                                    [...activity.title].length > 12
                                      ? "title-long"
                                      : [...activity.title].length > 8
                                        ? "title-medium"
                                        : "title-short"
                                  }`}
                                  title={activity.title}
                                >
                                  {activity.title}
                                </b>
                              </div>
                            ))}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="preview-note">
            电子屏导出4K画质；A3导出300 DPI，JPG与PDF均包含完整海报背景。
          </p>
        </section>
      </section>
    </main>
  );
}
