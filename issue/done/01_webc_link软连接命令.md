# 01 webc link 软连接命令

## 目标

在 webc 命令行新增 `link`，把 webc 组件以相对路径软连接到站点 `ui/`，并连同传递依赖一起连接。

## 设计

- `webc link <Comp>..`：解析组件目录内 js、styl、pug 里 `../X/_.js` 形式的相对导入，递归得到依赖闭包，缺失的软连接逐个创建
- 来源目录默认由已安装的 `@webc.site/cli` 真实路径推出（`<webc>/ui`），可用 `--from` 指定
- 目标目录默认 `ui`，可用 `--ui-dir` 指定
- 已存在且指向正确则跳过；同名真实目录视为私有组件，报错不覆盖
- `--list`、`--check` 分别列出与检查悬空、冲突（`--prune` 因站点 pug 也会引用组件，另议）
- 相对路径必须以目标目录为基准计算

## 验收

- 单元测试：依赖闭包、幂等、冲突、悬空、prune
- `bun test` 通过，README 与 `i18n/zh` 文档同步

## 验收记录

- 新增 `webc/pkg/cli/src/cmd/link.js` 并接入 `webc link [comp..]`：无参数时连接私有组件所需的 webc 依赖，`--list`、`--check` 可用，悬空时 `--check` 退出码为 1
- 软连接基于真实路径计算相对路径，同名私有目录拒绝覆盖，演示目录 `demo/` 的依赖不连接
- 新增 `webc/test/link.test.js`，`test/cli.test.js` 通过；尚未跑全量 `bun test`，留到卡 06
- `--prune` 未做：站点 pug 也会引用组件，无法仅凭 js 判断是否未使用
