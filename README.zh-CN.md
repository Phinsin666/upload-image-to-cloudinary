# ☁️ 上传图片到 Cloudinary（Tampermonkey 脚本）

[English](README.md) | 简体中文

一键将任意网页上的图片转存到自己的 [Cloudinary](https://cloudinary.com/) 图床，上传完成后自动将图片链接（URL / Markdown / HTML）复制到剪贴板。

[![Greasy Fork](https://img.shields.io/badge/Greasy%20Fork-安装脚本-670000?style=flat-square)](https://greasyfork.org/zh-CN/scripts/605614-%E4%B8%8A%E4%BC%A0%E5%9B%BE%E7%89%87%E5%88%B0-cloudinary)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)

## ✨ 功能特性

- **多种触发方式，顺手即传**
  - **图片悬停按钮**：鼠标移到大于 `100×100` 的图片上，右上角自动浮现 `☁️ 上传` 按钮，点击即传（可在设置中关闭）。
  - **快捷右键直传**：macOS 按住 `⌘ Command + 右键`，Windows / Linux 按住 `Ctrl + 右键`，跳过右键菜单直接上传。
  - **右键菜单上传**：在图片上右键 → `Tampermonkey` → `☁️ 上传此图片到 Cloudinary`。
  - **键盘快捷键**：鼠标停在图片上时按 `Alt + Shift + U`。
- **智能识别网页图片**
  - 支持 `<img>`、`<picture>`、SVG `<image>`、`<video>` 封面图以及 CSS `background-image`。
  - 支持穿透透明遮罩层，自动定位光标下方的实际图片元素。
- **防盗链与内网图片兼容**
  - 优先携带当前页面 `Referer` 在本地拉取图片并转码上传，轻松绕过常见防盗链，同时支持 `data:`、`blob:` 与内网图片。
  - 本地拉取失败时自动降级为由 Cloudinary 服务端远程抓取。
  - 内置纯 JS SHA-1 签名实现，兼容不支持 `crypto.subtle` 的 `http://` 页面。
- **灵活的复制格式**
  - 支持上传后自动复制为：**图片链接 (URL)**、**Markdown (`![alt](url)`)**、**HTML (`<img>`)** 或 **不复制**。
- **轻量、安全、无样式污染**
  - 提示框、悬浮按钮与设置面板均采用 Shadow DOM 隔离，不影响原网页样式。
  - 所有配置仅保存在本地 Tampermonkey 存储中，直接调用 Cloudinary 官方 API，无任何第三方中转。

---

## 📦 安装方式

### 1. 安装脚本管理器
确保浏览器已安装 [Tampermonkey（篡改猴）](https://www.tampermonkey.net/)（或 Violentmonkey 等兼容 `GM_*` API 的脚本管理器）。

### 2. 安装脚本（任选其一）
- **方式一：从 Greasy Fork 安装（推荐）**  
  打开 [Greasy Fork 脚本页](https://greasyfork.org/zh-CN/scripts/605614-%E4%B8%8A%E4%BC%A0%E5%9B%BE%E7%89%87%E5%88%B0-cloudinary)，点击 **安装此脚本**。
- **方式二：从 GitHub 直接安装**  
  点击打开 [upload-image-to-cloudinary.user.js](https://raw.githubusercontent.com/Phinsin666/upload-image-to-cloudinary/main/upload-image-to-cloudinary.user.js)，Tampermonkey 会自动弹出安装界面。

---

## ⚙️ 配置说明

首次使用前，需要先填写你自己的 Cloudinary API 信息：

1. 登录 [Cloudinary 控制台](https://console.cloudinary.com/)，进入 **Settings → API Keys**，获取以下三项信息：
   - **Cloud Name**
   - **API Key**
   - **API Secret**
2. 在任意网页点击浏览器工具栏的 **Tampermonkey 图标** → **上传图片到 Cloudinary** → **⚙️ Cloudinary 设置**（或首次触发上传时会自动弹出设置面板）。
3. 填入配置并点击 **保存**。

### 配置项一览

| 配置项 | 说明 | 默认值 |
| --- | --- | --- |
| **Cloud Name** | Cloudinary 空间名称（必填） | 空 |
| **API Key** | Cloudinary API Key（必填） | 空 |
| **API Secret** | Cloudinary API Secret，用于本地生成上传签名（必填） | 空 |
| **上传文件夹** | 图片在 Cloudinary 中的存放目录，可留空 | `simpread` |
| **上传后复制** | 自动复制到剪贴板的格式：`url` / `markdown` / `html` / `none` | `url` |
| **悬停上传按钮** | 鼠标移到图片上时是否在右上角显示 `☁️ 上传` 按钮 | 显示 (`on`) |

> [!TIP]
> 首次在某个域名下上传时，Tampermonkey 可能会弹出跨域请求授权提示（`@connect`），选择 **始终允许** 即可。

---

## 🚀 使用方式

| 方式 | 操作 |
| --- | --- |
| **悬停按钮** | 鼠标移到网页图片上 → 点击右上角出现的 `☁️ 上传` |
| **快捷右键** | macOS：`⌘ Command + 右键` 图片 / Windows：`Ctrl + 右键` 图片 |
| **右键菜单** | 在图片上右键 → `Tampermonkey` → `☁️ 上传此图片到 Cloudinary` |
| **快捷键** | 鼠标停留在图片上 → 按 `Alt + Shift + U` |

上传成功后，右上角会弹出绿色提示（含可点击预览的图床链接），同时链接已自动复制到剪贴板。

---

## 🔒 隐私与安全

- 本脚本不收集任何用户数据，不依赖任何第三方服务器。
- `Cloud Name`、`API Key`、`API Secret` 仅存储在你本机浏览器的 Tampermonkey 本地存储中，仅用于向 `https://api.cloudinary.com` 发起签名上传请求。

## 📄 License

[MIT](LICENSE)
