# 官网任务索引

目标：把 `webc` 通用化为可定制的前端框架与脚手架，基于 `webc init` 重新初始化 `site`（AnyDB.run / anydb.run）。

已完成：

- 01 `webc link` 软连接命令
- 02 全局样式拆分与构建合并
- 03 解耦 `pkg/site` 协议、数据驱动与 `.gen/` 胶水生成
- 04 支持 `ext/webc` 软连接 `$i18n` 编译与升级 `webc link`
- 05 CLI 通用钩子、`knip` 配置与 `webc init` 脚手架
- 06 `webc` 本站迁移验证与全量测试
- 07 迁移 `site`、基于 `webc init` 初始化与 AnyDB.run 首页 demo
- 09 框架默认层抽取、摇树友好运行时与死点清理

待办（0 张，暂缓项已迁 `../next/`）：

- [08 文档与博客内容（暂缓）](../next/08_文档与博客内容_暂缓.md)
