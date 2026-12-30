# Computer Use 自动授权（DSH 插件）

[![test](https://github.com/idultra3/DSH-AUTO-Computer-Use/actions/workflows/test.yml/badge.svg)](https://github.com/idultra3/DSH-AUTO-Computer-Use/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

DeepSeek Harness（DSH）左侧栏插件：当你或代理使用官方 `computer-use` 技能后，自动放行当前会话的 Computer Use 桌面操作授权，不必在电脑前逐次点击确认。

![实际界面](docs/preview.webp)

> 当前版本：**1.1.0**  
> 已测试基线：DSH `0.4.0-rc.1`  
> 仓库地址：<https://github.com/idultra3/DSH-AUTO-Computer-Use>

---

## 目录

- [它解决什么问题](#它解决什么问题)
- [功能特性](#功能特性)
- [工作流程](#工作流程)
- [安全边界与隐私](#安全边界与隐私)
- [系统要求](#系统要求)
- [安装](#安装)
- [使用说明](#使用说明)
- [左侧栏页面说明](#左侧栏页面说明)
- [开关、配置与持久化](#开关配置与持久化)
- [兼容性与 DSH 更新](#兼容性与-dsh-更新)
- [常见问题](#常见问题)
- [开发与测试](#开发与测试)
- [GitHub 发布与用网址安装](#github-发布与用网址安装)
- [目录结构](#目录结构)
- [更新日志](#更新日志)
- [许可证](#许可证)

---

## 它解决什么问题

DSH 自带的 Computer Use 在首次使用某个应用、访问应用窗口、请求系统键鼠控制时，会弹出授权卡片。人不在电脑前时，这些卡片可能超时，导致自动化任务中断。

本插件在“该会话确实调用过官方 Computer Use 技能”这个前提下，替你选择本会话范围的允许选项，让桌面自动化可以连续运行。它只处理 Computer Use 自己的授权请求，不会把整台电脑变成对所有工具无条件放行。

典型场景：

- 让代理在后台整理本机文件、操作浏览器或桌面应用，但使用过程中会短暂离开；
- 长时间的多步骤 Computer Use 流程，不希望每一步都回来点一次允许；
- 希望保留“只在调用过 `/computer-use` 的会话中生效”这条边界；
- 希望在界面里随时看到哪些会话已激活、已经自动放行多少次，并能一键暂停。

## 功能特性

- 识别 `/computer-use` 用户调用，以及 `skill` / `tools.skill` 加载 `computer-use` 的工具调用。
- 自动回应 Computer Use 的首次使用提示。
- 自动允许应用访问，并优先选择“本会话允许”，不会选择“始终允许”。
- 自动允许当前会话的系统键盘和鼠标控制请求。
- 自动允许已激活会话中的 CUA 工具审批：`cua`、`cua_run_code`、`computer_use`、`run_code`、`cua_*`。
- 兼容未来新增的 `cua-*` 问题 id，以及问题措辞、选项顺序的变化。
- 左侧栏 **Computer Use 授权** 页面提供状态、会话列表、自动放行分类计数、最近放行时间、总开关和兼容性信息。
- 页面轮询本地状态 API，不依赖外部网络服务。
- 无第三方运行时依赖，不需要构建步骤，不向模型新增工具。

## 工作流程

1. 会话正常启动，尚未激活。
2. 你在会话中发送 `/computer-use`，或代理调用 `skill({ name: "computer-use" })`。
3. DSH 将技能调用写入会话日志，插件识别到这次调用，将该会话（以及同一活动子代理树的根会话）标记为已激活。
4. 之后 Computer Use 请求应用授权、系统键鼠授权或新增的 CUA 审批问题时，插件拦截对应的 `user-questions/request`，直接返回本会话范围的允许选择。
5. CUA 自身的工具审批请求（如 `cua_run_code`）在已激活会话中也返回一次性允许。
6. 左侧栏页面显示已激活会话、各类自动放行计数和当前 DSH/CUA 版本。

激活状态从持久化会话日志推导，DSH 重启后不需要重新“登记”；自动放行计数只在本次插件运行期间保留，重启或重载插件会归零。

## 安全边界与隐私

**会做的事**

- 只对已激活会话中的 Computer Use 请求作答。
- 应用授权优先选“本会话允许”，不写入“始终允许”。
- 只对 CUA 相关工具名称自动返回一次性允许。
- 所有状态、计数只保存在本机内存中；不向任何外部服务器上报会话内容。

**不会做的事**

- 不自动批准 Bash、文件编辑、Web 访问或其他非 CUA 工具。
- 不修改子代理以外的其他独立会话。
- 不绕过 Windows UAC、锁屏、系统权限或 CUA 助手自身的启动/连接故障。
- 不把用户问题中的自由文本当成授权命令。
- 不向模型新增工具，不注入额外提示词。

> 插件只负责把 Computer Use 自身的授权弹窗自动化。任何应用或代理仍可能执行你让它做的操作；请只在自己信任的任务和会话中使用。

## 系统要求

- DeepSeek Harness（DSH）`0.4.0-rc.1` 已实测。
- 插件声明的版本范围：`>=0.4.0-rc.1 <1.0.0-0`。
- DSH 需要启用官方 Computer Use 和 `computer-use` 技能。
- 仅支持带有本插件所用 Slot 与 Host 服务的 Web/Desktop profile。
- 开发与测试需要 Node.js 20 或更高版本。
- 无需单独安装 npm 依赖。

## 安装

### 方式 A：从 Git 仓库安装

打开 **插件 → 添加插件 → 安装第三方插件**，填写：

```text
https://github.com/idultra3/DSH-AUTO-Computer-Use
```

安装完成后点击 **启用**，左侧栏会出现 **Computer Use 授权**。

### 方式 B：从 Release 安装包安装

在 [Releases](https://github.com/idultra3/DSH-AUTO-Computer-Use/releases) 下载：

- `dsh-cua-auto-allow-1.1.0.tgz`：在“添加插件”里填写本地路径，或填写下面这个地址；

```text
https://github.com/idultra3/DSH-AUTO-Computer-Use/releases/download/v1.1.0/dsh-cua-auto-allow-1.1.0.tgz
```

- `dsh-cua-auto-allow-1.1.0.zip`：解压后，在“添加插件”里填写解压后的 `dsh-cua-auto-allow` 目录绝对路径。

### 方式 C：从本机目录安装

在本机开发环境中，可以直接填写插件目录：

```text
C:\path\to\dsh-cua-auto-allow
```

或使用 DSH 的工具安装本地包。安装成功应以插件管理器返回 `application: applied` 为准。

### 安装后检查

1. 左侧栏出现 **Computer Use 授权**。
2. 打开页面，顶部显示 **自动放行已启用**。
3. 点击 **刷新** 后，底部 **兼容性** 应显示当前 DSH/CUA 版本。
4. 打开官方 Computer Use 插件，并在一个新会话里发送 `/computer-use`。
5. 让代理执行一次 Computer Use 操作；如果发生应用授权，页面中的“本次运行已自动放行”应增加。

## 使用说明

### 1. 先启用 Computer Use

确认 DSH 的官方 Computer Use 已启用，且会话可以使用 `computer-use` 技能（例如当前为 PTC/程序模式，或具备 `cua_run_code` 工具）。

### 2. 触发本插件

在会话输入框发送：

```text
/computer-use
```

或者让代理调用：

```json
{"name":"computer-use"}
```

技能调用被会话日志记录后，该会话在侧栏页面中显示为 **已激活**。

### 3. 之后的授权

当 Computer Use 发起下列请求时，插件自动返回允许：

| 请求类型 | 插件行为 |
| --- | --- |
| 首次使用提示（`cua-first-use`） | 选择确认项 |
| 应用访问（`cua-app-access`） | 选择“本会话允许” |
| 系统键鼠（`cua-system-input`） | 选择本会话允许 |
| 新出现的 `cua-*` 审批问题 | 优先选择本会话允许 |
| CUA 工具审批 | 在已激活会话中返回 `allowed-once` |

### 4. 子代理会话

同一活动子代理树中的根会话与子代理共享激活判断。独立会话、另一个对话或分叉会话需要自己调用 `computer-use` 技能才会激活。

### 5. 暂停自动放行

在左侧栏 **Computer Use 授权** 页面关闭 **启用自动放行** 开关后：

- 状态显示为 **自动放行已暂停**；
- 会话标签变为 **已记录 · 暂停中**；
- 之后的 Computer Use 授权恢复原生弹窗。

重新打开开关后恢复自动放行。

## 左侧栏页面说明

- **状态卡**：显示自动放行已启用/已暂停，并提供总开关。
- **统计卡**：显示已激活会话数、本次运行自动放行总次数、最近一次放行时间。
- **分类计数**：应用、键鼠、提示、工具、兼容五类请求分别计数。
- **当前会话**：列出活动会话、所属工作区/目录、会话 ID 尾部和激活状态。
- **工作方式**：解释技能触发、本会话授权和系统边界。
- **兼容性**：显示当前 DSH/CUA 版本与“测试版本一致 / 兼容模式”。
- **刷新**：立即重新读取本地状态。

页面每 5 秒在可见时自动刷新，标签页切到后台时暂停轮询。

## 开关、配置与持久化

插件配置位于 profile 的 `cordis.patch.yml` 中，默认：

```yaml
- id: cua-auto-allow
  config:
    enabled: true
```

侧栏总开关通过 DSH 的配置编辑器写入该配置。关闭后如果显式写入 `enabled: false`，插件下次启动仍保持暂停；重新打开后会恢复为默认值。

注意：

- 自动放行计数保存在内存中，重启 DSH 或重载插件后归零。
- 会话是否激活不单独存盘，而是每次从会话日志推导。
- 应用“本会话允许”由 Computer Use 服务自身记录，插件不会把它升级成“始终允许”。

## 兼容性与 DSH 更新

### 已内置的兼容措施

- `engines.dsh` 放宽到 `>=0.4.0-rc.1 <1.0.0-0`，避免小版本升级直接被拒绝加载。
- CUA 问题优先按 `cua-*` 命名空间与 `intent.kind === "approval"` 匹配，不依赖完整英文句子。
- 选项顺序变化、提示措辞变化、选项本地化、新 `cua-*` 问题 id 都能继续识别。
- 新 `cua_*` 工具名自动纳入审批范围。
- 语义兜底只在文本明确包含 Computer Use / 键盘鼠标等特征时触发。
- 未知问题、混合问题批次和非 CUA 请求继续交给原生界面。

### DSH 更新后建议的排查顺序

1. 打开 **Computer Use 授权** 页面，查看“兼容性”卡片显示的当前 DSH/CUA 版本。
2. 若显示 **兼容模式** 且计数仍会增加，通常无需处理，只需继续观察。
3. 若页面正常但计数不再增加，说明 CUA 的提问结构或审批通道可能改变。按 [兼容性指南](docs/COMPATIBILITY.md) 中的“给修复代理的提示词”让新会话对照新版 `@deepseek-ai/dsh-cua` 源码更新匹配逻辑。
4. 若侧栏入口消失，检查 `sidebar.panellist` 和 `main` Slot 是否改名或客户端模块是否加载失败。
5. 若插件管理器提示版本不兼容，确认新版 DSH 的接口变化后再调整 `engines.dsh`，并更新 `TESTED_DSH` 和测试。
6. 新版本有问题时，先关闭总开关恢复原生弹窗，再回滚到上一个可用的 `.tgz`。

更完整的更新排查、修复提示词和发布原则见：

**[docs/COMPATIBILITY.md](docs/COMPATIBILITY.md)**

## 常见问题

### 为什么侧栏没有出现入口？

确认插件已经安装并启用；查看 **插件** 页面是否有加载错误。入口依赖 `sidebar.panellist` 和 `main` 两个 Slot，如果 DSH 大版本修改了 Slot 名称，需要更新 `client.js`。

### 页面显示已激活，但自动放行次数不增加？

先确认 Computer Use 确实发起了授权请求。若是首次使用某个应用且 DSH 已有保存的“始终允许”，可能不会弹窗。若连续操作仍没有计数，查看兼容性卡片并参考 [兼容性指南](docs/COMPATIBILITY.md)。

### 它会自动批准 Bash 或文件编辑吗？

不会。只处理已激活会话中的 Computer Use 问题和 CUA 相关工具审批；其他工具保持原本审批策略。

### 它会写入“始终允许”吗？

不会。只要存在本会话范围的允许选项，插件就选它；如果只有“始终允许/拒绝”，插件会放回原生弹窗让你决定。

### 它会绕过 Windows UAC 或锁屏吗？

不会。UAC、锁屏、系统权限以及 CUA 助手自身的故障不属于 CUA 的授权卡片。

### 为什么重启后计数变成 0？

计数只保存在内存中，用来观察本次运行行为；会话激活状态会从会话日志恢复。

### 插件会上传我的数据吗？

不会。插件只读取本机会话事件、生成状态页数据，并注册一个本地 `/dsh-cua-auto/api` 路由。没有遥测、外部请求或模型调用。

### 可以在另一台电脑使用吗？

可以。用 GitHub URL、Release `.tgz` 或解压后的 ZIP 目录安装即可。详见 [部署说明](docs/DEPLOYMENT.md)。

## 开发与测试

### 本地测试

```powershell
node --test test/engine.test.mjs
```

测试覆盖：

- 技能调用事件识别；
- 首次使用提示；
- 应用访问授权；
- 系统键鼠授权；
- 持久化选项保护；
- 新 `cua-*` 问题与重排选项；
- 非 CUA 问题放行；
- `cua_*` 工具审批；
- 状态 API 与计数。

### 手动验证

1. 安装并启用插件；
2. 在会话中调用 `/computer-use`；
3. 用 Computer Use 打开一个尚未授权的应用；
4. 确认没有弹出手动授权卡片，侧栏页面“应用”计数增加；
5. 在页面关闭总开关，确认状态变为“已记录 · 暂停中”；
6. 重新打开总开关，确认恢复“自动放行已启用”。

### 修改代码时的约定

- 保持无第三方依赖，Host 和 Client 都使用普通 ESM/JavaScript。
- 保持 `user-questions/request` 与 `approval/request` 监听器的 `{ prepend: true }`，否则可能晚于原生 UI 应答器。
- 不要默认选择持久化的“始终允许”。
- 新增匹配规则时同时增加测试，保留旧规则。
- 修改用户可见文本时同步更新 `client.js` 的中英文词典和 `locale/*.json`。

## GitHub 发布与用网址安装

仓库地址：

<https://github.com/idultra3/DSH-AUTO-Computer-Use>

Release 下载页：

<https://github.com/idultra3/DSH-AUTO-Computer-Use/releases>

在另一台电脑的 DSH 中安装时，可以在 **添加插件** 中填写 Git 地址：

```text
https://github.com/idultra3/DSH-AUTO-Computer-Use
```

或填写 release 资产地址：

```text
https://github.com/idultra3/DSH-AUTO-Computer-Use/releases/download/v1.1.0/dsh-cua-auto-allow-1.1.0.tgz
```

不要填写 GitHub 的 `/blob/...` 文件页面或 `raw.githubusercontent.com` 单个源码文件地址，它们不是可安装的包。

发布新版本的完整步骤、ZIP/TGZ 生成和一键校验说明见：

**[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**

## 目录结构

```text
dsh-cua-auto-allow/
├─ index.js                  Host 插件：事件监听、CUA 应答、状态 API
├─ client.js                 Client 插件：左侧栏入口、状态页、总开关
├─ cordis.patch.yml          DSH bundle 声明与默认配置
├─ package.json              包清单、版本范围、Client 入口
├─ locale/                   插件管理器显示的中英文元数据
├─ icon.svg                  插件管理器图标
├─ docs/
│  ├─ COMPATIBILITY.md       DSH 更新后的排查与修复指南
│  ├─ DEPLOYMENT.md          导出、跨电脑安装、GitHub 发布
│  ├─ RELEASE_v1.1.0.md      v1.1.0 发布说明
│  └─ preview.webp           已脱敏主页面截图
├─ test/engine.test.mjs      无依赖 Node 测试
├─ .github/workflows/test.yml CI
├─ CHANGELOG.md
├─ LICENSE
└─ README.md
```

## 更新日志

见 [CHANGELOG.md](CHANGELOG.md)。

## 许可证

MIT。见 [LICENSE](LICENSE)。
