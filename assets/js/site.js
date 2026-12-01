/* BAL'S — le site : carte, panier et commande à emporter, devis traiteur, réservation. Les envois partent vers Growth Gusto (gg-link.js). */
(function () {
  "use strict";
  const B = window.BALS, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nb = (s) => s.replace(/[\u202f\u00a0]/g, "\u00a0");
  const eur = (v) => nb((Math.round(v * 100) / 100).toLocaleString("fr-FR", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 })) + "\u00a0€";
  const eurR = (v) => nb(Math.round(v).toLocaleString("fr-FR")) + "\u00a0€";
  const ico = (id) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const pad = (n) => String(n).padStart(2, "0");
  const dkey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const mins = (hm) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
  const hm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const hmFr = (m) => `${Math.floor(m / 60)}h${m % 60 ? pad(m % 60) : ""}`;
  const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
  const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const ALL = new Map(); [...B.carte.flatMap((c) => c.items), ...B.box, ...B.epicerie].forEach((x) => ALL.set(x.id, x));
  const vis = (L) => L.filter((x) => !x.off);

  /* ───── toast ───── */
  let tt; const toast = (m) => { const t = $("#toast"); $("span", t).textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2600); };

  /* ───── ouvert maintenant ───── */
  function openState(now = new Date()) {
    const sv = B.hours[now.getDay()] || [], m = now.getHours() * 60 + now.getMinutes();
    for (const [a, b] of sv) { if (m >= mins(a) && m < mins(b)) return { open: true, t: `Ouvert · jusqu'à ${hmFr(mins(b))}` }; if (m < mins(a)) return { open: false, t: `Fermé · ouvre à ${hmFr(mins(a))}` }; }
    for (let i = 1; i < 8; i++) { const d = new Date(now); d.setDate(d.getDate() + i); const s = B.hours[d.getDay()]; if (s) return { open: false, t: `Fermé · ouvre ${i === 1 ? "demain" : DAYS[d.getDay()].toLowerCase()} à ${hmFr(mins(s[0][0]))}` }; }
    return { open: false, t: "Fermé" };
  }
  function drawOpen() { const s = openState(), el = $("#openNow"); $(".dot", el).classList.toggle("off", !s.open); $("span", el).textContent = s.t; }
  drawOpen();
  $("#yr").textContent = new Date().getFullYear();

  /* horaires */
  function drawHours() {
    const td = new Date().getDay(), order = [1, 2, 3, 4, 5, 6, 0];
    $("#hours").innerHTML = order.map((d) => { const s = B.hours[d]; const t = s ? s.map(([a, b]) => `${hmFr(mins(a))}–${hmFr(mins(b))}`).join(" · ") : d === 0 ? "1 dimanche par mois, 10h30–15h" : d === 1 ? "Sur réservation" : "Fermé";
      return `<li class="${d === td ? "td" : ""} ${s ? "" : "cl"}"><span>${DAYS[d]}</span><span>${t}</span></li>`; }).join("");
  }
  drawHours();

  /* ruban */
  (function () { const w = ["Bokits", "Accras de morue", "Colombo de poulet", "Dombrés de crevettes", "Blanc-manger coco", "Bowls", "Poulet boucané", "Punch coco", "Banane plantain", "Sauce chien"]; const h = w.map((x) => `<span>${x}</span>`).join(""); $("#ribbon").innerHTML = h + h; })();

  /* ───── header ───── */
  const hd = $("#hd"); addEventListener("scroll", () => hd.classList.toggle("sc", scrollY > 10), { passive: true });
  const mnav = $("#mnav");
  $$("[data-menu]").forEach((b) => b.addEventListener("click", () => mnav.classList.add("on")));
  $("[data-menu-x]").addEventListener("click", () => mnav.classList.remove("on"));
  $$("a", mnav).forEach((a) => a.addEventListener("click", () => mnav.classList.remove("on")));
  /* lien actif */
  const navA = $$(".nav a"); const secIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) navA.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id)); }), { rootMargin: "-45% 0px -50% 0px" });
  ["carte", "traiteur", "boutique", "reserver", "histoire", "infos"].forEach((id) => { const s = document.getElementById(id); if (s) secIO.observe(s); });
  /* apparition */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  const watchRv = () => $$(".rv:not(.in)").forEach((el) => io.observe(el));

  /* ───── panier ───── */
  const CART = (() => { try { return JSON.parse(sessionStorage.getItem("bals-cart") || "{}"); } catch (e) { return {}; } })();
  const saveCart = () => { try { sessionStorage.setItem("bals-cart", JSON.stringify(CART)); } catch (e) {} };
  const count = () => Object.values(CART).reduce((s, q) => s + q, 0);
  const total = () => Object.entries(CART).reduce((s, [id, q]) => s + (ALL.get(id) ? ALL.get(id).p * q : 0), 0);
  function badge() { const n = count(); $$("[data-count]").forEach((e) => { e.textContent = n; e.classList.toggle("on", n > 0); }); }
  function add(id, btn) {
    const it = ALL.get(id); if (!it || it.off || it.out) return;
    CART[id] = (CART[id] || 0) + 1; saveCart(); badge();
    const x = ALL.get(id); toast(`${x.t} ajouté à votre commande`);
    $$(".cartbtn").forEach((c) => { c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); });
    if (btn) { btn.classList.add("ok"); btn.innerHTML = ico("check"); setTimeout(() => { btn.classList.remove("ok"); btn.innerHTML = ico("plus"); }, 1100); }
    if (DR.open && DR.step === 0) drawCart();
  }
  document.addEventListener("click", (e) => { const a = e.target.closest("[data-add]"); if (a) { e.preventDefault(); add(a.dataset.add, a); } });

  /* ───── la carte ───── */
  let curCat = B.carte[0].k;
  const tagH = (x) => (x.f || "").split(" ").filter(Boolean).map((f) => (f === "h" ? `<span class="tg">Halal</span>` : f === "v" ? `<span class="tg v">Végé</span>` : `<span class="tg p">Piment</span>`)).join("") + (x.tag ? `<span class="tg s">${esc(x.tag)}</span>` : "") + (x.star ? `<span class="tg c">Coup de cœur</span>` : "");
  function drawTabs() { $("#tabs").innerHTML = B.carte.filter((c) => vis(c.items).length).map((c) => `<button class="tab${c.k === curCat ? " on" : ""}" role="tab" aria-selected="${c.k === curCat}" data-cat="${c.k}">${esc(c.t)}<small>${vis(c.items).length}</small></button>`).join(""); }
  function drawCat() {
    let c = B.carte.find((x) => x.k === curCat && vis(x.items).length); if (!c) { c = B.carte.find((x) => vis(x.items).length) || B.carte[0]; curCat = c.k; }
    $("#cat").innerHTML = `<div class="cat-h"><h3>${esc(c.t)}</h3><p>${esc(c.s)}</p></div><div class="dishes">${vis(c.items).map((x) => `
      <div class="dish${x.star ? " star" : ""}${x.out ? " is-out" : ""}" data-dish="${x.id}"><span class="tt">${esc(x.t)} ${tagH(x)}${x.out ? `<span class="tg out">Épuisé</span>` : ""}${x.gx ? `<span class="tg c">Nouveau</span>` : ""}</span>${x.d ? `<span class="ds">${esc(x.d)}</span>` : ""}<span class="pr">${eur(x.p)}</span>
      ${x.out ? "" : `<button class="add" data-add="${x.id}" aria-label="Ajouter ${esc(x.t)}">${ico("plus")}</button>`}</div>`).join("")}</div>`;
  }
  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (!b) return; curCat = b.dataset.cat; drawTabs(); drawCat(); b.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); });
  drawTabs(); drawCat();

  /* ───── boutique ───── */
  let seg = "box";
  function drawShop() {
    const L = vis(seg === "box" ? B.box : B.epicerie.filter((x) => x.c === seg));
    $("#shop").innerHTML = L.map((x) => `<article class="pc${seg === "salee" || seg === "sucree" ? " pk" : ""} rv"><div class="im"><img src="assets/img/${x.img}.webp" alt="${esc(x.t)}" loading="lazy">${x.tag ? `<span class="tg c">${esc(x.tag)}</span>` : ""}</div>
      <div class="bd">${x.m ? `<span class="mk">${esc(x.m)}</span>` : ""}<h3>${esc(x.t)}</h3>${x.d ? `<p>${esc(x.d)}</p>` : ""}</div>
      <div class="pf"><b>${x.from ? "<small>dès</small>" : ""}${eur(x.p)}</b>${x.out ? `<span class="tg out">Épuisé</span>` : `<button class="add" data-add="${x.id}" aria-label="Ajouter ${esc(x.t)}">${ico("plus")}</button>`}</div></article>`).join("");
    watchRv();
  }
  $("#seg").addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (!b) return; seg = b.dataset.s; $$("#seg button").forEach((x) => x.classList.toggle("on", x === b)); drawShop(); });
  drawShop();

  /* ───── créneaux (commande et réservation) ───── */
  function openDays(n, from = new Date()) { const out = []; for (let i = 0; out.length < n && i < 30; i++) { const d = new Date(from); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); if (B.hours[d.getDay()]) out.push(d); } return out; }
  function slotsOf(d, step, lead) {
    const sv = B.hours[d.getDay()] || [], now = new Date(), same = dkey(d) === dkey(now), nm = now.getHours() * 60 + now.getMinutes() + lead, out = [];
    sv.forEach(([a, b]) => { for (let m = mins(a); m <= mins(b) - 15; m += step) if (!same || m >= nm) out.push(m); });
    return out;
  }
  const dayLabel = (d) => { const t = new Date(); t.setHours(0, 0, 0, 0); const diff = Math.round((d - t) / 864e5); return diff === 0 ? "Aujourd'hui" : diff === 1 ? "Demain" : `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };

  /* ───── tiroir commande ───── */
  const DR = { open: false, step: 0, mode: "emporter", day: null, slot: null, sending: false };
  const scrim = $("#scrim"), dr = $("#drawer");
  function openDr() { DR.open = true; if (DR.step === 3) DR.step = 0; draw(); dr.classList.add("on"); scrim.classList.add("on"); document.body.style.overflow = "hidden"; setTimeout(() => $(".x", dr).focus(), 60); }
  function closeDr() { DR.open = false; dr.classList.remove("on"); scrim.classList.remove("on"); document.body.style.overflow = ""; }
  $$("[data-cart]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); openDr(); }));
  $("[data-close]").addEventListener("click", closeDr); scrim.addEventListener("click", () => { closeDr(); closeModal(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") { closeDr(); closeModal(); mnav.classList.remove("on"); } });
  const stepsH = () => `<div class="steps">${[0, 1, 2].map((i) => `<i class="${i <= DR.step ? "on" : ""}"></i>`).join("")}</div>`;
  function draw() { if (DR.step === 0) drawCart(); else if (DR.step === 1) drawWhen(); else if (DR.step === 2) drawWho(); }
  function drawCart() {
    $("#drT").textContent = "Ma commande";
    const L = Object.entries(CART).filter(([id, q]) => q > 0 && ALL.get(id));
    if (!L.length) { $("#drB").innerHTML = `<div class="empty">${ico("bag")}<b>Votre commande est vide</b><span>Ajoutez un bokit, un bowl ou une box depuis la carte.</span><a class="btn sm" href="#carte" data-go>Voir la carte</a></div>`; $("#drF").innerHTML = ""; $("[data-go]", dr).addEventListener("click", closeDr); return; }
    $("#drB").innerHTML = stepsH() + `<div class="cl">${L.map(([id, q]) => { const x = ALL.get(id); return `<div class="cl-i"><b>${esc(x.t)}</b><span class="pp">${eur(x.p * q)}</span><span class="note">${eur(x.p)} l'unité</span><span class="q"><button data-q="${id}" data-d="-1" aria-label="Retirer un">−</button><span>${q}</span><button data-q="${id}" data-d="1" aria-label="Ajouter un">+</button></span></div>`; }).join("")}</div>
      <a class="link" href="#carte" data-go>${ico("plus")}Ajouter autre chose</a>`;
    $("#drF").innerHTML = `<div class="tot"><span>Total</span><b>${eur(total())}</b></div><button class="btn or block" data-next>Choisir l'heure de retrait${ico("arrow")}</button>`;
    $$("[data-q]", dr).forEach((b) => b.addEventListener("click", () => { const id = b.dataset.q; CART[id] = Math.max(0, (CART[id] || 0) + +b.dataset.d); if (!CART[id]) delete CART[id]; saveCart(); badge(); drawCart(); }));
    $$("[data-go]", dr).forEach((a) => a.addEventListener("click", closeDr));
    $("[data-next]", dr).addEventListener("click", () => { DR.step = 1; draw(); });
  }
  function drawWhen() {
    $("#drT").textContent = "Retrait ou livraison";
    const days = openDays(6); if (!DR.day || !days.some((d) => dkey(d) === DR.day)) { const first = days.find((d) => slotsOf(d, 15, 20).length); DR.day = first ? dkey(first) : dkey(days[0]); }
    const d = days.find((x) => dkey(x) === DR.day), sl = slotsOf(d, 15, DR.mode === "livraison" ? 45 : 20);
    if (!sl.includes(DR.slot)) DR.slot = sl[0] ?? null;
    $("#drB").innerHTML = stepsH() + `
      <div class="modes"><button class="mode${DR.mode === "emporter" ? " on" : ""}" data-mode="emporter"><b>À emporter</b><span>16 rue Général Plessier · prêt en 20 min</span></button><button class="mode${DR.mode === "livraison" ? " on" : ""}" data-mode="livraison"><b>Livraison</b><span>Lyon 1, 2, 5 et 7 · 3,50 €</span></button></div>
      <div class="fld"><span class="lb">Le jour</span><div class="days">${days.map((x) => { const n = slotsOf(x, 15, 20).length; return `<button class="day${dkey(x) === DR.day ? " on" : ""}" data-day="${dkey(x)}" ${n ? "" : "disabled"}><small>${DAYS[x.getDay()].slice(0, 3)}</small><b>${x.getDate()}</b><i>${MONTHS[x.getMonth()]}</i></button>`; }).join("")}</div></div>
      <div class="fld"><span class="lb">L'heure${DR.mode === "livraison" ? " de livraison" : " de retrait"}</span><div class="slots">${sl.map((m) => `<button class="slot${m === DR.slot ? " on" : ""}" data-slot="${m}">${hm(m)}</button>`).join("") || `<span class="note">Plus de créneau ce jour-là.</span>`}</div></div>`;
    $("#drF").innerHTML = `<div class="tot"><span>${esc(dayLabel(d))}${DR.slot != null ? " · " + hm(DR.slot) : ""}</span><b>${eur(total() + (DR.mode === "livraison" ? 3.5 : 0))}</b></div><div class="row2"><button class="btn ghost" data-back>Retour</button><button class="btn or" data-next ${DR.slot == null ? "disabled" : ""}>Continuer${ico("arrow")}</button></div>`;
    $$("[data-mode]", dr).forEach((b) => b.addEventListener("click", () => { DR.mode = b.dataset.mode; drawWhen(); }));
    $$("[data-day]", dr).forEach((b) => b.addEventListener("click", () => { DR.day = b.dataset.day; DR.slot = null; drawWhen(); }));
    $$("[data-slot]", dr).forEach((b) => b.addEventListener("click", () => { DR.slot = +b.dataset.slot; drawWhen(); }));
    $("[data-back]", dr).addEventListener("click", () => { DR.step = 0; draw(); });
    $("[data-next]", dr).addEventListener("click", () => { DR.step = 2; draw(); });
  }
  const WHO = (() => { try { return JSON.parse(localStorage.getItem("bals-who") || "{}"); } catch (e) { return {}; } })();
  function drawWho() {
    $("#drT").textContent = "Vos coordonnées";
    $("#drB").innerHTML = stepsH() + `
      <div class="fld"><label for="oName">Nom et prénom</label><input class="inp" id="oName" autocomplete="name" value="${esc(WHO.name || "")}"></div>
      <div class="fld"><label for="oTel">Téléphone</label><input class="inp" id="oTel" type="tel" autocomplete="tel" value="${esc(WHO.tel || "")}"></div>
      ${DR.mode === "livraison" ? `<div class="fld"><label for="oAddr">Adresse de livraison</label><input class="inp" id="oAddr" autocomplete="street-address" value="${esc(WHO.addr || "")}"></div>` : ""}
      <div class="fld"><label for="oNote">Une précision ?</label><textarea class="inp" id="oNote" placeholder="Sans piment, sauce à part, allergie…"></textarea></div>
      <div class="ic-card" style="padding:16px;box-shadow:none;gap:6px"><b>Paiement au ${DR.mode === "livraison" ? "livreur" : "retrait"}</b><span class="note">Carte bancaire, espèces ou titres-restaurant.</span></div>`;
    $("#drF").innerHTML = `<div class="tot"><span>À régler</span><b>${eur(total() + (DR.mode === "livraison" ? 3.5 : 0))}</b></div><div class="row2"><button class="btn ghost" data-back>Retour</button><button class="btn or" data-send>Envoyer ma commande</button></div><div class="live"><span class="gg">${GG_MARK(13)}</span>Transmise en direct à la cuisine de BAL'S</div>`;
    $("[data-back]", dr).addEventListener("click", () => { DR.step = 1; draw(); });
    $("[data-send]", dr).addEventListener("click", sendOrder);
  }
  async function sendOrder(e) {
    const name = $("#oName").value.trim(), tel = $("#oTel").value.trim(), addr = $("#oAddr") ? $("#oAddr").value.trim() : "";
    if (name.length < 2) { $("#oName").focus(); return toast("Votre nom, pour vous appeler au comptoir"); }
    if (tel.replace(/\D/g, "").length < 9) { $("#oTel").focus(); return toast("Un numéro de téléphone, en cas de besoin"); }
    if (DR.mode === "livraison" && addr.length < 6) { $("#oAddr").focus(); return toast("L'adresse de livraison"); }
    Object.assign(WHO, { name, tel, addr }); try { localStorage.setItem("bals-who", JSON.stringify(WHO)); } catch (x) {}
    const btn = e.currentTarget; btn.disabled = true; btn.textContent = "Envoi…";
    const items = Object.entries(CART).filter(([id, q]) => q > 0 && ALL.get(id)).map(([id, q]) => ({ id, name: ALL.get(id).t, price: ALL.get(id).p, q }));
    const fee = DR.mode === "livraison" ? 3.5 : 0;
    const r = await GGLink.send("commande", { mode: DR.mode, day: DR.day, slot: hm(DR.slot), name, phone: tel, addr, note: $("#oNote").value.trim(), items, fee, total: Math.round((total() + fee) * 100) / 100 });
    if (!r.ok) { btn.disabled = false; btn.textContent = "Réessayer"; return toast(r.err || "Le réseau ne répond pas. Réessayez, ou appelez-nous au 06 15 08 43 71."); }
    const d = new Date(DR.day + "T12:00:00");
    Object.keys(CART).forEach((k) => delete CART[k]); saveCart(); badge(); DR.step = 3;
    $("#drT").textContent = "Merci !";
    $("#drB").innerHTML = `<div class="done"><span class="ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      <h3>Commande envoyée</h3><p>Elle vient d'arriver en cuisine. ${DR.mode === "livraison" ? "Livraison prévue" : "À retirer"} <b>${esc(dayLabel(d).toLowerCase())} à ${hmFr(DR.slot)}</b>${DR.mode === "livraison" ? "" : " au 16 rue Général Plessier"}.</p><span class="ref">COMMANDE ${r.ref}</span>
      <p class="note">Une question ? Appelez-nous au 06 15 08 43 71.</p></div>`;
    $("#drF").innerHTML = `<button class="btn block" data-close2>Retour au site</button><div class="live"><span class="gg">${GG_MARK(13)}</span>Commande reçue par BAL'S avec Growth Gusto</div>`;
    $("[data-close2]", dr).addEventListener("click", () => { closeDr(); DR.step = 0; });
  }
  badge();

  /* ───── traiteur : formules + simulateur ───── */
  $("#formules").innerHTML = B.formules.map((f) => `<article class="fc rv"><div class="im"><img src="assets/img/${f.img}.webp" alt="${esc(f.t)}" loading="lazy"></div><div class="bd"><h3>${esc(f.t)}</h3><p>${esc(f.d)}</p>
    <div class="pp"><b>${f.pp} €<small> /pers.</small></b><span>dès ${f.min} personnes</span></div><button class="btn cream sm" data-pick="${f.id}">Choisir<span class="lg"> cette formule</span></button></div></article>`).join("");
  const SIM = { type: "Mariage", f: "buffet", n: 60, o: new Set(["boissons"]) };
  const TYPES = ["Mariage", "Anniversaire", "Entreprise ou CSE", "Foire, salon, festival", "Privatisation du restaurant", "Autre"];
  function simDraw() {
    $("#simType").innerHTML = TYPES.map((t) => `<button type="button" class="chip${SIM.type === t ? " on" : ""}" data-t="${esc(t)}">${esc(t)}</button>`).join("");
    $("#simF").innerHTML = B.formules.map((f) => `<button type="button" class="chip${SIM.f === f.id ? " on" : ""}" data-f="${f.id}">${esc(f.t)} <small>${f.pp} €/pers.</small></button>`).join("");
    $("#simO").innerHTML = B.options.map((o) => `<button type="button" class="chip${SIM.o.has(o.id) ? " on" : ""}" data-o="${o.id}"><span class="ck">${ico("check")}</span>${esc(o.t)} <small>${o.devis ? "sur devis" : "+" + o.pp + " €/pers."}</small></button>`).join("");
    const F = B.formules.find((x) => x.id === SIM.f), n = Math.max(SIM.n, F.min), opts = B.options.filter((o) => SIM.o.has(o.id));
    const base = F.pp * n, extra = opts.reduce((s, o) => s + (o.pp || 0) * n, 0), tot = base + extra;
    $("#simNo").textContent = SIM.n + (SIM.n < F.min ? ` (minimum ${F.min})` : "");
    const r = $("#simN"); r.style.setProperty("--v", ((SIM.n - r.min) / (r.max - r.min)) * 100 + "%");
    $("#estT").innerHTML = `${eurR(tot)}<small> TTC</small>`; $("#estS").textContent = `pour ${n} invités, soit ${eur(tot / n)} par personne`;
    $("#estL").innerHTML = `<li><span>${esc(F.t)} × ${n}</span><span>${eurR(base)}</span></li>` + opts.map((o) => `<li><span>${esc(o.t)}</span><span>${o.devis ? "sur devis" : eurR(o.pp * n)}</span></li>`).join("");
    SIM.total = tot; SIM.nn = n;
  }
  $("#sim").addEventListener("click", (e) => { const t = e.target.closest("[data-t],[data-f],[data-o]"); if (!t) return; if (t.dataset.t) SIM.type = t.dataset.t; if (t.dataset.f) SIM.f = t.dataset.f; if (t.dataset.o) { SIM.o.has(t.dataset.o) ? SIM.o.delete(t.dataset.o) : SIM.o.add(t.dataset.o); } simDraw(); });
  $("#simN").addEventListener("input", (e) => { SIM.n = +e.target.value; simDraw(); });
  $("#formules").addEventListener("click", (e) => { const b = e.target.closest("[data-pick]"); if (!b) return; SIM.f = b.dataset.pick; const F = B.formules.find((x) => x.id === SIM.f); if (SIM.n < F.min) { SIM.n = F.min; $("#simN").value = F.min; } simDraw(); $("#sim").scrollIntoView({ behavior: "smooth", block: "start" }); });
  (function () { const d = new Date(); d.setDate(d.getDate() + 30); $("#simD").min = dkey(new Date()); $("#simD").value = dkey(d); })();
  simDraw();
  $("#sim").addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = (id) => $("#" + id).value.trim(), name = v("simName"), tel = v("simTel"), mail = v("simMail");
    if (name.length < 2) { $("#simName").focus(); return toast("Votre nom, pour vous recontacter"); }
    if (tel.replace(/\D/g, "").length < 9) { $("#simTel").focus(); return toast("Votre numéro de téléphone"); }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) { $("#simMail").focus(); return toast("Une adresse e-mail valide, pour recevoir le devis"); }
    const btn = $("#simGo"); btn.disabled = true; btn.firstChild.textContent = "Envoi…";
    const F = B.formules.find((x) => x.id === SIM.f);
    const r = await GGLink.send("devis", { type: SIM.type, formule: F.id, formuleT: F.t, pp: F.pp, guests: SIM.nn, options: [...SIM.o].map((id) => B.options.find((o) => o.id === id).t), date: v("simD"), place: v("simL"), name, phone: tel, email: mail, company: v("simCo"), msg: v("simMsg"), estimate: SIM.total });
    btn.disabled = false; btn.firstChild.textContent = "Recevoir mon devis personnalisé";
    if (!r.ok) return toast("Le réseau ne répond pas. Réessayez, ou appelez-nous au 06 15 08 43 71.");
    openModal(`<div class="done"><span class="ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span><h3>Demande envoyée</h3>
      <p>Merci ${esc(name.split(" ")[0])} ! Nous préparons votre devis pour <b>${SIM.nn} invités</b> et vous l'envoyons sous 24 h à ${esc(mail)}.</p><span class="ref">DEVIS ${r.ref}</span>
      <div class="live"><span class="gg">${GG_MARK(13)}</span>Reçue par BAL'S avec Growth Gusto</div></div>`);
    ["simMsg"].forEach((id) => ($("#" + id).value = ""));
  });

  /* ───── réservation ───── */
  const RS = { kind: "table", day: null, slot: null, pax: 2 };
  function resaDraw() {
    const days = openDays(10);
    if (!RS.day) { const f = days.find((d) => slotsOf(d, 30, 60).length); RS.day = dkey(f || days[0]); }
    $("#days").innerHTML = days.map((x) => { const n = slotsOf(x, 30, 60).length; return `<button type="button" class="day${dkey(x) === RS.day ? " on" : ""}" data-day="${dkey(x)}" ${n ? "" : "disabled"}><small>${DAYS[x.getDay()].slice(0, 3)}</small><b>${x.getDate()}</b><i>${MONTHS[x.getMonth()]}</i></button>`; }).join("");
    const d = days.find((x) => dkey(x) === RS.day), sl = slotsOf(d, 30, 60).filter((m) => m <= mins("14:00") || m >= mins("19:00") && m <= mins("21:30"));
    if (!sl.includes(RS.slot)) RS.slot = sl.find((m) => m >= mins("12:00")) ?? sl[0] ?? null;
    $("#slots").innerHTML = sl.map((m) => `<button type="button" class="slot${m === RS.slot ? " on" : ""}" data-slot="${m}">${hm(m)}</button>`).join("");
    $("#pax").textContent = RS.pax;
    $("#paxL").textContent = RS.kind === "priv" ? "Nombre d'invités" : "Nombre de personnes";
    $("#slotF").querySelector(".lb").textContent = RS.kind === "priv" ? "Arrivée des invités" : "L'heure";
    $("#rGo span").textContent = RS.kind === "priv" ? "Demander la privatisation" : `Réserver pour ${RS.pax}${RS.slot != null ? " à " + hmFr(RS.slot) : ""}`;
  }
  $("#resa").addEventListener("click", (e) => {
    const t = e.target.closest("[data-day],[data-slot],[data-p],[data-r]"); if (!t) return;
    if (t.dataset.day) { RS.day = t.dataset.day; RS.slot = null; }
    if (t.dataset.slot) RS.slot = +t.dataset.slot;
    if (t.dataset.p) RS.pax = Math.min(RS.kind === "priv" ? 80 : 20, Math.max(1, RS.pax + +t.dataset.p * (RS.kind === "priv" && RS.pax >= 10 ? 5 : 1)));
    if (t.dataset.r) { RS.kind = t.dataset.r; $$("[data-r]").forEach((b) => b.classList.toggle("on", b === t)); RS.pax = RS.kind === "priv" ? 25 : 2; }
    resaDraw();
  });
  $$("[data-priv]").forEach((a) => a.addEventListener("click", () => { RS.kind = "priv"; RS.pax = 25; $$("[data-r]").forEach((b) => b.classList.toggle("on", b.dataset.r === "priv")); resaDraw(); }));
  resaDraw();
  $("#resa").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("#rName").value.trim(), tel = $("#rTel").value.trim();
    if (name.length < 2) { $("#rName").focus(); return toast("Le nom de la réservation"); }
    if (tel.replace(/\D/g, "").length < 9) { $("#rTel").focus(); return toast("Un numéro pour vous confirmer la table"); }
    if (RS.slot == null) return toast("Choisissez une heure");
    const btn = $("#rGo"); btn.disabled = true;
    const r = await GGLink.send("resa", { priv: RS.kind === "priv", date: RS.day, time: hm(RS.slot), covers: RS.pax, name, phone: tel, notes: $("#rNote").value.trim() });
    btn.disabled = false;
    if (!r.ok) return toast("Le réseau ne répond pas. Réessayez, ou appelez-nous au 06 15 08 43 71.");
    const d = new Date(RS.day + "T12:00:00");
    openModal(`<div class="done"><span class="ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      <h3>${RS.kind === "priv" ? "Demande envoyée" : "C'est noté !"}</h3><p>${RS.kind === "priv" ? `Votre demande de privatisation pour <b>${RS.pax} invités</b>, ${esc(dayLabel(d).toLowerCase())} à ${hmFr(RS.slot)}, est arrivée chez BAL'S. Nous vous rappelons très vite.` : `Une table pour <b>${RS.pax}</b>, ${esc(dayLabel(d).toLowerCase())} à <b>${hmFr(RS.slot)}</b>. À très vite chez BAL'S !`}</p><span class="ref">RÉSERVATION ${r.ref}</span>
      <div class="live"><span class="gg">${GG_MARK(13)}</span>Reçue par BAL'S avec Growth Gusto</div></div>`);
  });

  /* ───── modale ───── */
  function openModal(h) { $("#mbox").innerHTML = `<button class="x" data-mx aria-label="Fermer">${ico("x")}</button>` + h; $("#modal").classList.add("on"); scrim.classList.add("on"); $("[data-mx]").addEventListener("click", closeModal); }
  function closeModal() { $("#modal").classList.remove("on"); if (!DR.open) scrim.classList.remove("on"); }

  function GG_MARK(s) { return `<svg viewBox="-2 -2 100 100" width="${s}" height="${s}" aria-hidden="true"><g transform="translate(-2 -2.33)" fill="none"><g transform="translate(4 4.67)" stroke="#C9B9FF"><path d="M86 16H50A34 34 0 0 0 25.96 74.04" stroke-width="14"/><path d="M40.5 83.5 80 44M52 42h30v30" stroke-width="12.5"/></g><g stroke="#5B2BFF"><path d="M86 16H50A34 34 0 0 0 25.96 74.04" stroke-width="14"/><path d="M40.5 83.5 80 44M52 42h30v30" stroke-width="12.5"/></g></g></svg>`; }

  /* ───── Growth Gusto : la carte, la boutique, les horaires et l'annonce suivent l'app (w/gg-site-kit.js) ─────
     Démo (<meta name="gg-demo">) : ce que la démo de BAL'S montre, en direct pendant le rendez-vous. En direct (<meta name="gg-r">) : ce que
     BAL'S règle dans Growth Gusto ; la réservation se fait sur sa page Growth Gusto, dans le site. */
  function ggSync(d) {
    const r = GGKit.match([...B.carte.map((c) => c.items), B.box, B.epicerie], d);
    if (r.ok) {
      B.carte.forEach((c) => { c.items = c.items.filter((x) => !x.gx); });
      r.extra.forEach((g) => {
        let c = B.carte.find((x) => x.t.toLowerCase() === String(g.cat).toLowerCase()) || B.carte.find((x) => x.k === "gg-new");
        if (!c) { c = { k: "gg-new", t: "Nouveautés", s: "Tout juste à la carte", items: [] }; B.carte.push(c); }
        const x = { ...g, gx: 1, f: g.veg ? "v" : "" }; c.items.push(x); ALL.set(x.id, x);
      });
      Object.keys(CART).forEach((k) => { const x = ALL.get(k); if (!x || x.off || x.out) delete CART[k]; }); saveCart(); badge();
      drawTabs(); drawCat(); drawShop(); $$("#shop .rv").forEach((el) => el.classList.add("in"));
    }
    if (!d.guess && d.hours && Object.values(d.hours).some((L) => L.length)) {
      B.hours = Object.fromEntries(Object.entries(d.hours).filter(([, L]) => L.length)); drawOpen(); drawHours(); RS.slot = null; resaDraw();
    }
    if (GGKit.live) GGKit.embed($("#resa"), "resa");
  }
  document.addEventListener("gg:data", (e) => { try { ggSync(e.detail); } catch (x) { console.warn("Growth Gusto", x); } });
  if (window.GGKit && GGKit.data()) ggSync(GGKit.data());

  watchRv();
})();
