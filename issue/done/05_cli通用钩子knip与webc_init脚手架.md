# 05 CLI 通用钩子、knip 与 webc init 脚手架

## 目标

把工程规范与提交钩子沉淀到 `@webc.site/cli`，`bun i` 后自动生效，并提供 `webc init` 脚手架。

## 设计要点

- 新增 `webc hook install` 与 `webc hook pre-commit`（串联 `bun fmt --staged`、样式非 px 检查、SVG 压缩、`webc link --check`、`knip`、`codegraph sync`、项目自定义 `tool/pre-commit.js`）
- 新增 `webc gen` 命令手动刷新 `site/.gen/`
- `webc` 仓库接入 `knip` 并切换到 `webc hook`，零告警
- 新增 `webc init [dir]`：支持 `--local`、`--name`、`--url`、`--theme`、`--pages`，生成工程配置、`.githooks`、`i18n.nt`、`AGENTS.md`、`skill/` 与按需选配的页面骨架

## 验收

- `webc` 执行 `bunx knip` 零告警
- `test/init.test.js` 在临时目录初始化并成功执行 `webc site` 构建

## 验收记录

- 迁移 `styleUnit.js`、`svgStage.js` 至 `webc/pkg/cli/src/lib/`，新增 `webc hook install`、`webc hook pre-commit`、`webc gen`、`webc init [dir]`；`svgo` 加入 `pkg/cli/package.json` 依赖
- 清理 `misc/git-hooks-install.js`、`misc/pre-commit.js`、`misc/style-unit-check.js`、`misc/svgStage.js`，更新 `test/styleUnit.test.js`、`test/svgStage.test.js`
- `webc` 接入 `knip@6.58.0` 并切换至 `webc hook pre-commit`；`bun run check` 零告警
- 新增 `webc/test/init.test.js` 验证外部目录初始化、软连接与完整 SSG 构建通过
