type StoredSchedule = {
  activities: unknown[];
  config: Record<string, unknown> | null;
};

type StoredTemplate = {
  id: string;
  name: string;
  note: string;
  palette: Record<string, string>;
  custom: true;
};

const schedulePrefix = "poster-studio.schedule.";
const templatesKey = "poster-studio.templates";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function readBody(input: RequestInfo | URL, init?: RequestInit) {
  if (typeof init?.body === "string") return JSON.parse(init.body);
  if (input instanceof Request) return input.clone().json();
  return {};
}

function makeTemplateId() {
  return `custom-${crypto.randomUUID()}`;
}

export function installLocalApi() {
  const nativeFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : null;
    const signal = init?.signal ?? request?.signal;
    if (signal?.aborted) {
      throw new DOMException("The operation was aborted", "AbortError");
    }

    const value =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    const url = new URL(value, window.location.origin);
    const method = (init?.method ?? request?.method ?? "GET").toUpperCase();

    if (url.pathname.endsWith("/api/schedule")) {
      if (method === "GET") {
        const month = url.searchParams.get("month");
        if (!month) return json({ error: "月份格式不正确" }, 400);
        return json(
          readJson<StoredSchedule>(`${schedulePrefix}${month}`, {
            activities: [],
            config: null,
          }),
        );
      }

      if (method === "PUT") {
        const payload = (await readBody(input, init)) as {
          month?: string;
          activities?: unknown[];
          config?: Record<string, unknown>;
        };
        if (!payload.month) return json({ error: "月份格式不正确" }, 400);
        const stored: StoredSchedule = {
          activities: payload.activities ?? [],
          config: payload.config ?? null,
        };
        localStorage.setItem(`${schedulePrefix}${payload.month}`, JSON.stringify(stored));
        return json({
          ok: true,
          count: stored.activities.length,
          updatedAt: Date.now(),
        });
      }
    }

    if (url.pathname.endsWith("/api/templates")) {
      const templates = readJson<StoredTemplate[]>(templatesKey, []);

      if (method === "GET") return json({ templates });

      if (method === "POST") {
        const payload = (await readBody(input, init)) as {
          name?: string;
          note?: string;
          palette?: Record<string, string>;
        };
        const name = payload.name?.trim().slice(0, 30);
        if (!name) return json({ error: "请填写模板名称" }, 400);
        const template: StoredTemplate = {
          id: makeTemplateId(),
          name,
          note: payload.note?.trim().slice(0, 50) || "自定义模板",
          palette: payload.palette ?? {},
          custom: true,
        };
        localStorage.setItem(templatesKey, JSON.stringify([...templates, template]));
        return json({ template }, 201);
      }

      if (method === "DELETE") {
        const id = url.searchParams.get("id");
        const next = templates.filter((template) => template.id !== id);
        if (next.length === templates.length) {
          return json({ error: "模板不存在或已删除" }, 404);
        }
        localStorage.setItem(templatesKey, JSON.stringify(next));
        return json({ ok: true });
      }
    }

    return nativeFetch(input, init);
  };
}
