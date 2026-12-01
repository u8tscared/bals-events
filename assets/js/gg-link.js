/* BAL'S Events × Growth Gusto : ce que le site envoie à Growth Gusto (commande, réservation, demande de devis, bon cadeau).
   Aujourd'hui (démo commerciale) : chaque envoi arrive en direct dans la démo Growth Gusto de BAL'S Events, ouverte depuis l'admin Growth Gusto,
   et le client vit le vrai parcours Growth Gusto (Marceau 2026-12-01, « comme Casa Innocenti ») : sous la confirmation, le suivi en direct
   (« Demande envoyée » → « C'est accepté » → « C'est prêt ! », la table confirmée), le lien vers la vraie page de suivi Growth Gusto et les
   vrais e-mails, marqués « démo » (functions/src/demoSuivi.js). Pas d'e-mail dans le formulaire : le bloc de suivi le propose.
   Le jour où BAL'S Events a son compte : <meta name="gg-r" content="<identifiant de l'établissement>"> et les mêmes envois passent par les
   pages de Growth Gusto (commande en ligne, réservation), sans rien changer au site (w/gg-site-kit.js GGKit.send). ?gg=off coupe la liaison (maquette seule).
   Même fichier pour tous les sites de démo (seuls CHAN et le nom changent) : docs/SITES-RELIES.md. */
