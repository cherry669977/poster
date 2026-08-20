import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("build emits the deployable worker entrypoint", async () => {
  await access(new URL("../dist/server/index.js", import.meta.url));
});

test("ships the finished poster studio instead of starter content", async () => {
  const [page, layout, hosting] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"),
  ]);

  assert.match(page, /<h1>活动海报工作台<\/h1>/);
  assert.match(page, /电子屏导出4K画质/);
  assert.match(layout, /title:\s*"活动海报工作台"/);
  assert.doesNotMatch(page, /SkeletonPreview|codex-preview/);
  assert.doesNotMatch(layout, /Starter Project|codex-preview/);

  const hostingConfig = JSON.parse(hosting);
  assert.equal(hostingConfig.d1, "DB");
  assert.match(hostingConfig.project_id, /^appgprj_/);
});

test("builds a GitHub Pages entrypoint with repository-relative assets", async () => {
  const [html, localApi] = await Promise.all([
    readFile(new URL("../pages-dist/index.html", import.meta.url), "utf8"),
    readFile(new URL("../github-pages/local-api.ts", import.meta.url), "utf8"),
  ]);

  assert.match(html, /\/poster\/assets\//);
  assert.match(html, /\/poster\/favicon\.svg/);
  assert.match(localApi, /localStorage/);
  assert.match(localApi, /\/api\/schedule/);
  assert.match(localApi, /\/api\/templates/);
});
