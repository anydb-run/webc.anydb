# 03 解耦 pkg/site 协议、数据驱动与自动生成胶水代码

## 目标

彻底消除 `webc/pkg/site` 对 `../../../site/*` 的反向耦合，撤销 `ui/Shell` 并修复样式层叠顺序，让重复胶水 JS 由 `@webc.site/site` 自动生成到 `site/.gen/`。

## 设计要点

- 撤销 `webc/ui/Shell/`（迁回 `webc/site/style/base.styl` 与 `webc/site/svg/rss.svg`）
- `ui/Lg/_.styl` 的 `:root` 等默认变量声明包入 `@layer base`，`entry.js` 把 `style:` 放在 `app.js` 之后导入
- 将 `proto.js`、`helper.js`、`data/{dev,prod,app,common,side}.js` 迁入 `pkg/site/src/`
- 词典键不再硬编码 `T_KEY_LI` 与 30 个参数，改由 `site/i18n/<from>/_.nt` 键动态生成映射对象 `t`
- 生成 `site/.gen/{context,viewLoad}.js` 及构建入口，首行写 `// DON'T EDIT , GEN BY @webc.site/site`
- 未启用 `ui`/`uiLs` 视图时不强求扫描组件目录，也不打包无关视图

## 验收

- `pkg/site` 零反向导入 `../../../site/*`
- `webc` 本站切换至新协议与 `.gen/` 后 `bun test` 全绿

## 验收记录

- 撤销 `webc/ui/Shell/`，迁回 `webc/site/style/base.styl` 与 `webc/site/svg/rss.svg`；`webc/ui/Lg/_.styl` 默认变量包入 `@layer base`；`pkg/site/src/entry.js` 将 `conf.style_li` 移至 `site/entry/app.js` 之后导入
- 将 `proto.js`、`helper.js`、`data/{dev,prod,app,common,side}.js` 迁入 `webc/pkg/site/src/`，消除 `pkg/site` 对 `../../../site/*` 的全部反向依赖
- 词典键不再硬编码 `T_KEY_LI`，改由 `site/i18n/<from>/_.nt` 键动态生成 `t` 映射对象
- 新增 `pkg/site/src/gen.js` 自动生成 `site/.gen/{context,viewLoad}.js`（首行写 `// DON'T EDIT , GEN BY @webc.site/site`），删除手写的 `site/entry/context.js`、`site/view/load.js`、`site/proto.js`、`site/data/`
- `webc` 全量 `bun test` 348/348 通过
