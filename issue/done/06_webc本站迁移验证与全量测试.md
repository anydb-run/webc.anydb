# 06 webc 本站迁移验证与全量测试

## 目标

确认 `webc` 本站在新协议、`site/.gen/`、样式分层、`knip` 与通用钩子下完全回归正常。

## 验收

- `bun test` 全绿
- `bunx knip` 零告警
- `bun run site` 构建成功

## 验收记录

- `webc` 全量 `bun test` 350/350 通过
- `webc` `bun run check`（`knip`）零告警
- `webc` `bun run site` 产出 `/Users/z/rs/any/webc/dist/site/page`（rc=0）