(function () {
  "use strict";
  const PROJECT = "growth-gusto", KEY = "AIzaSyDHXVawSF20v0orKpr7CpazVkOFQ9F58o0", CHAN = "bals-events";
  const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/demoLive/${CHAN}`;
  const APP = "https://app.growthgusto.fr";
  const off = /[?&]gg=off\b/.test(location.search) || /claude/.test(location.hostname);
  const rnd = (A, n) => { let s = ""; const r = new Uint32Array(n); crypto.getRandomValues(r); r.forEach((x) => (s += A[x % A.length])); return s; };
  const ref = () => rnd("23456789ABCDEFGHJKLMNPQRSTUVWXYZ", 5);
  const docId = () => rnd("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", 20);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const mailOk = (e) => /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(e || "") && e.length <= 120;
  const TRK = {}; /* ref → { id, kind, url, email } : the orders and bookings sent from this page, with their tracking */

  async function post(kind, data) {
    /* l'établissement est en direct (<meta name="gg-r">, w/gg-site-kit.js) : la commande part dans Growth Gusto, la réservation s'y fait */
    if (window.GGKit && GGKit.live) { const r = await GGKit.send(kind, data); if (r) return r; }
    const rf = ref(), id = docId(), at = Date.now();
    const p = JSON.stringify({ ...data, ref: rf, src: location.hostname || "site" }).slice(0, 7900);
    if (off) { await new Promise((r) => setTimeout(r, 600)); return { ok: true, ref: rf, demo: true }; }
    const body = { fields: { kind: { stringValue: kind }, at: { integerValue: String(at) }, p: { stringValue: p } } };
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(`${DOCS}/items?documentId=${id}&key=${KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctl.signal });
      clearTimeout(t);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const out = { ok: true, ref: rf, id };
      if (kind === "commande" || kind === "resa") {
        out.track = kind === "resa" ? `${APP}/reserver/?r=demo:${CHAN}&b=${id}&k=demo` : `${APP}/commande/?r=demo:${CHAN}&o=${id}&k=demo`;
        TRK[rf] = { id, kind, url: out.track, email: mailOk(String(data.email || "").trim()) ? String(data.email).trim() : "", st: "", at };
        watch(rf);
      }
      return out;
    } catch (e) { clearTimeout(t); console.warn("Growth Gusto", e); return { ok: false, ref: rf }; }
  }
  /* la signature Growth Gusto (w/gg-signe.js) : le bouton cliqué montre le G qui tourne et « Envoi sécurisé » pendant l'envoi */
  async function send(kind, data) {
    const S = window.GGSigne, b = S && S.lastButton && S.lastButton(), t0 = Date.now();
    if (b) S.busy(b, true);
    try { const r = await post(kind, data); const w = 650 - (Date.now() - t0); if (b && w > 0) await new Promise((ok) => setTimeout(ok, w)); return r; }
    finally { if (b) S.busy(b, false); }
  }

  /* ───────── le suivi en direct, sous la confirmation du site (comme Casa Innocenti) ───────── */
  const ST = {
    commande: { demande: ["Demande envoyée", "L'établissement vérifie et vous confirme l'heure. Ce bloc change tout seul."], nouvelle: ["C'est accepté !", ""], prep: ["En préparation", "On s'en occupe."],
      prete: ["C'est prêt !", "Votre commande vous attend."], route: ["En route", "Le livreur arrive."], servie: ["Bonne dégustation !", "Merci pour votre commande."], annulee: ["Pas possible cette fois", ""], abandonnee: ["Commande annulée", ""] },
    resa: { "en ligne": ["Table confirmée", "On vous attend."], confirme: ["Table confirmée", "On vous attend."], avenir: ["Table confirmée", "On vous attend."], avalider: ["Demande envoyée", "L'établissement la valide et vous répond. Ce bloc change tout seul."],
      annule: ["Réservation annulée", ""], refuse: ["Demande refusée", ""], arrive: ["Merci de votre venue !", ""], noshow: ["Réservation non honorée", ""] },
  };
  function css() {
    if (document.getElementById("gg-trk-css")) return; const s = document.createElement("style"); s.id = "gg-trk-css";
    s.textContent = `.gg-trk{margin:14px 0 2px;padding:14px 16px;border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:16px;text-align:left;display:grid;gap:8px;font-size:14px;line-height:1.4}
.gg-trk .t{display:flex;align-items:center;gap:10px;font-weight:700;font-size:16px}.gg-trk .t i{flex:none;width:9px;height:9px;border-radius:50%;background:#2E9E5B;box-shadow:0 0 0 4px rgba(46,158,91,.2)}
.gg-trk.wait .t i{background:#E0A526;box-shadow:0 0 0 4px rgba(224,165,38,.22);animation:ggtk 1.2s infinite}.gg-trk.off .t i{background:#C8432A;box-shadow:0 0 0 4px rgba(200,67,42,.2)}
.gg-trk .s{opacity:.78}.gg-trk .a{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.gg-trk .go{display:inline-flex;align-items:center;gap:6px;padding:10px 14px;border-radius:999px;border:1px solid currentColor;color:inherit;text-decoration:none;font-weight:700;font-size:14px}
.gg-trk form{display:flex;gap:6px;flex-wrap:wrap}.gg-trk input{flex:1 1 180px;min-width:0;padding:10px 12px;border-radius:12px;border:1px solid color-mix(in srgb,currentColor 25%,transparent);background:transparent;color:inherit;font:inherit}
.gg-trk form button{padding:10px 14px;border-radius:12px;border:0;background:#5B2BFF;color:#fff;font:inherit;font-weight:700;cursor:pointer}.gg-trk form button[disabled]{opacity:.5}
.gg-trk .m{font-size:13px;opacity:.75}.gg-trk .d{display:flex;align-items:center;gap:6px;font-size:11.5px;letter-spacing:.02em;opacity:.7}.gg-trk .d img{width:14px;height:14px}
@keyframes ggtk{50%{opacity:.35}}@media(prefers-reduced-motion:reduce){.gg-trk.wait .t i{animation:none}}`;
    document.head.appendChild(s);
  }
  const words = (T) => {
    const L = (ST[T.kind] || {})[T.st] || (T.kind === "resa" ? ST.resa["en ligne"] : ST.commande.demande);
    let s = L[1]; const okH = T.okSlot ? String(T.okSlot).replace(":", " h ") : "";
    if (T.kind === "commande" && T.st === "nouvelle") s = (okH ? `Elle sera prête à ${okH}.` : "Votre commande est acceptée.") + (T.okMsg ? ` « ${T.okMsg} »` : "");
    if (T.kind === "commande" && T.st === "prep" && okH) s = `Prête à ${okH}.`;
    if (/annul|refus/.test(T.st) && T.why) s = `« ${T.why} »`;
    return [L[0], s, T.st === "demande" || T.st === "avalider" || !T.st ? "wait" : /annul|refus|abandon|noshow/.test(T.st) ? "off" : ""];
  };
  function html(rf) {
    const T = TRK[rf], [h, s, cl] = words(T);
    const mail = T.email ? `<div class="m">E-mail de test envoyé à ${esc(T.email)} : c'est ce que reçoit le client.</div>`
      : `<form data-gg-mail="${rf}"><input type="email" required autocomplete="email" placeholder="Votre e-mail, pour recevoir la confirmation"><button type="submit">Recevoir</button></form>`;
    return `<div class="gg-trk ${cl}" data-gg-trk="${rf}" role="status" aria-live="polite"><div class="t"><i></i>${esc(h)}</div>${s ? `<div class="s">${esc(s)}</div>` : ""}
<div class="a"><a class="go" href="${esc(T.url)}" target="_blank" rel="noopener">${T.kind === "resa" ? "Voir ma réservation" : "Suivre ma commande"} →</a></div>${mail}
<div class="d"><img src="${APP}/icons/icon-192.png" alt="">Démo Growth Gusto · rien n'est vraiment commandé ni réservé</div></div>`;
  }
  /* the confirmation the site just drew shows the reference (the Growth Gusto stamp, or its own « ref »): the block goes right under it */
  function place(rf) {
    const box = document.querySelector(`[data-gg-trk="${rf}"]`); if (box) return true;
    const cands = [...document.querySelectorAll(".ggs-stamp, .ref, .tk-ref, [class*=ref]")].filter((e) => (e.textContent || "").includes(rf) && e.offsetParent !== null);
    const at = cands[cands.length - 1]; if (!at) return false;
    css(); (at.closest("p, li") || at).insertAdjacentHTML("afterend", html(rf)); return true;
  }
  function paint(rf) { const box = document.querySelector(`[data-gg-trk="${rf}"]`); if (!box) return; const f = box.querySelector("form"), v = f && f.querySelector("input").value; box.outerHTML = html(rf); if (v) { const n = document.querySelector(`[data-gg-mail="${rf}"] input`); if (n) n.value = v; } }
  function watch(rf) {
    let n = 0; const mo = new MutationObserver(() => { if (place(rf)) { /* the site may redraw: keep watching a little */ } });
    mo.observe(document.body, { childList: true, subtree: true }); setTimeout(() => mo.disconnect(), 120000);
    const tick = () => { place(rf); if (++n < 40) setTimeout(tick, 250); }; tick();
    poll(rf);
  }
  const val = (f) => (f ? f.stringValue ?? (f.integerValue != null ? +f.integerValue : f.doubleValue ?? f.booleanValue ?? null) : null);
  function chime() { try { const A = new (window.AudioContext || window.webkitAudioContext)(); [660, 880].forEach((f, i) => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.0001, A.currentTime + i * .18); g.gain.exponentialRampToValueAtTime(.1, A.currentTime + i * .18 + .02); g.gain.exponentialRampToValueAtTime(.0001, A.currentTime + i * .18 + .5); o.connect(g).connect(A.destination); o.start(A.currentTime + i * .18); o.stop(A.currentTime + i * .18 + .55); }); } catch (e) {} }
  async function poll(rf) {
    const T = TRK[rf]; if (!T) return;
    try {
      const r = await fetch(`${DOCS}/track/${T.id}?key=${KEY}`, { cache: "no-store" });
      if (r.ok) { const F = (await r.json()).fields || {}; const st = val(F.st) || "";
        ["okSlot", "okMsg", "why"].forEach((k) => { T[k] = val(F[k]) || ""; });
        if (st && st !== T.st) { const was = T.st; T.st = st; paint(rf); if (was) { chime(); try { navigator.vibrate && navigator.vibrate([40, 30, 40]); } catch (e) {} } } }
    } catch (e) {}
    const end = /servie|annul|refus|abandon|arrive|noshow/.test(T.st) || Date.now() - T.at > 3 * 3600e3;
    if (!end) setTimeout(() => poll(rf), document.hidden ? 20000 : 5000);
  }
  /* the client gives an e-mail after sending: demoLive/{chan}/mail/{id} (once), the server sends the e-mail of the step */
  document.addEventListener("submit", async (e) => {
    const f = e.target.closest && e.target.closest("[data-gg-mail]"); if (!f) return; e.preventDefault();
    const rf = f.dataset.ggMail, T = TRK[rf], inp = f.querySelector("input"), b = f.querySelector("button"), em = String(inp.value || "").trim();
    if (!T || !mailOk(em)) { inp.focus(); return; }
    b.disabled = true; b.textContent = "Envoi…";
    const body = JSON.stringify({ fields: { email: { stringValue: em }, at: { integerValue: String(Date.now()) } } });
    for (let i = 0; i < 4; i++) { /* the tracking card is written by the server a second after the order: try again a little later */
      try { const r = await fetch(`${DOCS}/mail?documentId=${T.id}&key=${KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, body }); if (r.ok || r.status === 409) { T.email = em; paint(rf); return; } } catch (x) {}
      await new Promise((ok) => setTimeout(ok, 1500));
    }
    b.disabled = false; b.textContent = "Réessayer";
  });

  /* le tampon « Vérifiée par Growth Gusto » sur la confirmation, la signature sous un bouton (rien si gg-signe.js manque) */
  window.ggRef = (word, ref, m) => (window.GGSigne ? GGSigne.stamp(ref, { solo: true, m: !!m }) : `<span class="ref">${word} ${ref}</span>`);
  window.ggSign = (kind) => (window.GGSigne ? GGSigne.sign(kind, { center: true }) : "");
  window.GGLink = { send, off, live: () => !!(window.GGKit && GGKit.live), track: (rf) => TRK[rf] || null };
})();
