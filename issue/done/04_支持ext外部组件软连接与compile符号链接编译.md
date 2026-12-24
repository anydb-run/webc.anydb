# 04 支持 ext/webc 软连接编译与升级 webc link

## 目标

站点采用 `ui/`（私有）与 `ext/webc/`（外部组件软连接）同构命名空间，纯相对路径引用，确保 `$i18n` 在开发与构建时均能正确编译软连接组件。

## 设计要点

- `pkg/compile/src/intl/scan.js` 与 `pkg/rsbuild/src/plugin.js` 支持 `ext/*` 符号链接反查逻辑路径
- `webc link` 默认目标改为 `ext/webc`，改用 `importScan` 扫描 `.js`，辅以 `.styl`/`.pug` 扫描
- 支持无参数自动扫描全项目 `site/`（不含 `.gen`）与 `ui/` 并连接传递依赖闭包
- 补全 `--list`、`--check`、`--prune`

## 验收

- `test/symlinkI18n.test.js` 验证软连接组件的 `ntDirCollect`、`i18nFile`（dev 与 prod）
- `test/link.test.js` 覆盖全项目扫描、传递依赖、冲突拒绝、`--check`、`--prune`

## 验收记录

- `webc/pkg/compile/src/intl/scan.js` 新增 `extMapBuild`，`ntDirCollect` 与 `compDirFind` 支持跟随 `ext/*` 符号链接并保持逻辑 key（如 `ext/webc/Widget`）
- `webc/pkg/rsbuild/src/plugin.js` 传入预构建 `ext_map` 给 `i18nFile`
- `webc/pkg/cli/src/cmd/link.js` 默认目标改为 `ext/webc`，改用 `importScan` 扫描 `.js`、辅以 `.styl`/`.pug` 扫描，补全无参数全项目扫描与 `--prune`
- 新增 `webc/test/symlinkI18n.test.js` 并更新 `webc/test/link.test.js`，14/14 测试通过（含 `test/compile.test.js`）
