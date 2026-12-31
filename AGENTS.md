# AnyDB 官网开发规范

使用 `bun i` 安装依赖（`prepare` 会自动运行 `webc hook install`，并发克隆或更新父目录 `../webc` 与 `../skill`，并补齐 `ext/webc/` 与 `skill/` 下的共享软连接）。

注意：`skill/` 下除 `anydb.md` 外的 `.md` 文件均为指向共享仓库 `webc.skill`（`../../skill/<lang>/*.md`）的软连接，禁止在软连接文件中写入项目私有内容；AnyDB 专属约定只写在 [./skill/anydb.md](./skill/anydb.md)。

开发之前阅读：

- [./skill/anydb.md](./skill/anydb.md)
- [./skill/site.md](./skill/site.md)
- [./skill/js.md](./skill/js.md)
- [./skill/webc.md](./skill/webc.md)
- [./skill/3d.md](./skill/3d.md)
- [./skill/uiDoc.md](./skill/uiDoc.md)
- [./skill/doc.md](./skill/doc.md)
- [./skill/review.md](./skill/review.md)
