# 活动海报工作台

面向运营人员的在线活动海报制作工具，可录入月度活动、切换或新增海报模板，并导出 A3 打印版和电子屏图片。

## 在线访问

[打开活动海报工作台](https://tangzhen-poster-studio.snowy-scout-7985.chatgpt.site)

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

该命令会生成 vinext/Cloudflare Worker 构建，并运行日历布局与发布产物测试。

## 部署说明

项目包含服务端接口和 D1 数据库，完整版本由 Sites/Cloudflare Worker 承载；GitHub 用于保存源码与持续验证。GitHub Pages 仅支持静态站点，无法直接运行本项目的数据库功能。
