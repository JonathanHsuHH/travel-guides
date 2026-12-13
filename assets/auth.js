// Client-side AES-256-GCM vault decryptor (Web Crypto API)
// Uses sessionStorage by default, or localStorage when "remember" is checked.
(function () {
  const SESSION_KEY = "tg_auth_session_v1";
  const PERSIST_KEY = "tg_auth_persist_v1";

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function decryptVault(username, password) {
    const vault = window.TRAVEL_VAULT;
    if (!vault || !vault.ct) {
      throw new Error("行程数据尚未加载，请刷新页面重试");
    }
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("当前浏览器环境不支持安全解密，请通过 https 网址或现代浏览器打开");
    }

    const u = String(username || "").trim().toLowerCase();
    const p = String(password || "");
    if (!u || !p) {
      throw new Error("请输入账号和密码");
    }

    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      enc.encode(`${u}:${p}`),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    const aesKey = await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: b64ToBytes(vault.salt),
        iterations: vault.iter,
        hash: "SHA-256"
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );

    let plainBuf;
    try {
      plainBuf = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: b64ToBytes(vault.iv) },
        aesKey,
        b64ToBytes(vault.ct)
      );
    } catch (_) {
      throw new Error("账号或密码不正确");
    }

    const jsonStr = new TextDecoder().decode(plainBuf);
    return JSON.parse(jsonStr);
  }

  function saveCreds(username, password, remember) {
    const raw = JSON.stringify({ u: username.trim().toLowerCase(), p: password });
    try {
      sessionStorage.setItem(SESSION_KEY, raw);
      if (remember) localStorage.setItem(PERSIST_KEY, raw);
      else localStorage.removeItem(PERSIST_KEY);
    } catch (_) {}
  }

  function loadCreds() {
    try {
      const s = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(PERSIST_KEY);
      if (!s) return null;
      return JSON.parse(s);
    } catch (_) {
      return null;
    }
  }

  function logout() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(PERSIST_KEY);
    } catch (_) {}
    window.location.reload();
  }

  function mountLoginGate(onSuccess) {
    const overlay = document.createElement("div");
    overlay.className = "auth-gate";
    overlay.id = "authGate";
    overlay.innerHTML = `
      <div class="auth-card">
        <div class="auth-icon" aria-hidden="true">
          <svg class="ico" viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>
        </div>
        <h1>私密旅行地图册</h1>
        <p class="auth-sub">包含私人出行路线与住宿安排，请输入账号密码查看。</p>
        <form id="authForm" autocomplete="on">
          <label class="auth-field">
            <span>账号</span>
            <input type="text" id="authUser" name="username" autocomplete="username" placeholder="请输入账号" required />
          </label>
          <label class="auth-field">
            <span>密码</span>
            <input type="password" id="authPass" name="password" autocomplete="current-password" placeholder="请输入密码" required />
          </label>
          <label class="auth-remember">
            <input type="checkbox" id="authRemember" checked />
            <span>在本设备保持登录</span>
          </label>
          <div class="auth-error" id="authError" role="alert"></div>
          <button type="submit" class="auth-submit" id="authBtn">进入地图册</button>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);

    const form = overlay.querySelector("#authForm");
    const userEl = overlay.querySelector("#authUser");
    const passEl = overlay.querySelector("#authPass");
    const remEl = overlay.querySelector("#authRemember");
    const errEl = overlay.querySelector("#authError");
    const btnEl = overlay.querySelector("#authBtn");

    form.addEventListener("submit", async e => {
      e.preventDefault();
      errEl.textContent = "";
      btnEl.disabled = true;
      btnEl.textContent = "正在验证...";
      try {
        const data = await decryptVault(userEl.value, passEl.value);
        saveCreds(userEl.value, passEl.value, remEl.checked);
        overlay.remove();
        onSuccess(data);
      } catch (err) {
        errEl.textContent = err.message || "账号或密码不正确";
        btnEl.disabled = false;
        btnEl.textContent = "进入地图册";
        passEl.select();
      }
    });

    setTimeout(() => userEl.focus(), 60);
  }

  async function requireAuth(onUnlocked) {
    const saved = loadCreds();
    if (saved && saved.u && saved.p) {
      try {
        const data = await decryptVault(saved.u, saved.p);
        onUnlocked(data);
        return;
      } catch (_) {
        try {
          sessionStorage.removeItem(SESSION_KEY);
          localStorage.removeItem(PERSIST_KEY);
        } catch (_) {}
      }
    }
    mountLoginGate(onUnlocked);
  }

  window.TravelAuth = { requireAuth, logout };
})();
