# AnyDB 官网专属规范

本文档仅记录 AnyDB.run 官网的私有约定。通用前端、组件、3D 与站点规范见同目录下的软连接文件（源自 `webc.skill`，勿写入本站私有内容）。

- 品牌主色为 `#2563eb`，配置在 `site/style/theme.styl` 与 `site/site.nt` 的 `favicon.theme`
- 不建组件列表页与组件搜索；产品文档模块暂缓，待梳理后接入
- 品牌字标与社交媒体横幅源文件保留在 `res/`，运行 `./res/gen.js` 与 `./tool/svgMinify.js` 更新产物
- 首页 3D 标志位于 `ui/Logo/`，静态回退矢量图随组件放在 `ui/Logo/res/logo.svg`，公共渲染原语通过 `ext/webc/wgpu` 复用
- 首页字标通过 `ext/webc/Word3d` 读取 `ui/Logo/res/wordmark.svg`。动效写在 `ui/Logo/js/word.js`，字标与 `ext/webc/Text3d` 共用种子时钟，两行同步书写，空心基准线随之延长。底稿斜线与叶片的图纸填充共用起止时刻。两行随 `OPEN` 抬离底稿，底稿保留斜线。自 `HUB_FRAME` 至 `COVER_START` 给上层框架铺斜线，随后跟随 `COVER` 注色，合拢后底稿消失。装配时刻统一在 `ui/Logo/js/timing.js` 调整。进入黑洞时字标短暂向圆心靠拢，停稳后仅在交互时响应。回收时保留完整简介，点击种子重新播放。
- 字标单独调试用 `bun x webc-3d preview ui/Logo/word`。按 [三维开发工具](./3d.md) 验收时传入 `ui/Logo ui/Logo/word ext/webc/Text3d`，用页面截图核对三者节奏。
- 生产构建通过 `@webc.site/3d` 自动压缩 `ui/Logo/js/shader.wgsl.js`，开发依赖以相对路径 `link:../webc/pkg/3d` 安装
- 部署脚本 `dist.js` 调用 `../../ops/npm/site/index.js`
