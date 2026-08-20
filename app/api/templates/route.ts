import { env } from "cloudflare:workers";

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

const paletteKeys: Array<keyof ThemePalette> = [
  "posterBg",
  "cellBg",
  "cellBorder",
  "titleColor",
  "headerColor",
  "headerAccent",
  "bodyInk",
  "mutedInk",
];

const defaults: ThemePalette = {
  posterBg: "#152063",
  cellBg: "#ffffff",
  cellBorder: "#152063",
  titleColor: "#f59a00",
  headerColor: "#ffffff",
  headerAccent: "#fff100",
  bodyInk: "#14205b",
  mutedInk: "#4e587d",
};

async function ensureTable(db: D1Database) {
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS poster_templates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '自定义模板',
        palette TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )
    `)
    .run();
}

function normalizePalette(value: Partial<ThemePalette> | undefined): ThemePalette {
  const result = { ...defaults };
  paletteKeys.forEach((key) => {
    const color = value?.[key];
    if (color && /^#[0-9a-fA-F]{6}$/.test(color)) result[key] = color;
  });
  result.cellBorder = result.posterBg;
  result.headerColor = value?.headerColor ?? defaults.headerColor;
  return result;
}

export async function GET() {
  try {
    const db = env.DB;
    await ensureTable(db);
    const result = await db
      .prepare(
        `SELECT id, name, note, palette
        FROM poster_templates ORDER BY created_at, id`,
      )
      .all<{ id: string; name: string; note: string; palette: string }>();

    return Response.json({
      templates: result.results.map((row) => ({
        id: row.id,
        name: row.name,
        note: row.note,
        palette: JSON.parse(row.palette),
        custom: true,
      })),
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "读取模板失败" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as {
      name?: string;
      note?: string;
      palette?: Partial<ThemePalette>;
    };
    const name = payload.name?.trim().slice(0, 30);
    if (!name) {
      return Response.json({ error: "请填写模板名称" }, { status: 400 });
    }

    const id = `custom-${crypto.randomUUID()}`;
    const palette = normalizePalette(payload.palette);
    const template = {
      id,
      name,
      note: payload.note?.trim().slice(0, 50) || "自定义模板",
      palette,
      custom: true,
    };

    const db = env.DB;
    await ensureTable(db);
    await db
      .prepare(
        `INSERT INTO poster_templates (id, name, note, palette, created_at)
        VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(id, template.name, template.note, JSON.stringify(palette), Date.now())
      .run();

    return Response.json({ template }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "新增模板失败" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const id = new URL(request.url).searchParams.get("id");
    if (!id?.startsWith("custom-") || id.length > 80) {
      return Response.json({ error: "只能删除自定义模板" }, { status: 400 });
    }

    const db = env.DB;
    await ensureTable(db);
    const result = await db
      .prepare("DELETE FROM poster_templates WHERE id = ?")
      .bind(id)
      .run();

    if (!result.meta.changes) {
      return Response.json({ error: "模板不存在或已删除" }, { status: 404 });
    }
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "删除模板失败" },
      { status: 500 },
    );
  }
}
