# v1.1.0 — 兼容性加固与完整使用手册

这是 Computer Use 自动授权的首个公开发布版本。

## 主要变化

- 调用官方 `/computer-use` 或 `computer-use` 技能后，自动放行当前会话的 Computer Use 授权请求。
- 支持首次使用提示、应用访问、系统键鼠授权，以及未来新增的 `cua-*` 审批问题。
- 使用 `cua-*` 命名空间、`intent.kind === "approval"` 和本会话允许选项进行结构化匹配，不再依赖完整英文句子。
- 不会选择“始终允许”，不会修改其他工具的审批，也不会绕过 Windows UAC、锁屏或系统权限。
- 左侧栏页面提供状态、会话列表、分类计数、总开关和 DSH/CUA 版本兼容性诊断。
- 提供便携 `.tgz`、`.zip`、SHA-256 校验值、GitHub Actions 测试和完整的跨电脑部署文档。

## Release 资产

- `dsh-cua-auto-allow-1.1.0.tgz`：DSH 插件安装包。
- `dsh-cua-auto-allow-1.1.0.zip`：完整源码与文档包，解压后得到 `dsh-cua-auto-allow/` 目录。

## 安装

在 DSH 的 **插件 → 添加插件 → 安装第三方插件** 中填写：

```text
https://github.com/idultra3/DSH-AUTO-Computer-Use
```

或填写本 Release 的 `.tgz` 下载地址：

```text
https://github.com/idultra3/DSH-AUTO-Computer-Use/releases/download/v1.1.0/dsh-cua-auto-allow-1.1.0.tgz
```

## 已验证

- DSH 0.4.0-rc.1 / CUA 0.4.0-rc.1 实机加载与左侧栏 Slot 注册；
- 调用官方 Computer Use 技能后，打开本机应用无授权弹窗，页面“应用”和“提示”计数增加；
- 总开关可暂停并恢复，暂停时会话标签变为“已记录 · 暂停中”；
- 单元测试 7 项全部通过；
- `.tgz`、`.zip` 均已解压并复核内容。

完整说明见仓库根目录的 `README.md`，兼容性与升级排查见 `docs/COMPATIBILITY.md`。
