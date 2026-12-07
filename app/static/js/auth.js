/* IDrive auth.js - sign-in modal, token handling, progress sync.
   Progress blob merge rules (documented):
   - seen: union; box/wrong: per-key max; best/played/mock fields: max;
   - tq: per-topic [max correct, max total]; lang: local wins; v: bumped.
   Max-based counters avoid double-counting the same attempts on two devices. */
(() => {
"use strict";
const A = { user: null, syncing: false, putTimer: null, version: 0 };
function iauthUrl(next) {
  let theme = document.documentElement.dataset.theme || "";
  try { theme = theme || localStorage.getItem("idrive-theme") || ""; } catch (_) {}
  theme = theme === "light" ? "daylight" : "aurora";
  return "https://iauth.ibhax.com/sso/login?app=idrive&theme=" + theme + "&next=" + encodeURIComponent(next);
}

A.signedIn = () => !!A.user;
A.isAdmin = () => !!(A.user && A.user.role === "admin");

A.chipHtml = () => {
  if (A.user) {
    const init = (A.user.name || A.user.email || "?").trim()[0].toUpperCase();
    const adm = A.isAdmin() ? `<a class="themebtn adminbtn" href="#admin" aria-label="${I18n.attr(I18n.u("tAdmin"))}" title="${I18n.attr(I18n.u("tAdmin"))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg></a>` : "";
    return adm + `<button class="authchip" data-act="account"><span class="dotu">${esc(init)}</span><span>${esc(A.user.name || A.user.email)}</span></button>`;
  }
  return `<button class="authchip" data-act="signin">${esc(I18n.u("signIn"))}</button>`;
};

A.renderChip = () => { const s = document.getElementById("authSlot"); if (s) s.innerHTML = A.chipHtml(); };

A.openModal = (mode) => {
  const next = location.origin + location.pathname + location.search + location.hash;
  location.assign(iauthUrl(next));
  return;
  const m = document.getElementById("amodal"), card = document.getElementById("acard");
  mode = mode || "login";
  const isLogin = mode === "login";
  card.innerHTML = `
    <div class="atabs" role="tablist">
      <button class="${isLogin ? "on" : ""}" data-amode="login" role="tab">${esc(I18n.u("signIn"))}</button>
      <button class="${!isLogin ? "on" : ""}" data-amode="register" role="tab">${esc(I18n.u("signUp"))}</button>
    </div>
    <h2>${esc(isLogin ? I18n.u("signIn") : I18n.u("createAcct"))}</h2>
    ${!isLogin ? `<div class="afield"><label for="aname">${esc(I18n.u("yourName"))}</label><input id="aname" autocomplete="name" maxlength="128"></div>` : ""}
    <div class="afield"><label for="aemail">${esc(I18n.u("email"))}</label><input id="aemail" type="email" autocomplete="email" maxlength="254"></div>
    <div class="afield"><label for="apw">${esc(I18n.u("password"))}</label>
      <div class="pwrow"><input id="apw" type="password" autocomplete="${isLogin ? "current-password" : "new-password"}"><button type="button" class="pwreveal" id="pwrev">${esc(I18n.u("show"))}</button></div>
      ${!isLogin ? `<div class="pwmeter"><i id="pwm"></i></div>` : ""}
    </div>
    <div class="aerr" id="aerr" role="alert"></div>
    <div class="row"><button class="btn primary big" id="ago">${esc(isLogin ? I18n.u("signIn") : I18n.u("createAcct"))}</button><button class="btn" id="aclose">${esc(I18n.u("close"))}</button></div>
    <div class="gzone" id="gzone"><div class="adiv"><span>${esc(I18n.u("or"))}</span></div><a class="google-auth-btn" id="gbtn" href="${iauthUrl("https://idrive.ibhax.com/")}"><svg class="google-mark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.66 5.94c4.48-4.14 7.12-10.24 7.12-17.59z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.66-5.94c-2.13 1.43-4.86 2.28-8.24 2.28-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span class="google-divider" aria-hidden="true"></span><span class="google-label">${esc(I18n.u("googleContinue"))}</span></a></div>
    ${isLogin ? `<a class="btn" href="${iauthUrl("https://idrive.ibhax.com/")}" style="display:block;text-align:center;margin-top:10px">${esc(I18n.u("passkeyUse"))}</a>` : ""}
    <p class="muted">${esc(I18n.u("authNote"))}</p>`;
  m.hidden = false;
  m.classList.add("opening");
  requestAnimationFrame(() => requestAnimationFrame(() => m.classList.remove("opening")));
  const pw = card.querySelector("#apw");
  card.querySelector("#pwrev").onclick = () => { pw.type = pw.type === "password" ? "text" : "password"; };
  if (!isLogin) {
    pw.oninput = () => {
      const meter = card.querySelector("#pwm");
      const v = pw.value;
      let s = 0;
      if (v.length >= 8) s++;
      if (v.length >= 12) s++;
      if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
      if (/\d/.test(v)) s++;
      if (/[^A-Za-z0-9]/.test(v)) s++;
      meter.style.width = (s / 5 * 100) + "%";
      meter.style.background = s <= 1 ? "var(--bad)" : s <= 3 ? "var(--signal)" : "var(--good)";
    };
  }
  card.querySelector("#aclose").onclick = A.closeModal;
  card.querySelector("#ago").onclick = () => A.submit(isLogin);
  card.onkeydown = (e) => { if (e.key === "Enter") A.submit(isLogin); };
  A.mountGoogle(card);
  setTimeout(() => { const f = card.querySelector(isLogin ? "#aemail" : "#aname") || pw; f && f.focus(); }, 60);
};

/* shared post-signin path for email/password and Google */
const USER_KEY = "idrive-user";
const keepUser = (u) => { try { u ? localStorage.setItem(USER_KEY, JSON.stringify(u)) : localStorage.removeItem(USER_KEY); } catch (e) {} };
const lastUser = () => { try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch (e) { return null; } };

A.finishAuth = async (r) => {
  Api.setToken(r.token);
  A.user = r.user;
  keepUser(r.user);
  A.closeModal();
  A.renderChip();
  Motion.toast(I18n.u("welcome") + (r.user.name ? ", " + r.user.name : ""));
  await A.syncFromServer();
  render();
};

/* ---------- Google sign-in (GIS button → POST /api/auth/google) ---------- */
let gcfgPromise = null;
A.gconfig = () => {
  if (!gcfgPromise) gcfgPromise = Api.get("/api/auth/config").catch(() => ({ google_client_id: "" }));
  return gcfgPromise;
};

A.onGoogle = async (resp) => {
  // Central IbhaX auth sets the parent-domain cookie so other apps open signed in too.
  try {
    const r = await fetch("https://ibhax.com/sso/google", {
      method: "POST", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential: resp.credential })
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.detail || "Google sign-in failed");
    location.reload();
  } catch (e) {
    const err = document.querySelector("#acard .aerr");
    if (err) err.textContent = e.message || I18n.u("networkErr");
  }
};

A.mountGoogle = async (card) => {
  const zone = card.querySelector("#gzone");
  if (!zone) return;
  const cfg = await A.gconfig();
  if (!cfg.google_client_id || !card.isConnected) { zone.hidden = true; return; }
  zone.hidden = false;
};

A.closeModal = () => {
  const m = document.getElementById("amodal");
  m.classList.add("closing");
  setTimeout(() => { m.hidden = true; m.classList.remove("closing"); }, 240);
};

A.submit = async (isLogin) => {
  const card = document.getElementById("acard"), err = card.querySelector("#aerr");
  const email = card.querySelector("#aemail").value.trim();
  const password = card.querySelector("#apw").value;
  const nameEl = card.querySelector("#aname");
  err.textContent = "";
  if (!email || !password) { err.textContent = I18n.u("fillAll"); return; }
  try {
    const r = isLogin
      ? await Api.post("/api/auth/login", { email, password })
      : await Api.post("/api/auth/register", { email, password, name: nameEl ? nameEl.value.trim() : "", attr: window.Analytics ? Analytics.attribution() : null });
    if (!isLogin) if (window.Analytics) Analytics.event("sign_up", { method: "email" });
    await A.finishAuth(r);
  } catch (e) {
    err.textContent = e.code === "rate_limited" ? I18n.u("tooMany") : e.code === "account_blocked" ? I18n.u("acctBlocked") : (e.code === "email_taken" ? I18n.u("emailTaken") : I18n.u("badLogin"));
  }
};

A.signOut = async () => {
  try { await Api.post("/api/auth/logout"); } catch (e) {}
  location.assign("https://iauth.ibhax.com/sso/logout?return=" + encodeURIComponent("https://ibhax.com/"));
  return;
  Api.setToken("");
  A.user = null;
  keepUser(null);
  A.version = 0;
  A.renderChip();
  Motion.toast(I18n.u("signedOut"));
  render();
};

/* local sign-out without calling the server (the account is gone) */
A.forget = async () => {
  Api.setToken("");
  A.user = null;
  keepUser(null);
  A.version = 0;
  A.renderChip();
};

A.restore = async () => {
  if (!Api.token()) {
    try {
      const r = await fetch("/api/auth/sso", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (r.ok) { const d = await r.json(); if (d.token) { Api.setToken(d.token); A.user = d.user; keepUser(d.user); } }
    } catch (e) {}
  }
  if (!Api.token()) { A.renderChip(); return; }
  try {
    A.user = await Api.get("/api/auth/me");
    keepUser(A.user);
    await A.syncFromServer();
  } catch (e) {
    if (e.status === 401) {          // the session really ended
      Api.setToken(""); A.user = null; keepUser(null);
    } else {
      A.user = lastUser();           // offline or server unreachable: stay signed in locally
    }
  }
  A.renderChip();
};

/* back online: push anything learned offline */
window.addEventListener("online", () => { if (A.user) A.syncFromServer(); });

/* ---------- progress sync ---------- */
A.mergeProgress = (local, server) => {
  const l = local || {}, s = server || {};
  const union = (a, b) => Object.assign({}, a, b);
  const maxMap = (a, b) => {
    const o = Object.assign({}, a);
    for (const k in b) o[k] = Math.max(o[k] || 0, b[k] || 0);
    return o;
  };
  const tq = Object.assign({}, l.tq || {});
  for (const k in (s.tq || {})) {
    const lv = tq[k] || [0, 0], sv = s.tq[k];
    tq[k] = [Math.max(lv[0], sv[0]), Math.max(lv[1], sv[1])];
  }
  const mock = Object.assign({ taken: 0, passed: 0, best: 0 }, l.mock || {});
  for (const k of ["taken", "passed", "best"]) mock[k] = Math.max(mock[k] || 0, ((s.mock || {})[k]) || 0);
  // curriculum fields: les per-key field max; bm latest |ts| wins (sign = on/off);
  // days/hz/lab/rq per-key max; rec local order first; secs max
  const les = Object.assign({}, s.les || {});
  for (const k in (l.les || {})) {
    const a = l.les[k] || {}, b = les[k] || {};
    les[k] = { d: Math.max(a.d || 0, b.d || 0), s: Math.max(a.s || 0, b.s || 0), n: Math.max(a.n || 0, b.n || 0) };
  }
  const bm = Object.assign({}, s.bm || {});
  for (const k in (l.bm || {})) if (Math.abs(l.bm[k]) >= Math.abs(bm[k] || 0)) bm[k] = l.bm[k];
  const lab = Object.assign({}, s.lab || {}, l.lab || {});
  if ((s.lab || {}).rt && (l.lab || {}).rt) lab.rt = Math.min(s.lab.rt, l.lab.rt);
  const rec = [...new Set([...(l.rec || []), ...(s.rec || [])])].slice(0, 8);
  return {
    les, bm, lab, rec,
    days: union(s.days, l.days),
    hz: maxMap(l.hz, s.hz),
    gm: maxMap(l.gm, s.gm),
    rq: maxMap(l.rq, s.rq),
    secs: Math.max(l.secs || 0, s.secs || 0),
    seen: union(s.seen, l.seen),
    box: maxMap(l.box, s.box),
    wrong: maxMap(l.wrong, s.wrong),
    best: Math.max(l.best || 0, s.best || 0),
    played: Math.max(l.played || 0, s.played || 0),
    lang: l.lang || s.lang || "both",
    mock, tq,
    v: Math.max(l.v || 1, s.v || 1),
  };
};

A.syncFromServer = async () => {
  if (!A.user) return;
  try {
    const r = await Api.get("/api/progress");
    A.version = r.version;
    const server = r.data || {};
    if (!Object.keys(server).length) {
      // server empty → push local
      await A.putToServer();
    } else {
      const merged = A.mergeProgress(P, server);
      Object.assign(P, merged);
      saveLocal();
      await A.putToServer();
    }
  } catch (e) { /* offline: stay local */ }
};

A.putToServer = async () => {
  if (!A.user) return;
  try {
    const r = await Api.put("/api/progress", { data: blobOf(P), version: A.version });
    A.version = r.version;
  } catch (e) {
    if (e.status === 409 && e.data && e.data.server) {
      // another device wrote meanwhile - re-merge and retry once
      const merged = A.mergeProgress(P, e.data.server.data);
      Object.assign(P, merged);
      saveLocal();
      A.version = e.data.server.version;
      try {
        const r2 = await Api.put("/api/progress", { data: blobOf(P), version: A.version });
        A.version = r2.version;
      } catch (e2) {}
    }
  }
};

A.queuePut = () => {
  if (!A.user) return;
  if (A.putTimer) clearTimeout(A.putTimer);
  A.putTimer = setTimeout(() => A.putToServer(), 1500);
};

A.resetServer = async () => {
  if (!A.user) return;
  try { const r = await Api.post("/api/progress/reset"); A.version = r.version; } catch (e) {}
};

/* progress blob to send - P minus nothing (same shape as source) */
function blobOf(p) {
  return { seen: p.seen || {}, box: p.box || {}, wrong: p.wrong || {}, best: p.best || 0, played: p.played || 0, lang: p.lang || "both", mock: p.mock || { taken: 0, passed: 0, best: 0 }, tq: p.tq || {},
    les: p.les || {}, bm: p.bm || {}, rec: p.rec || [], days: p.days || {}, rq: p.rq || {}, hz: p.hz || {}, lab: p.lab || {}, gm: p.gm || {}, secs: p.secs || 0, v: p.v || 1 };
}

window.Auth = A;
})();
