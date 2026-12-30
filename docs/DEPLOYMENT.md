# 导出、跨电脑安装与 GitHub 发布

仓库：<https://github.com/idultra3/DSH-AUTO-Computer-Use>

## 1. 便携压缩包

发布产物放在项目上一级的 `exports/` 目录：

- `dsh-cua-auto-allow-1.1.0.tgz`：DSH / pnpm 可直接安装的包。
- `dsh-cua-auto-allow-1.1.0.zip`：解压后得到插件目录，适合手动复制。
- `SHA256SUMS.txt`：两个文件的 SHA-256，复制后可校验完整性。

### 在另一台电脑安装

1. 打开 **插件 → 添加插件 → 安装第三方插件**。
2. 选择本地目录、本地 `.tgz` 文件，或填写发布包的 HTTPS 地址。
3. 安装完成后点击 **启用**，再打开左侧栏 **Computer Use 授权**，确认显示“自动放行已启用”。

使用 ZIP 时，先完整解压，再在“添加插件”里填写解压后的插件目录绝对路径。

## 2. 上传到 GitHub

本目录已包含 GitHub 发布所需文件：`package.json`、`index.js`、`client.js`、`cordis.patch.yml`、`locale/`、`icon.svg`、`README.md`、`LICENSE`、`.gitignore`、`.github/workflows/test.yml` 和 `docs/`。

```powershell
cd "C:\path\to\dsh-cua-auto-allow"
git init
git add .
git commit -m "release: v1.1.0"
git branch -M main
git remote add origin https://github.com/idultra3/DSH-AUTO-Computer-Use.git
git push -u origin main
git tag v1.1.0
git push origin v1.1.0
```

然后在 GitHub 的 **Releases** 新建 `v1.1.0`，上传 `exports/dsh-cua-auto-allow-1.1.0.tgz` 作为发布附件。

## 3. 用网址安装

DSH 的“添加插件”支持 Git 地址和 tarball 地址。下面两种网址最稳妥：

```text
# Git 仓库
https://github.com/idultra3/DSH-AUTO-Computer-Use

# GitHub Release 的 tgz 资产
https://github.com/idultra3/DSH-AUTO-Computer-Use/releases/download/v1.1.0/dsh-cua-auto-allow-1.1.0.tgz
```

不要发送 GitHub 的 `/blob/...` 文件页面或 `raw.githubusercontent.com` 的单个源码文件地址；它们不是可安装的包规格。

如果仓库是公开的，对方无需 GitHub 账号。若仓库私有，对方机器上的 Git / pnpm 必须已有访问权限。后续升级时，发布新的 tag 和 `.tgz`，把新版本网址发给对方，卸载旧版后安装新版即可。

## 4. 版本发布清单

1. 修改 `package.json` 的版本号，并同步 `CHANGELOG.md`。
2. 如果是适配新版 DSH，同步更新 `index.js` 的 `TESTED_DSH`、`README.md` 和 `docs/COMPATIBILITY.md`。
3. 运行 `node --test test/engine.test.mjs`。
4. 重新生成 `exports/` 下的 `.tgz`、`.zip` 和 `SHA256SUMS.txt`。
5. 打 tag、创建 GitHub Release、上传 `.tgz`。
