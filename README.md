# ☁️ Upload Image to Cloudinary (Tampermonkey Userscript)

English | [简体中文](README.zh-CN.md)

Upload any image on a webpage to your own [Cloudinary](https://cloudinary.com/) account with a single click and automatically copy the resulting URL (plain link, Markdown, or HTML) to your clipboard.

[![Greasy Fork](https://img.shields.io/badge/Greasy%20Fork-Install-670000?style=flat-square)](https://greasyfork.org/zh-CN/scripts/605614-%E4%B8%8A%E4%BC%A0%E5%9B%BE%E7%89%87%E5%88%B0-cloudinary)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)

## ✨ Features

- **4 Convenient Ways to Upload**
  - **Hover Button**: Move your cursor over any `<img>` larger than `100×100` px and click the floating `☁️ 上传` button in the top-right corner (can be toggled off in settings).
  - **Modifier + Right-Click**: Hold `⌘ Command + Right-Click` on macOS or `Ctrl + Right-Click` on Windows/Linux to upload immediately without opening the context menu.
  - **Context Menu**: Right-click an image → `Tampermonkey` → `☁️ 上传此图片到 Cloudinary`.
  - **Keyboard Shortcut**: Hover over an image and press `Alt + Shift + U`.
- **Smart Image Detection**
  - Detects `<img>`, `<picture>`, SVG `<image>`, `<video poster>`, and CSS `background-image`.
  - Pierces transparent overlay elements via `document.elementsFromPoint` to find the underlying image.
- **Hotlink Protection & Intranet Support**
  - Fetches the image locally with the page's `Referer` header first and uploads it as a Data URL—bypassing common hotlink restrictions and supporting `data:`, `blob:`, and intranet images.
  - Automatically falls back to Cloudinary remote URL fetching if local download fails.
  - Built-in pure JS SHA-1 fallback for signing requests on `http://` pages where `crypto.subtle` is unavailable.
- **Flexible Clipboard Formats**
  - Automatically copies the uploaded image as a **URL**, **Markdown (`![alt](url)`)**, **HTML (`<img>`)**, or **None**.
- **Isolated UI & Local-Only Credentials**
  - Toast notifications, hover button, and settings modal are rendered inside a Shadow DOM so they never clash with page styles.
  - All API credentials stay in your local Tampermonkey storage and talk directly to `api.cloudinary.com` with no third-party relay.

---

## 📦 Installation

### 1. Install a Userscript Manager
Install [Tampermonkey](https://www.tampermonkey.net/) (or another `GM_*`-compatible userscript manager such as Violentmonkey).

### 2. Install the Script
- **Option 1: Greasy Fork (Recommended)**  
  Visit the [Greasy Fork script page](https://greasyfork.org/zh-CN/scripts/605614-%E4%B8%8A%E4%BC%A0%E5%9B%BE%E7%89%87%E5%88%B0-cloudinary) and click **Install this script**.
- **Option 2: Direct from GitHub**  
  Open [upload-image-to-cloudinary.user.js](https://raw.githubusercontent.com/Phinsin666/upload-image-to-cloudinary/main/upload-image-to-cloudinary.user.js) and confirm installation in Tampermonkey.

---

## ⚙️ Configuration

Before your first upload, configure your Cloudinary API credentials:

1. Sign in to the [Cloudinary Console](https://console.cloudinary.com/) and navigate to **Settings → API Keys** to find:
   - **Cloud Name**
   - **API Key**
   - **API Secret**
2. Click the **Tampermonkey** toolbar icon → **上传图片到 Cloudinary** → **⚙️ Cloudinary 设置** (or simply trigger an upload and the settings modal will open automatically).
3. Enter your credentials and click **Save**.

### Settings Overview

| Option | Description | Default |
| --- | --- | --- |
| **Cloud Name** | Your Cloudinary cloud name (required) | *(empty)* |
| **API Key** | Your Cloudinary API key (required) | *(empty)* |
| **API Secret** | Your Cloudinary API secret, used locally to sign uploads (required) | *(empty)* |
| **Folder** | Destination folder in Cloudinary (optional) | `simpread` |
| **Copy Format** | Clipboard format after upload: `url` / `markdown` / `html` / `none` | `url` |
| **Hover Button** | Show the floating `☁️ 上传` button when hovering over images | `on` |

> [!TIP]
> On your first upload from a domain, Tampermonkey may prompt you to allow cross-origin requests (`@connect`). Choose **Always allow** to avoid repeated prompts.

---

## 🚀 Usage

| Method | Action |
| --- | --- |
| **Hover Button** | Hover over an image → click the `☁️ 上传` button in the top-right corner |
| **Modifier + Right-Click** | macOS: `⌘ Command + Right-Click` / Windows & Linux: `Ctrl + Right-Click` |
| **Context Menu** | Right-click an image → `Tampermonkey` → `☁️ 上传此图片到 Cloudinary` |
| **Shortcut** | Hover over an image → press `Alt + Shift + U` |

Once uploaded, a green toast notification displays the clickable Cloudinary URL and the formatted link is copied to your clipboard.

---

## 🔒 Privacy & Security

- No analytics, tracking, or third-party proxy servers.
- Your `Cloud Name`, `API Key`, and `API Secret` are stored exclusively in Tampermonkey's local storage and are only used to send signed upload requests directly to `https://api.cloudinary.com`.

## 📄 License

[MIT](LICENSE)
