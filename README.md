# 活动海报工作台

面向运营人员的在线活动海报制作工具，可录入月度活动、切换或新增海报模板，并导出 A3 打印版和电子屏图片。

## 在线访问

[打开 GitHub Pages 版活动海报工作台](https://cherry669977.github.io/poster/)

GitHub Pages 版会将活动与模板数据保存在当前浏览器中，无需服务器或独立域名。

## 本地开发

需要 Node.js `>=22.13.0`。

```bash
npm ci
npm run dev
```

## 验证

```bash
npm test
```

该命令会生成 vinext/Cloudflare Worker 构建与 GitHub Pages 静态构建，并运行日历布局和发布产物测试。

## 部署说明

- GitHub Pages 静态版由 `.github/workflows/pages.yml` 在 `main` 分支更新时自动发布。
- `npm run build:pages` 会在本地生成 `pages-dist` 发布目录。
- 项目的 Sites/Cloudflare Worker 版本保留服务端接口和 D1 数据库能力。
