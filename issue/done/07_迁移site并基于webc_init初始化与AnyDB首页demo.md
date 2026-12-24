# 07 迁移 site 并基于 webc init 初始化与 AnyDB.run 首页 demo

## 目标

把现有 `site` 备份到 `/tmp/site`，用 `webc init --local ../webc` 全新初始化后再按需迁回资产与 git 历史，完成 AnyDB.run 配色与首页 demo。

## 设计要点

- 迁回 `.git`、`res/`、`profile/`、`issue/`、`tool/`（删旧 `tool/githook/`，保留 `res/src -> res/minify` 到 `tool/pre-commit.js`）
- 依据 `res/src/logo.svg`（`#0EA5E9` 到 `#2563EB`）编写 `site/site/style/theme.styl` 与私有 `site/ui/Logo/`
- 参考 `webc` 首页风格做首页 demo，附带最小博客与关于中文占位，不含组件列表页与组件搜索
- 用 `i18n-site -t en` 生成英文译文，验证中英双语链路

## 验收

- `bun i` 自动配置 `.githooks`，`bun run link --check` 通过，`bunx knip` 零告警
- `bun run build` 产出 `dist/`，`bun dev` 在 `http://127.0.0.1:3000` 可正常访问

## 验收记录

- 原目录已备份至 `/tmp/site`，通过 `webc init --local ../webc --name AnyDB.run --url https://anydb.run --theme "#2563EB" --pages home,blog,about` 全新初始化并迁回 `.git`、`res/`、`profile/`、`issue/`、`tool/`（删旧 `tool/githook/`，新增 `tool/pre-commit.js`）
- `bun i` 成功解析 `link:../webc/pkg/*` + `overrides`，`prepare` 自动设置 `core.hooksPath` 为 `.githooks`
- `bun run link` 创建 45 个相对路径软连接至 `ext/webc/`，`bun run link --check` 通过
- 完成 `site/style/theme.styl`（`#0EA5E9` 到 `#2563EB`）、私有组件 `ui/Logo/`、参考 `webc` 风格的首页 demo 与最小博客/关于中文占位
- `i18n-site -t en` 4/4 成功翻译英文
- `bun run check`（`knip`）零告警，`bun run build` 产出 `dist/site/page`（总 gzip 62.2 kB）
- `bun dev --port 3100` 实测 `/`、`/zh`、`/en`、`/zh/blog`、`/zh/blog/hello`、`/en/blog/hello`、`/zh/about`、`/en/about` 均返回 HTTP 200，`/no-such-page` 返回 HTTP 404，标题为 `AnyDB.run`
