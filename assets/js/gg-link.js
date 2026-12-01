/* BAL'S × Growth Gusto : ce que le site envoie à Growth Gusto (commande, réservation, demande de devis).
   Aujourd'hui (démo commerciale) : chaque envoi arrive en direct dans la démo Growth Gusto de BAL'S, ouverte depuis l'admin Growth Gusto.
   Le jour où BAL'S a son compte : <meta name="gg-r" content="<identifiant de l'établissement>"> et les mêmes envois passent par les
   pages de Growth Gusto (commande en ligne, réservation), sans rien changer au site (w/gg-site-kit.js GGKit.send). ?gg=off coupe la liaison (maquette seule). */
(function () {
  "use strict";
  const PROJECT = "growth-gusto", KEY = "AIzaSyDHXVawSF20v0orKpr7CpazVkOFQ9F58o0", CHAN = "bals-events";
  const URL_ = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/demoLive/${CHAN}/items?key=${KEY}`;
  const off = /[?&]gg=off\b/.test(location.search);
  const ref = () => { const A = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; let s = ""; const r = new Uint32Array(5); crypto.getRandomValues(r); r.forEach((x) => (s += A[x % A.length])); return s; };

  async function send(kind, data) {
    /* l'établissement est en direct (<meta name="gg-r">, w/gg-site-kit.js) : la commande part dans Growth Gusto, la réservation s'y fait */
    if (window.GGKit && GGKit.live) { const r = await GGKit.send(kind, data); if (r) return r; }
    const id = ref(), at = Date.now();
    const p = JSON.stringify({ ...data, ref: id, src: location.hostname || "site" }).slice(0, 7900);
    if (off) { await new Promise((r) => setTimeout(r, 600)); return { ok: true, ref: id, demo: true }; }
    const body = { fields: { kind: { stringValue: kind }, at: { integerValue: String(at) }, p: { stringValue: p } } };
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(URL_, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctl.signal });
      clearTimeout(t);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return { ok: true, ref: id };
    } catch (e) { clearTimeout(t); console.warn("Growth Gusto", e); return { ok: false, ref: id }; }
  }
  window.GGLink = { send, off, live: () => !!(window.GGKit && GGKit.live) };
})();
