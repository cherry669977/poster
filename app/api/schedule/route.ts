import { env } from "cloudflare:workers";

type ActivityPayload = {
  id: string;
  date: string;
  startTime: string;
  endTime?: string;
  location?: string;
  title: string;
  category: string;
};

type ConfigPayload = {
  theme?: string;
  stationName?: string;
  subtitle?: string;
};

async function ensureTables(db: D1Database) {
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS activities (
        id TEXT PRIMARY KEY,
        month TEXT NOT NULL,
        activity_date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL DEFAULT '',
        location TEXT NOT NULL DEFAULT '',
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `),
    db.prepare(`
      CREATE INDEX IF NOT EXISTS activities_month_date_idx
      ON activities (month, activity_date, start_time)
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS month_settings (
        month TEXT PRIMARY KEY,
        theme TEXT NOT NULL DEFAULT 'classic',
        station_name TEXT NOT NULL DEFAULT '家在唐镇',
        subtitle TEXT NOT NULL DEFAULT '乐唐党群服务站 · 给生活加点 TANG~',
        updated_at INTEGER NOT NULL
      )
    `),
  ]);
}

function validMonth(value: string | null): value is string {
  return Boolean(value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value));
}

function normalizeActivity(value: ActivityPayload, month: string): ActivityPayload {
  if (
    !value.id ||
    !value.title?.trim() ||
    !value.date?.startsWith(`${month}-`) ||
    !/^\d{2}:\d{2}$/.test(value.startTime)
  ) {
    throw new Error("活动数据不完整");
  }

  return {
    id: String(value.id),
    date: value.date,
    startTime: value.startTime,
    endTime: value.endTime ?? "",
    location: value.location?.trim() ?? "",
    title: value.title.trim(),
    category: ["政治类", "治理类", "服务类"].includes(value.category)
      ? value.category
      : "服务类",
  };
}

export async function GET(request: Request) {
  try {
    const month = new URL(request.url).searchParams.get("month");
    if (!validMonth(month)) {
      return Response.json({ error: "月份格式不正确" }, { status: 400 });
    }

    const db = env.DB;
    await ensureTables(db);
    const [activityResult, setting] = await Promise.all([
      db
        .prepare(
          `SELECT id, activity_date AS date, start_time AS startTime,
          end_time AS endTime, location, title, category
          FROM activities
          WHERE month = ?
          ORDER BY activity_date, start_time, id`,
        )
        .bind(month)
        .all(),
      db
        .prepare(
          `SELECT theme, station_name AS stationName, subtitle
          FROM month_settings WHERE month = ?`,
        )
        .bind(month)
        .first(),
    ]);

    return Response.json({
      activities: activityResult.results,
      config: setting ?? null,
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "读取失败" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const payload = (await request.json()) as {
      month?: string;
      activities?: ActivityPayload[];
      config?: ConfigPayload;
    };
    if (!validMonth(payload.month ?? null)) {
      return Response.json({ error: "月份格式不正确" }, { status: 400 });
    }

    const month = payload.month;
    const activities = (payload.activities ?? []).map((activity) =>
      normalizeActivity(activity, month),
    );
    const config = payload.config ?? {};
    const now = Date.now();
    const db = env.DB;
    await ensureTables(db);

    const statements = [
      db.prepare("DELETE FROM activities WHERE month = ?").bind(month),
      ...activities.map((activity) =>
        db
          .prepare(
            `INSERT INTO activities
            (id, month, activity_date, start_time, end_time, location, title, category, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            activity.id,
            month,
            activity.date,
            activity.startTime,
            activity.endTime,
            activity.location,
            activity.title,
            activity.category,
            now,
          ),
      ),
      db
        .prepare(
          `INSERT INTO month_settings
          (month, theme, station_name, subtitle, updated_at)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(month) DO UPDATE SET
            theme = excluded.theme,
            station_name = excluded.station_name,
            subtitle = excluded.subtitle,
            updated_at = excluded.updated_at`,
        )
        .bind(
          month,
          config.theme?.trim().slice(0, 80) || "classic",
          config.stationName?.trim() || "家在唐镇",
          config.subtitle?.trim() || "乐唐党群服务站 · 给生活加点 TANG~",
          now,
        ),
    ];

    await db.batch(statements);
    return Response.json({ ok: true, count: activities.length, updatedAt: now });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "保存失败" },
      { status: 500 },
    );
  }
}
