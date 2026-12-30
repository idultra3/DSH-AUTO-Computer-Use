# DSH 更新后的兼容性与排查

## 当前兼容策略

- **测试基线**：DSH `0.4.0-rc.1`（`TESTED_DSH`）。
- **版本范围**：`engines.dsh` 允许 `>=0.4.0-rc.1 <1.0.0-0`，避免因小版本升级直接被拒绝加载。
- **技能触发**：识别会话日志里的 `skill-invocation`，以及 `skill` / `tools.skill` 工具调用。
- **授权问题**：优先按 `cua-*` 问题 id 和 `intent.kind === "approval"` 结构匹配；id 变化时，用“computer use / 键盘鼠标 / 键盘和鼠标”等语义提示兜底。
- **首次提示**：`cua-first-use` 单选提示，或含 CUA 与首次使用语义的单选提示。
- **范围底线**：只回答已激活会话中的 CUA 请求；只要存在本会话允许选项，就不选“始终允许”；普通问答与其他工具的审批仍走原生界面。
- **工具审批**：`cua`、`cua_run_code`、`computer_use`、`run_code` 及 `cua_*` 前缀。

侧栏页面底部会显示“当前 DSH / CUA 版本”和“测试版本一致 / 兼容模式”。处于兼容模式不代表保证成功，只表示插件仍在尝试上述结构化匹配。

## 更新后失效怎么办

按顺序排查：

1. **插件是否还在运行**：打开 **插件**，确认 `@local/dsh-cua-auto-allow` 已启用；若有加载错误，记录页面上的诊断和 DSH 版本。
2. **侧栏入口是否出现**：入口由 `sidebar.panellist` 和 `main` 两个 Slot 注册。若入口消失，通常是 Slot 改名或客户端构建变化。
3. **入口出现但不再自动放行**：先看页面计数是否增加。若不增加，说明 CUA 的提问 id、`intent` 结构、审批通道或工具名发生了变化。
4. **对照本机新版 CUA 源码**：重点查看 `@deepseek-ai/dsh-cua` 的 `src/application-access.ts`、`src/system-input.ts`、`src/first-use.ts` 和 `src/tool-registration.ts`。
5. **更新插件并回归**：调整 `index.js` 的 `isCuaActivationEvent`、`answerCuaQuestion`、`isCuaApproval`、`chooseApprovalLabel` 或 `isCuaToolName` 及对应测试，然后重新发布。

## 给修复代理的提示词

```text
这个 DSH 插件在新版本下失效或进入了兼容模式。请先读本目录的 README 和 docs/COMPATIBILITY.md，然后：
1) 读取本机 @deepseek-ai/dsh-cua 的 application-access.ts、system-input.ts、first-use.ts、tool-registration.ts；
2) 用 cordis_inspect 检查 approval/request、user-questions/request 及 sidebar.panellist/main；
3) 对照 index.js 的 answerCuaQuestion、isCuaActivationEvent、isCuaToolName，更新匹配逻辑；
4) 更新 test/engine.test.mjs，覆盖新旧两种结构，并运行 node --test test/engine.test.mjs；
5) 更新 TESTED_DSH、版本号和 CHANGELOG，说明改了什么、哪些分支未实机验证。
```

## 修复原则

- 新增兼容分支时保留旧分支和旧测试，不要用新规则替换旧规则。
- 新 CUA 问题优先按命名空间和 `intent` 结构匹配，不依赖完整的英文句子。
- 永远不要把“始终允许”当作默认选择。
- 每次适配都更新 `TESTED_DSH` 和版本号，并在真实桌面完成一次应用授权与一次系统键鼠授权验证；没有实机验证时要在发布说明里写明。

## 回滚

在侧栏页面关闭总开关，或在 **插件** 中停用本插件，即可立即恢复原生授权弹窗。升级插件前保留上一个可用的 `.tgz`，新版本有问题时卸载并重装旧包。
