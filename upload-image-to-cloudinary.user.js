// ==UserScript==
// @name         上传图片到 Cloudinary
// @version      1.2.0
// @description  在网页图片上右键 → Tampermonkey → 上传到 Cloudinary，完成后自动复制图床链接
// @author       Phinsin
// @license      MIT
// @homepageURL  https://github.com/Phinsin666/upload-image-to-cloudinary
// @supportURL   https://github.com/Phinsin666/upload-image-to-cloudinary/issues
// @match        *://*/*
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        GM_setClipboard
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_notification
// @connect      api.cloudinary.com
// @connect      *
// @run-at       document-start
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  /* ---------------- 配置 ---------------- */
  const DEFAULTS = {
    cloudName: '',
    apiKey: '',
    apiSecret: '',
    folder: 'simpread',
    copyFormat: 'url', // url | markdown | html | none
    hoverButton: 'on', // on | off
  };
  const cfg = () => Object.assign({}, DEFAULTS, GM_getValue('cfg', {}));
  const saveCfg = (c) => GM_setValue('cfg', c);
  const configured = (c) => c.cloudName && c.apiKey && c.apiSecret;

  /* ---------------- 记录右键的图片 ---------------- */
  const IS_MAC = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
  let lastImage = null; // { src, alt }
  let hoverImage = null;

  function cssBgUrl(el) {
    const bg = getComputedStyle(el).backgroundImage;
    const m = bg && bg.match(/url\(["']?(.*?)["']?\)/);
    return m ? m[1] : null;
  }

  function imageFromElement(el) {
    if (!el || el.nodeType !== 1) return null;
    if (el.tagName === 'IMG') return { src: el.currentSrc || el.src, alt: el.alt || '' };
    if (el.tagName === 'PICTURE') {
      const img = el.querySelector('img');
      if (img) return imageFromElement(img);
    }
    if (el.tagName === 'image' && el.href) { // SVG <image>
      return { src: el.href.baseVal, alt: '' };
    }
    if (el.tagName === 'VIDEO' && el.poster) return { src: el.poster, alt: '' };
    const bg = cssBgUrl(el);
    if (bg) return { src: bg, alt: '' };
    return null;
  }

  // 图片常被透明遮罩层盖住，所以按坐标把该点下所有元素都找一遍
  function findImageAt(e) {
    const direct = imageFromElement(e.target);
    if (direct) return direct;
    const stack = document.elementsFromPoint(e.clientX, e.clientY);
    for (const el of stack) {
      const r = imageFromElement(el);
      if (r) return r;
    }
    return null;
  }

  document.addEventListener('contextmenu', (e) => {
    lastImage = findImageAt(e);
    // Mac: ⌘ Command+右键 / Windows: Ctrl+右键 —— 不弹菜单，直接上传
    const mod = IS_MAC ? e.metaKey : e.ctrlKey;
    if (mod && lastImage) {
      e.preventDefault();
      e.stopPropagation();
      upload(lastImage);
    }
  }, true);

  document.addEventListener('mouseover', (e) => {
    const r = imageFromElement(e.target);
    if (r) hoverImage = r;
    if (cfg().hoverButton === 'on') maybeShowHoverBtn(e.target);
  }, true);

  /* ---------------- 悬停按钮：鼠标移到图片上，右上角出现 ☁️，点一下即上传 ---------------- */
  let hoverBtn, hoverTarget, hideTimer;
  const MIN_SIZE = 100;

  function getHoverBtn() {
    if (hoverBtn) return hoverBtn;
    hoverBtn = document.createElement('button');
    hoverBtn.className = 'hover-btn';
    hoverBtn.textContent = '☁️ 上传';
    hoverBtn.title = '上传到 Cloudinary';
    hoverBtn.addEventListener('mouseenter', () => clearTimeout(hideTimer));
    hoverBtn.addEventListener('mouseleave', scheduleHide);
    hoverBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (hoverTarget) upload(imageFromElement(hoverTarget));
      hideHoverBtn();
    });
    root().appendChild(hoverBtn);
    return hoverBtn;
  }

  function maybeShowHoverBtn(el) {
    if (el === hoverBtn) return;
    if (!el || el.tagName !== 'IMG') return;
    const rect = el.getBoundingClientRect();
    if (rect.width < MIN_SIZE || rect.height < MIN_SIZE) return;
    clearTimeout(hideTimer);
    hoverTarget = el;
    const btn = getHoverBtn();
    btn.style.top = Math.max(rect.top, 0) + 8 + 'px';
    btn.style.left = Math.min(rect.right, window.innerWidth) - 8 - 74 + 'px';
    btn.style.display = 'block';
    el.addEventListener('mouseleave', scheduleHide, { once: true });
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideHoverBtn, 300);
  }

  function hideHoverBtn() {
    if (hoverBtn) hoverBtn.style.display = 'none';
    hoverTarget = null;
  }

  window.addEventListener('scroll', hideHoverBtn, { passive: true, capture: true });

  // 备用快捷键：鼠标停在图片上按 Alt+Shift+U
  document.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && e.code === 'KeyU') {
      e.preventDefault();
      if (hoverImage) upload(hoverImage);
      else toast('鼠标请先移到图片上', 'error');
    }
  }, true);

  /* ---------------- 菜单（会出现在右键菜单 Tampermonkey 子菜单中） ---------------- */
  GM_registerMenuCommand('☁️ 上传此图片到 Cloudinary', () => {
    if (!lastImage) return toast('请先在图片上点右键，再选择本菜单', 'error');
    upload(lastImage);
  });
  GM_registerMenuCommand('⚙️ Cloudinary 设置', openSettings);

  /* ---------------- 上传流程 ---------------- */
  async function upload(img) {
    const c = cfg();
    if (!configured(c)) {
      toast('请先填写 Cloudinary 配置', 'error');
      return openSettings();
    }
    const src = absUrl(img.src);
    const t = toast('正在上传到 Cloudinary…', 'loading', 0);
    try {
      let file;
      try {
        // 先在本地下载（带 Referer，可绕过防盗链 / 支持内网图片）
        file = await fetchAsDataURL(src);
      } catch (err) {
        console.warn('[Cloudinary] 本地获取失败，改由 Cloudinary 远程抓取：', err);
        if (!/^https?:/i.test(src)) throw err;
        file = src; // Cloudinary 支持直接传图片 URL
      }
      const res = await cloudinaryUpload(file, c);
      const text = formatLink(res.secure_url, img.alt, c.copyFormat);
      if (text) GM_setClipboard(text, 'text');
      t.remove();
      toast(
        `上传成功${text ? '，已复制到剪贴板' : ''}<br><a href="${res.secure_url}" target="_blank">${res.secure_url}</a>`,
        'success', 6000
      );
    } catch (err) {
      t.remove();
      console.error('[Cloudinary]', err);
      toast('上传失败：' + (err.message || err), 'error', 8000);
    }
  }

  function absUrl(u) {
    try { return new URL(u, location.href).href; } catch { return u; }
  }

  function formatLink(url, alt, fmt) {
    switch (fmt) {
      case 'markdown': return `![${alt || ''}](${url})`;
      case 'html': return `<img src="${url}" alt="${(alt || '').replace(/"/g, '&quot;')}">`;
      case 'none': return '';
      default: return url;
    }
  }

  function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }

  async function fetchAsDataURL(src) {
    if (src.startsWith('data:')) return src;
    if (src.startsWith('blob:')) {
      const blob = await (await fetch(src)).blob();
      return blobToDataURL(blob);
    }
    const blob = await new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url: src,
        responseType: 'blob',
        headers: { Referer: location.href },
        timeout: 30000,
        onload: (r) => {
          if (r.status >= 200 && r.status < 300 && r.response && r.response.size > 0) resolve(r.response);
          else reject(new Error('下载图片失败 HTTP ' + r.status));
        },
        onerror: () => reject(new Error('下载图片网络错误')),
        ontimeout: () => reject(new Error('下载图片超时')),
      });
    });
    return blobToDataURL(blob);
  }

  async function cloudinaryUpload(file, c) {
    const timestamp = Math.floor(Date.now() / 1000);
    const signed = { timestamp };
    if (c.folder) signed.folder = c.folder.trim();
    const toSign = Object.keys(signed).sort().map((k) => `${k}=${signed[k]}`).join('&');
    const signature = await sha1Hex(toSign + c.apiSecret);

    const body = new URLSearchParams({ ...signed, api_key: c.apiKey, signature, file });
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'POST',
        url: `https://api.cloudinary.com/v1_1/${encodeURIComponent(c.cloudName)}/image/upload`,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        data: body.toString(),
        timeout: 120000,
        onload: (r) => {
          let json = {};
          try { json = JSON.parse(r.responseText); } catch {}
          if (r.status === 200 && json.secure_url) resolve(json);
          else reject(new Error((json.error && json.error.message) || 'HTTP ' + r.status));
        },
        onerror: () => reject(new Error('无法连接 Cloudinary')),
        ontimeout: () => reject(new Error('上传超时')),
      });
    });
  }

  /* ---------------- SHA-1（http 页面没有 crypto.subtle，所以自带实现） ---------------- */
  async function sha1Hex(str) {
    const bytes = new TextEncoder().encode(str);
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-1', bytes);
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return sha1Fallback(bytes);
  }

  function sha1Fallback(bytes) {
    const ml = bytes.length * 8;
    const withOne = bytes.length + 1;
    const total = Math.ceil((withOne + 8) / 64) * 64;
    const msg = new Uint8Array(total);
    msg.set(bytes);
    msg[bytes.length] = 0x80;
    const dv = new DataView(msg.buffer);
    dv.setUint32(total - 8, Math.floor(ml / 0x100000000));
    dv.setUint32(total - 4, ml >>> 0);
    let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
    const w = new Uint32Array(80);
    const rol = (x, n) => (x << n) | (x >>> (32 - n));
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
      for (let i = 16; i < 80; i++) w[i] = rol(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
      let a = h0, b = h1, c = h2, d = h3, e = h4;
      for (let i = 0; i < 80; i++) {
        let f, k;
        if (i < 20) { f = (b & c) | (~b & d); k = 0x5a827999; }
        else if (i < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
        else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
        else { f = b ^ c ^ d; k = 0xca62c1d6; }
        const t = (rol(a, 5) + f + e + k + w[i]) >>> 0;
        e = d; d = c; c = rol(b, 30) >>> 0; b = a; a = t;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0;
      h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    return [h0, h1, h2, h3, h4].map((x) => x.toString(16).padStart(8, '0')).join('');
  }

  /* ---------------- UI：提示 + 设置面板（Shadow DOM 隔离页面样式） ---------------- */
  let shadow;
  function root() {
    if (shadow) return shadow;
    const host = document.createElement('div');
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;top:0;left:0;';
    (document.body || document.documentElement).appendChild(host);
    shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>
      .toasts{position:fixed;top:16px;right:16px;display:flex;flex-direction:column;gap:8px;max-width:360px}
      .toast{font:14px/1.5 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:#fff;background:#333;
        padding:10px 14px;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.3);word-break:break-all}
      .toast a{color:#9cd2ff}
      .success{background:#2e7d32}.error{background:#c62828}.loading{background:#3949ab}
      .mask{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center}
      .panel{font:14px/1.6 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:#232323;color:#eee;
        width:min(420px,calc(100vw - 32px));border-radius:10px;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.5)}
      .hd{background:#5fb0f5;color:#fff;font-size:17px;padding:14px 20px}
      .bd{padding:16px 20px;display:flex;flex-direction:column;gap:12px}
      label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:#bbb}
      input,select{font:inherit;color:#eee;background:#1a1a1a;border:1px solid #444;border-radius:6px;padding:7px 9px}
      input:focus,select:focus{outline:none;border-color:#5fb0f5}
      .ft{display:flex;justify-content:flex-end;gap:10px;padding:0 20px 18px}
      button{font:inherit;border:0;border-radius:6px;padding:7px 16px;cursor:pointer}
      .primary{background:#3f51b5;color:#fff}.ghost{background:transparent;color:#aaa}
      .tip{font-size:12px;color:#888}
      .hover-btn{display:none;position:fixed;width:74px;padding:4px 0;border-radius:14px;
        font:12px/1.4 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:#fff;
        background:rgba(30,30,30,.75);border:1px solid rgba(255,255,255,.25);backdrop-filter:blur(4px);
        box-shadow:0 2px 8px rgba(0,0,0,.3);cursor:pointer}
      .hover-btn:hover{background:#3f51b5}
    </style><div class="toasts"></div>`;
    return shadow;
  }

  function toast(html, type = '', ms = 3500) {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = html;
    root().querySelector('.toasts').appendChild(el);
    if (ms) setTimeout(() => el.remove(), ms);
    return el;
  }

  function openSettings() {
    const c = cfg();
    const mask = document.createElement('div');
    mask.className = 'mask';
    mask.innerHTML = `
      <div class="panel">
        <div class="hd">Cloudinary 图床设置</div>
        <div class="bd">
          <label>Cloud Name<input name="cloudName"></label>
          <label>API Key<input name="apiKey"></label>
          <label>API Secret<input name="apiSecret" type="password"></label>
          <label>上传文件夹（可留空）<input name="folder"></label>
          <label>上传后复制
            <select name="copyFormat">
              <option value="url">图片链接</option>
              <option value="markdown">Markdown</option>
              <option value="html">HTML &lt;img&gt;</option>
              <option value="none">不复制</option>
            </select>
          </label>
          <label>图片悬停时显示「☁️ 上传」按钮
            <select name="hoverButton">
              <option value="on">显示</option>
              <option value="off">不显示</option>
            </select>
          </label>
          <div class="tip">快捷方式：按住 ⌘ Command（Windows 为 Ctrl）再右键图片，直接上传。</div>
          <div class="tip">在 Cloudinary 控制台 → Settings → API Keys 获取。配置仅保存在本地 Tampermonkey 中。</div>
        </div>
        <div class="ft">
          <button class="ghost" data-act="cancel">关闭</button>
          <button class="primary" data-act="save">保存</button>
        </div>
      </div>`;
    for (const k of Object.keys(DEFAULTS)) mask.querySelector(`[name=${k}]`).value = c[k];
    mask.addEventListener('click', (e) => {
      const act = e.target.dataset && e.target.dataset.act;
      if (e.target === mask || act === 'cancel') mask.remove();
      if (act === 'save') {
        const n = {};
        for (const k of Object.keys(DEFAULTS)) n[k] = mask.querySelector(`[name=${k}]`).value.trim();
        saveCfg(n);
        mask.remove();
        toast('设置已保存', 'success');
      }
    });
    root().appendChild(mask);
  }
})();
