// Écrans et interactions. Les règles sont dans logique.js, la sauvegarde dans stockage.js.
(() => {
  const L = globalThis.HoopLogique, S = globalThis.HoopStockage, R = globalThis.HoopRappels, D = globalThis.HoopDonnees, { fr } = L;
  const $ = s => document.querySelector(s);
  const h = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const JOURS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"], ORDRE = [1, 2, 3, 4, 5, 6, 0];
  const date = (d, o = { day: "numeric", month: "short" }) => new Date(d).toLocaleDateString("fr-FR", o);
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const pl = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
  const kg = c => c == null ? "poids du corps" : fr(c) + " kg";
  const heure = t => (t || "").replace(/^0/, "").replace(":", " h ").replace(/ 00$/, "");

  const TRACES = {
    accueil: '<path d="M4 11 12 4l8 7v9H4zM9.5 20v-6h5v6"/>', seances: '<path d="M3 9.5v5M6.5 6.5v11M17.500 6.5v11M21 9.5v5M6.5 12h11"/>',
    progres: '<path d="M4 20V13M9.500 20V9.500M15 20v-7M20 20V9M4 8l5.500-4L15 8l5-4"/>', reglages: '<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>',
    pouls: '<path d="M3 12h4l3-8 4.500 15L17.500 12H21"/>', lecture: '<path d="M7 4.500 19 12 7 19.500z"/>', bas: '<path d="m6 9 6 6 6-6"/>', droite: '<path d="m9 6 6 6-6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', chrono: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 2M9.500 2.500h5"/>',
  };
  const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${TRACES[n]}</svg>`;

  // --- État ---
  let E = S.lire() || D.etat();
  const ui = { onglet: "accueil", plein: false, choix: null, lettre: "A", exo: null, exoProgres: null, point: null, seance: null };
  function garder() {
    if (annulation) { annulation = null; $("#toast").innerHTML = ""; } // « Annuler » ne doit jamais effacer une modification plus récente
    E.maj = Math.max(Date.now(), E.maj + 1);
    if (!S.ecrire(E)) toast("Impossible d'enregistrer : la mémoire du téléphone est pleine ou bloquée.");
    R.suivre(L.rappelRepos(E));
  }
  const sauver = () => { garder(); rendre(); };
  const groupeDe = e => e.groupe || D.groupes[e.id], exoActif = () => E.active.exos[E.active.etape - 1];
  const exoProg = id => ["A", "B"].flatMap(l => E.programme[l].exos).find(e => e.id === id);

  // --- Petits éléments ---
  const objectif = e => `${e.series} × ${e.cible}${e.unite === "s" ? " s" : ""}${e.cote ? "/" + h(e.cote) : e.unite === "reps" ? " reps" : ""}`;
  const resume = e => `${objectif(e)} · ${kg(e.charge)} · repos ${mmss(e.repos)}`;
  const serieTxt = (s, u) => `${s.charge ? fr(s.charge) + " kg × " : ""}${s.reps}${u === "s" ? " s" : s.charge ? "" : " reps"}`;
  const duree = p => L.duree(p.exos);
  const choix = (action, options, actuel, nom) => `<div class="choix" role="group" aria-label="${nom}">${options.map(([v, t]) => `<button data-a="${action}" data-v="${v}" aria-pressed="${v === actuel}">${t}</button>`).join("")}</div>`;
  const changement = c => `${c.de == null ? "à définir" : fr(c.de)} → ${fr(c.a)} ${c.champ === "charge" ? "kg" : c.unite}`;

  let minToast = 0, annulation = null;
  function toast(texte, annuler, bouton = "Annuler") {
    annulation = annuler || null; clearTimeout(minToast);
    $("#toast").innerHTML = `<div><span>${h(texte)}</span>${annuler ? `<button data-a="annuler">${bouton}</button>` : ""}</div>`;
    minToast = setTimeout(() => { $("#toast").innerHTML = ""; annulation = null; }, annuler ? 8000 : 4000);
  }
  function ouvrir(html) { const d = $("#dialogue"); d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
  const fermer = () => { const d = $("#dialogue"); if (d.open) d.close(); };
  let oui = null;
  function confirmer(titre, texte, bouton, action) {
    oui = action;
    ouvrir(`<div class="pile"><h2>${titre}</h2><p class="doux">${texte}</p><button class="b danger large" data-a="confirmer">${bouton}</button><button class="b large" data-a="fermer">Garder</button></div>`);
  }

  // --- Accueil ---
  function vueAccueil() {
    const c = L.conseil(E), a = E.active, lettre = ui.choix || c.lettre, p = E.programme[lettre], w = L.semaines(E);
    let heros;
    if (a) {
      const total = a.exos.reduce((n, e) => n + e.sets.length, 0), ici = L.cleJour(a.debut) === L.cleJour(Date.now());
      heros = `<div class="heros"><h1>Séance ${a.lettre} en cours</h1><p class="desc">${a.bilan ? "Il reste le bilan à valider" : `${L.nbSeries(a)} séries sur ${total}`}</p>
        <p class="avis doux">${ici ? "" : `Commencée ${date(a.debut, { weekday: "long", day: "numeric", month: "long" })}. `}Tout est gardé, tu reprends où tu en étais.</p>
        <button class="b fort large" data-a="reprendre">${ico("lecture")}Reprendre ma séance</button></div>`;
    } else {
      const calme = ["match", "fait", "repos"].includes(c.type), titre = calme ? c.titre : `Séance ${lettre}${c.allegee ? " allégée" : ""}`;
      heros = `<div class="heros"><h1>${titre}</h1><p class="desc">${calme ? "Prochaine : séance " + lettre + ", " : ""}${h(p.nom)}</p><p class="petit doux">${pl(p.exos.length, "exercice")}, environ ${duree(p)} min</p>
        <p class="avis">${c.texte}</p>
        ${choix("choix", [["A", "Séance A"], ["B", "Séance B"]], lettre, "Choisir la séance")}
        <button class="b ${calme ? "" : "fort"} large" data-a="preparer" data-v="${lettre}">${ico("lecture")}${calme ? "Commencer quand même" : "Commencer"}</button></div>`;
    }
    const debut = L.lundi(new Date()), auj = L.cleJour(new Date()), ideal = !a && c.meilleur.dans > 0 ? L.cleJour(c.meilleur.date) : null;
    const jours = Array.from({ length: 7 }, (_, i) => {
      const d = L.ajoute(debut, i), j = L.infosJour(E, d);
      return `<li class="${j.cle === auj ? "auj" : ""}"${j.cle === auj ? ' aria-current="date"' : ""}><span>${JOURS[d.getDay()].slice(0, 3)}</span><b>${d.getDate()}</b>
        ${j.seances.map(s => `<span class="fait" aria-label="Séance ${s.lettre} faite">${s.lettre}</span>`).join("")}${j.cle === ideal ? `<span class="ideal" aria-label="Jour conseillé pour la séance ${c.lettre}">${c.lettre}</span>` : ""}${j.match ? '<span class="match">Match</span>' : j.club ? "<span>Club</span>" : ""}</li>`;
    }).join("");
    const m = L.prochainMatch(E.matchs), dans = m && L.ecartJours(new Date(), L.deCle(m.date));
    const charges = p.exos.filter(e => e.charge != null), der = L.derniere(E.seances.filter(s => s.lettre === lettre));
    const gains = new Map((der?.changements || []).map(g => [g.id, g]));
    return `<div class="marque"><i>${ico("pouls")}</i><span>HOOP <b>PERFORMANCE</b></span></div>${heros}
      ${L.copieARefaire(E) && !a ? `<section class="carte ligne entre"><div><h3>${L.copieARefaire(E)} séances sans copie</h3><p class="petit doux">Tes données ne sont que sur ce téléphone.</p></div><button class="b" data-a="exporter">Copier</button></section>` : ""}
      <section><h2>Cette semaine</h2><ul class="semaine">${jours}</ul>
        ${ideal ? `<p class="petit doux" style="margin-top:10px">Meilleur jour pour la séance ${c.lettre} : ${date(c.meilleur.date, { weekday: "long", day: "numeric" })}.</p>` : ""}</section>
      <section class="carte ligne entre"><div><h3>${m ? `Match ${dans === 0 ? "aujourd'hui" : dans === 1 ? "demain" : date(L.deCle(m.date), { weekday: "long", day: "numeric", month: "long" })}` : "Aucun match prévu"}</h3>
        <p class="petit doux">${m ? h([m.adversaire, heure(m.heure), m.lieu].filter(Boolean).join(", ") || "Adversaire et heure à compléter") : "Ajoute-le pour alléger les jambes au bon moment."}</p></div>
        <button class="b" data-a="${m ? "aller" : "match"}" data-v="${m ? "reglages" : ""}">${m ? "Modifier" : "Ajouter"}</button></section>
      <section><h2>Charges de la séance ${lettre}</h2><ul class="liste">${charges.map(e => { const g = gains.get(e.id), plus = g && g.champ === "charge" && g.de != null && g.a === e.charge ? L.arrondi(g.a - g.de) : 0;
        return `<li class="ligne" style="min-height:46px"><span class="pousse">${h(e.nom)}</span>${plus > 0 ? `<span class="hausse">+${fr(plus)} kg</span>` : ""}<b class="chiffre" style="font-size:22px">${fr(e.charge)} kg</b></li>`; }).join("")}</ul></section>
      <section class="stats"><div><span class="chiffre">${E.reprise.seances + E.seances.length}</span><span>séances terminées</span></div>
        <div><span class="chiffre">${E.reprise.series + E.seances.reduce((n, s) => n + L.nbSeries(s), 0)}</span><span>séries enregistrées</span></div>
        <div><span class="chiffre">${w.cette}/${E.reglages.objectif}</span><span>cette semaine${w.suite > 1 ? `, ${w.suite} semaines réussies de suite` : ""}</span></div></section>`;
  }

  // --- Programme ---
  function vueSeances() {
    const l = ui.lettre, p = E.programme[l];
    const bloc = (titre, champ) => `<section class="carte"><div class="ligne entre"><h3>${titre}</h3><button class="b nu" data-a="listeTexte" data-v="${champ}">Modifier</button></div><ul class="puces">${p[champ].map(t => `<li>${h(t).replace(/ × /g, "\u00a0×\u00a0")}</li>`).join("") || "<li>Rien de prévu</li>"}</ul></section>`;
    return `<h1>Séances</h1><div style="margin:16px 0 22px">${choix("lettre", [["A", "Séance A"], ["B", "Séance B"]], l, "Choisir la séance")}</div>
      <h2>${h(p.nom)}</h2><p class="doux">${pl(p.exos.length, "exercice")}, environ ${duree(p)} min</p>
      <button class="b fort large" style="margin-top:16px" data-a="${E.active ? "reprendre" : "preparer"}" data-v="${l}">${ico("lecture")}${E.active ? `Reprendre la séance ${E.active.lettre}` : `Commencer la séance ${l}`}</button>
      ${bloc("Échauffement, 8 à 12 min", "echauffement")}
      <section><h2>Exercices</h2><p class="doux petit">Touche un exercice pour le personnaliser. Tes modifications valent pour les prochaines séances, l'historique ne bouge pas.</p>
        <ul class="liste" style="margin-top:8px">${p.exos.map((e, i) => ligneExo(e, i, p.exos.length)).join("")}</ul>
        <button class="b large" style="margin-top:12px" data-a="ajouterExo">${ico("plus")}Ajouter un exercice</button></section>
      ${bloc("Retour au calme, 6 à 10 min", "retour")}`;
  }
  function ligneExo(e, i, n) {
    const ouvert = ui.exo === e.id;
    const c = (champ, nom, type = "decimal", extra = "") => `<label class="champ">${nom}<input id="x-${champ}" data-c="exo" data-champ="${champ}" value="${h(champ === "charge" && e.charge == null ? "" : typeof e[champ] === "number" ? fr(e[champ]) : e[champ])}" ${type === "texte" ? "" : `inputmode="${type}"`} ${extra}></label>`;
    const s = (champ, nom, opts) => `<label class="champ">${nom}<select id="x-${champ}" data-c="exo" data-champ="${champ}">${opts.map(([v, t]) => `<option value="${v}"${v === e[champ] ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
    const b = (champ, nom, aide) => `<label class="bascule"><span>${nom}<small>${aide}</small></span><input type="checkbox" id="x-${champ}" data-c="exo" data-champ="${champ}"${e[champ] ? " checked" : ""}></label>`;
    return `<li><button class="rang" data-a="ouvrirExo" data-v="${h(e.id)}" aria-expanded="${ouvert}"><span class="pastille">${i + 1}</span><span class="pousse"><span class="nom">${h(e.nom)}</span><br><span class="doux petit">${resume(e)}</span></span>${ico(ouvert ? "bas" : "droite")}</button>
      ${ouvert ? `<div class="editeur"><p class="doux">${h(e.conseil)}</p><div class="grille2"><div class="tout">${c("nom", "Nom", "texte", 'maxlength="60"')}</div>${c("series", "Séries", "numeric")}${c("cible", e.unite === "s" ? "Secondes" : "Répétitions", "numeric")}
        ${c("charge", "Charge (kg)", "decimal", 'placeholder="Poids du corps"')}${c("repos", "Repos (secondes)", "numeric")}${c("pas", "Augmenter de (kg)")}${s("unite", "Compter en", [["reps", "Répétitions"], ["s", "Secondes"]])}
        ${s("cote", "Côtés", [["", "Les deux ensemble"], ["côté", "Par côté"], ["jambe", "Par jambe"]])}<div class="tout">${c("conseil", "Consigne", "texte", 'maxlength="160"')}</div></div>
        <div>${b("jambes", "Alléger avant un match", "Une série et 10 % de charge en moins")}${b("barre", "Barre de 20 kg", "Affiche les disques à mettre de chaque côté")}</div>
        <div class="ligne"><button class="b pousse" data-a="bouger" data-v="-1"${i ? "" : " disabled"}>Monter</button><button class="b pousse" data-a="bouger" data-v="1"${i < n - 1 ? "" : " disabled"}>Descendre</button><button class="b danger pousse" data-a="supprimerExo">Supprimer</button></div></div>` : ""}</li>`;
  }

  // --- Progrès ---
  const seancesTriees = () => [...E.seances].sort((a, b) => b.debut - a.debut);
  // Points de la courbe choisie : { date, val, texte }
  function serieChoisie(id) {
    if (id?.startsWith("m:")) {
      const type = id.slice(2), t = D.mesures[type];
      return { nom: t.nom, u: t.unite, type, quoi: "meilleure mesure", points: E.mesures.filter(m => m.type === type).sort((a, b) => a.date.localeCompare(b.date)).map(m => ({ id: m.id, date: +L.deCle(m.date), val: m.valeur, texte: "" })) };
    }
    const e = exoProg(id) || L.autresExos(E).find(x => x.id === id); if (!e) return null;
    const hist = L.historique(E.seances, id), leste = hist.some(x => x.charge > 0);
    return { nom: e.nom, u: leste ? "kg" : e.unite === "s" ? "s" : "reps", quoi: leste ? "meilleure charge" : "meilleure série", force: Math.max(0, ...hist.map(x => x.force)),
      points: hist.map(x => ({ date: x.date, val: leste ? x.charge : x.reps, texte: (leste ? ` (${x.sets.map(z => z.reps).join(", ")} ${x.unite === "s" ? "s" : "reps"})` : "") + (x.allegee ? ", séance allégée" : "") })) };
  }
  function vueProgres() {
    if (!E.seances.length && !E.mesures.length) return `<h1>Progrès</h1><div class="carte" style="margin-top:20px"><h2>Tes courbes démarrent à la prochaine séance</h2><p class="doux" style="margin-top:8px">Termine une séance ici et tu verras la charge de chaque exercice évoluer, tes records et le détail de chaque entraînement.</p><button class="b fort large" style="margin-top:18px" data-a="aller" data-v="accueil">Voir ma prochaine séance</button><button class="b large" style="margin-top:12px" data-a="mesurer" data-v="detente">Noter ma détente</button></div>`;
    const autres = L.autresExos(E), suivis = [...["A", "B"].flatMap(l => E.programme[l].exos), ...autres].map(e => ({ id: e.id, charge: e.charge, n: L.historique(E.seances, e.id).length })).filter(x => x.n);
    if (!serieChoisie(ui.exoProgres)) ui.exoProgres = (suivis.filter(x => x.charge != null).sort((a, b) => b.n - a.n)[0] || suivis[0])?.id || "m:" + E.mesures[0].type;
    const c = serieChoisie(ui.exoProgres), p = c.points, max = Math.max(...p.map(x => x.val)), gain = p.length > 1 ? L.arrondi(p.at(-1).val - p[0].val) : null, opt = (v, t) => `<option value="${h(v)}"${v === ui.exoProgres ? " selected" : ""}>${h(t)}</option>`;
    const premier = c.type === "poids" ? [p.at(-1)?.val, "dernière mesure"] : [max, c.quoi];
    return `<h1>Progrès</h1><section style="margin-top:18px"><label class="champ">Ce que tu suis<select id="exoProgres" data-c="exoProgres"><optgroup label="Mon corps">${Object.entries(D.mesures).map(([k, m]) => opt("m:" + k, m.nom)).join("")}</optgroup>${["A", "B"].map(l => `<optgroup label="Séance ${l}">${E.programme[l].exos.map(x => opt(x.id, x.nom)).join("")}</optgroup>`).join("")}${autres.length ? `<optgroup label="Hors programme">${autres.map(x => opt(x.id, x.nom)).join("")}</optgroup>` : ""}</select></label>
      <div class="carte" style="margin-top:12px">${p.length ? `<p id="lecture" class="nom"></p><svg class="courbe" id="courbe" role="img" aria-label="${h(c.nom)}, ${pl(p.length, "point")}"></svg>
        <div class="stats" style="margin-top:14px"><div><span class="chiffre">${fr(premier[0])}</span><span>${c.u}, ${premier[1]}</span></div><div><span class="chiffre">${gain == null ? "–" : (gain > 0 ? "+" : "") + fr(gain)}</span><span>${c.u} depuis le début</span></div>${c.force ? `<div><span class="chiffre">${fr(Math.round(c.force))}</span><span>kg, maximum estimé sur 1 rép.</span></div>` : ""}</div>` : `<p class="doux">${c.type ? D.mesures[c.type].aide : "Pas encore de série enregistrée pour cet exercice."}</p>`}
        ${c.type ? `<button class="b large" style="margin-top:16px" data-a="mesurer" data-v="${c.type}">${ico("plus")}Ajouter une mesure</button>${p.length ? `<ul class="liste" style="margin-top:8px">${[...p].reverse().slice(0, 8).map(x => `<li class="ligne" style="min-height:52px"><span class="pousse">${date(x.date, { day: "numeric", month: "long" })}</span><b>${fr(x.val)} ${c.u}</b><button class="b danger" data-a="supprimerMesure" data-v="${h(x.id)}" aria-label="Supprimer la mesure du ${date(x.date)}">Supprimer</button></li>`).join("")}</ul>` : ""}` : ""}</div></section>
      ${E.seances.length ? `<section><h2>Historique</h2><ul class="liste">${seancesTriees().map(ligneSeance).join("")}</ul></section>` : ""}`;
  }
  const ligneSeance = s => { const hausses = (s.changements || []).filter(c => c.a > c.de).length, mal = s.exos.filter(e => e.effort === "douleur").length;
    return `<li><button class="rang" data-a="voirSeance" data-v="${h(s.id)}"><span class="pastille">${h(s.lettre)}</span><span class="pousse"><span class="nom">${date(s.debut, { weekday: "long", day: "numeric", month: "long" })}</span><br><span class="doux petit">${pl(L.nbSeries(s), "série")}, ${L.volume(s).toLocaleString("fr-FR")} kg soulevés${s.allegee ? ", allégée" : s.courte ? ", courte" : ""}${mal ? ", douleur signalée" : ""}</span>${hausses ? `<br><span class="hausse petit">${pl(hausses, "augmentation")}</span>` : ""}</span>${ico("droite")}</button></li>`; };
  function dessinerCourbe() {
    const svg = $("#courbe"); if (!svg) return;
    const c = serieChoisie(ui.exoProgres), hist = c.points, W = svg.clientWidth || 300, H = 200, g = 44, dr = 16, ht = 26, b = 26, v = hist.map(p => p.val), brut = Math.max(...v) - Math.min(...v);
    const pas = [1, 2.5, 5, 10, 20, 50, 100].find(p => brut / p <= 3) || 200, bas = Math.max(0, Math.floor(Math.min(...v) / pas) * pas - (brut ? 0 : pas)), haut = Math.ceil(Math.max(...v) / pas) * pas + (brut ? 0 : pas);
    const t0 = hist[0].date, t1 = hist.at(-1).date, x = d => t1 === t0 ? (g + W - dr) / 2 : g + (d - t0) / (t1 - t0) * (W - g - dr), y = n => ht + (haut - n) / (haut - bas) * (H - ht - b);
    let s = ""; for (let n = bas; n <= haut + .001; n += pas) s += `<line x1="${g}" x2="${W}" y1="${y(n)}" y2="${y(n)}" stroke="#2a4058"/><text x="${g - 8}" y="${y(n) + 4}" text-anchor="end">${fr(L.arrondi(n))}</text>`;
    s += t1 === t0 ? `<text x="${x(t0)}" y="${H - 4}" text-anchor="middle">${date(t0)}</text>` : `<text x="${g}" y="${H - 4}">${date(t0)}</text><text x="${W}" y="${H - 4}" text-anchor="end">${date(t1)}</text>`;
    s += `<polyline fill="none" stroke="#4db2ff" stroke-width="2.500" stroke-linejoin="round" points="${hist.map(p => x(p.date) + "," + y(p.val)).join(" ")}"/>`;
    const sel = Math.min(ui.point ?? hist.length - 1, hist.length - 1);
    s += hist.map((p, i) => `<circle cx="${x(p.date)}" cy="${y(p.val)}" r="${i === sel ? 7 : 4.5}" fill="${i === sel ? "#f3f6fc" : "#4db2ff"}" stroke="#132036" stroke-width="2"/>`).join("");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = s;
    $("#lecture").textContent = `${date(hist[sel].date, { day: "numeric", month: "long" })} : ${fr(hist[sel].val)} ${c.u}${hist[sel].texte}`;
    svg.onpointerdown = svg.onpointermove = ev => {
      if (ev.type === "pointermove" && ev.pointerType !== "mouse" && !ev.buttons) return;
      const px = ev.clientX - svg.getBoundingClientRect().left; let m = 0; hist.forEach((p, i) => { if (Math.abs(x(p.date) - px) < Math.abs(x(hist[m].date) - px)) m = i; });
      if (m !== ui.point) { ui.point = m; dessinerCourbe(); }
    };
  }
  function vueSeancePassee() {
    const s = E.seances.find(x => x.id === ui.seance); if (!s) { ui.seance = null; return vueProgres(); }
    return `<button class="b nu" data-a="fermerSeance" style="padding-left:0">Retour aux progrès</button><h1>Séance ${h(s.lettre)}</h1><p class="doux">${h(s.nom)}${s.allegee ? ", version allégée" : s.courte ? ", version courte" : ""}</p>
      <section class="stats"><div><span class="chiffre">${Math.max(1, Math.round((s.fin - s.debut) / 60000)) || "–"}</span><span>min</span></div><div><span class="chiffre">${L.nbSeries(s)}</span><span>séries</span></div><div><span class="chiffre">${L.volume(s).toLocaleString("fr-FR")}</span><span>kg soulevés</span></div></section>
      <section><label class="champ">Date<input type="date" id="dateSeance" data-c="dateSeance" value="${L.cleJour(s.debut)}" max="${L.cleJour(Date.now())}"></label></section>
      ${(s.changements || []).length ? `<section><h2>Changé pour la suite</h2><ul class="liste">${s.changements.map(c => `<li class="ligne" style="min-height:46px"><span class="pousse">${h(c.nom)}</span><b class="hausse">${h(changement(c))}</b></li>`).join("")}</ul></section>` : ""}
      ${s.note || s.ressenti ? `<section><h2>Notes</h2><p>${s.ressenti ? "Ressenti : " + h(s.ressenti) + ". " : ""}${h(s.note)}</p></section>` : ""}
      <section><h2>Séries</h2><p class="doux petit">Une erreur de saisie ? Corrige-la ici. Ton programme ne change pas.</p>${s.exos.map((e, i) => `<h3 style="margin:20px 0 8px">${h(e.nom)}</h3>${e.sets.map((z, k) => `<div class="edition" style="margin-bottom:8px"><span class="doux petit">Série ${k + 1}</span><label class="champ">Kg<input id="h-${i}-${k}-c" data-c="serie" data-i="${i}" data-k="${k}" data-champ="charge" inputmode="decimal" value="${z.charge == null ? "" : fr(z.charge)}" placeholder="–"></label><label class="champ">${e.unite === "s" ? "Secondes" : "Reps"}<input id="h-${i}-${k}-r" data-c="serie" data-i="${i}" data-k="${k}" data-champ="reps" inputmode="numeric" value="${z.reps}"></label></div>`).join("")}`).join("")}</section>
      <section><button class="b danger large" data-a="supprimerSeance">Supprimer cette séance</button></section>`;
  }

  // --- Réglages ---
  const STATUTS = { local: "Enregistré sur cet appareil seulement. Fais une copie de temps en temps.", chargement: "Synchronisation en cours…", ok: "Enregistré sur cet appareil et dans ton espace Claude privé.", attente: "Enregistré sur cet appareil. L'envoi vers ton espace Claude reprendra dès que possible." };
  const RAPPELS = {
    claude: "Disponibles dans l'app installée sur ton écran d'accueil, pas dans Claude.",
    installer: "Sur iPhone, ouvre l'app depuis son icône. Pas encore d'icône ? Dans Safari : Partager, puis « Sur l'écran d'accueil ».",
    bloque: "Elles sont bloquées. Sur ton iPhone : Réglages, Notifications, Hoop, puis autorise-les.",
    eteint: "Elle arrive même iPhone verrouillé, et sur ton Apple Watch",
    actif: "Temps restant et fin du repos, même iPhone verrouillé, et sur ton Apple Watch",
  };
  let activation = false;
  function vueRappels() {
    const e = R.etat(), nom = "Repos dans les notifications"; if (e === "absent") return "";
    if (e === "claude" || e === "installer" || e === "bloque") return `<div><p>${nom}</p><p class="doux petit">${RAPPELS[e]}</p></div>`;
    return `<label class="bascule"><span>${nom}<small>${activation ? "Activation en cours…" : RAPPELS[e]}</small></span><input type="checkbox" id="r-rappel" data-c="rappel"${e === "actif" || activation ? " checked" : ""}${activation ? " disabled" : ""}></label>
      ${e === "actif" ? `<div><button class="b large" data-a="essayerRappel"${ui.essai?.attente ? " disabled" : ""}>Essayer la notification</button>${ui.essai ? `<p role="status" style="margin-top:8px">${h(ui.essai.texte)}</p>` : ""}<p class="doux petit" style="margin-top:8px">Le temps restant s'affiche dans tes notifications dès que tu verrouilles l'iPhone ou que tu quittes l'app. La montre ne sonne que si l'iPhone est verrouillé : appuie sur son bouton latéral pendant le repos. Il faut du réseau. Tes exercices et tes charges ne quittent pas ton téléphone.</p></div>` : ""}`;
  }
  function vueReglages() {
    const r = E.reglages, b = (c, nom, aide) => `<label class="bascule"><span>${nom}<small>${aide}</small></span><input type="checkbox" id="r-${c}" data-c="reglage" data-champ="${c}"${r[c] ? " checked" : ""}></label>`;
    const avenir = E.matchs.filter(m => m.date >= L.cleJour(Date.now())).sort((a, b) => a.date.localeCompare(b.date));
    return `<h1>Réglages</h1>
      <section><h2>Matchs</h2><ul class="liste">${avenir.map(m => `<li><button class="rang" data-a="match" data-v="${h(m.id)}"><span class="pousse"><span class="nom">${date(L.deCle(m.date), { weekday: "long", day: "numeric", month: "long" })}</span><br><span class="doux petit">${h([m.adversaire, heure(m.heure), m.lieu].filter(Boolean).join(", ") || "Détails à compléter")}</span></span>${ico("droite")}</button></li>`).join("")}</ul>
        <button class="b large" data-a="match" data-v="">${ico("plus")}Ajouter un match</button></section>
      <section><h2>Entraînements club</h2><div class="choix">${ORDRE.map(j => `<button data-a="club" data-v="${j}" aria-label="${JOURS[j]}" aria-pressed="${E.club.jours.includes(j)}">${JOURS[j].slice(0, 3)}</button>`).join("")}</div>
        <div class="grille2" style="margin-top:12px"><label class="champ">Début<input type="time" id="club-debut" data-c="club" data-champ="debut" value="${h(E.club.debut)}"></label><label class="champ">Fin<input type="time" id="club-fin" data-c="club" data-champ="fin" value="${h(E.club.fin)}"></label></div></section>
      <section><h2>Séances</h2><div class="pile">${b("auto", "Augmenter les charges automatiquement", "Si tu réussis plus lourd que prévu, la prochaine même séance démarre à la nouvelle charge")}${b("son", "Son de fin de repos", "Écran allumé et application ouverte")}${vueRappels()}${b("ecran", "Garder l'écran allumé", "Pendant une séance, si le téléphone l'autorise")}
        <div><p style="margin-bottom:8px">Objectif par semaine</p>${choix("objectif", [1, 2, 3, 4].map(n => [String(n), n]), String(r.objectif), "Objectif par semaine")}</div></div></section>
      <section><h2>Mes données</h2><p class="doux" id="statut">${STATUTS[S.statut()]}</p><div class="pile" style="margin-top:14px"><button class="b large" data-a="exporter">Faire une copie</button><button class="b large" data-a="importer">Restaurer une copie</button></div>
        <p style="margin-top:22px">Totaux repris de l'ancienne application</p><div class="grille2" style="margin-top:8px"><label class="champ">Séances<input id="rep-seances" data-c="reprise" data-champ="seances" inputmode="numeric" value="${E.reprise.seances}"></label><label class="champ">Séries<input id="rep-series" data-c="reprise" data-champ="series" inputmode="numeric" value="${E.reprise.series}"></label></div>
        <button class="b danger large" style="margin-top:20px" data-a="effacer">Tout effacer</button></section>`;
  }

  const listeModeles = (liste, action) => [...new Set(liste.map(m => m.groupe))].map(g => `<div><h3 style="margin-top:8px">${g}</h3><ul class="liste">${liste.filter(m => m.groupe === g).map(m => `<li><button class="rang" data-a="${action}" data-v="${D.bibliotheque.indexOf(m)}"><span class="pousse"><span class="nom">${m.nom}</span><br><span class="doux petit">${m.conseil}</span></span>${ico("droite")}</button></li>`).join("")}</ul></div>`).join("");

  // --- Séance en cours ---
  function vueSeance() {
    const a = E.active, n = a.exos.length;
    if (a.bilan) return vueBilan();
    const onglets = [["É", "Échauffement", a.echauffement.length > 0 && a.echauffement.every(x => x.ok)], ...a.exos.map((e, i) => [i + 1, h(e.nom), e.sets.every(s => s.fait)]), ["R", "Retour au calme", a.retour.length > 0 && a.retour.every(x => x.ok)]];
    const tete = `<div class="ligne entre"><button class="b nu" style="padding-left:0" data-a="quitter">Accueil</button><b>Séance ${a.lettre}, <span id="duree"></span></b><button class="b nu" style="padding-right:0" data-a="menuSeance">Options</button></div>
      <div class="etapes">${onglets.map(([t, nom, ok], i) => `<button data-a="etape" data-v="${i}" class="${ok ? "ok" : ""}" aria-label="${nom}${ok ? ", terminé" : ""}"${i === a.etape ? ' aria-current="step"' : ""}>${t}</button>`).join("")}</div>`;
    let corps;
    if (a.etape === 0 || a.etape > n) {
      const champ = a.etape ? "retour" : "echauffement";
      corps = `<h1>${a.etape ? "Retour au calme" : "Échauffement"}</h1><p class="doux">${a.etape ? "6 à 10 min, sans forcer." : "8 à 12 min pour préparer les articulations."}</p>
        <div class="cases">${a[champ].map((x, i) => `<label><input type="checkbox" id="k-${champ}-${i}" data-c="case" data-champ="${champ}" data-i="${i}"${x.ok ? " checked" : ""}><span>${h(x.t)}</span></label>`).join("")}</div>`;
    } else corps = vueExo(a, exoActif());
    const dernier = a.etape > n;
    return `${tete}${corps}<div class="pied"><div><div id="minuteur" hidden></div><div class="ligne"><button class="b" data-a="pas" data-v="-1"${a.etape ? "" : " disabled"}>Précédent</button><button class="b ${(a.etape === 0 || dernier || exoActif().sets.every(s => s.fait)) ? "fort" : ""}" style="min-height:48px" data-a="${dernier ? "terminer" : "pas"}" data-v="1">${dernier ? "Faire le bilan" : a.etape === 0 ? "Commencer les exercices" : a.etape === n ? "Retour au calme" : "Suivant"}</button></div></div></div>`;
  }
  function vueExo(a, e) {
    const k = Math.min(a.serie, e.sets.length - 1), s = e.sets[k], der = L.dernierLog(E.seances, e.id), tout = e.sets.every(x => x.fait), sec = e.unite === "s", pas = sec ? 5 : 1;
    const d = e.barre && s.charge ? L.disques(s.charge) : null, montee = e.barre && !e.sets.some(x => x.fait) ? L.montee(e.sets[0].charge, e.pas) : [];
    const regl = (champ, nom, v, p) => `<div class="reglage"><button data-a="ajuster" data-champ="${champ}" data-v="${-p}" aria-label="Moins ${fr(p)}">−</button><label><input id="s-${champ}" data-c="serieActive" data-champ="${champ}" inputmode="${champ === "charge" ? "decimal" : "numeric"}" value="${v == null ? "" : fr(v)}" placeholder="–" aria-label="${nom}"><small>${nom}</small></label><button data-a="ajuster" data-champ="${champ}" data-v="${p}" aria-label="Plus ${fr(p)}">+</button></div>`;
    return `<h1>${h(e.nom)}</h1><p class="objectif">${resume(e)}</p><p class="doux">${h(e.conseil)}</p>
      <p class="petit doux" style="margin-top:8px">${der ? `Dernière fois, le ${date(der.date)} : ${L.faits(der).map(x => serieTxt(x, e.unite)).join(", ")}` : "Première fois ici : ces séries serviront de repère."}</p>
      ${der?.effort === "douleur" ? '<p class="record" style="margin-top:12px"><b>Douleur signalée la dernière fois.</b> Commence léger et arrête si elle revient.</p>' : ""}
      ${montee.length ? `<p class="petit" style="margin-top:8px">Avant la série 1 : ${montee.map(([c, n]) => `${fr(c)}\u00a0kg\u00a0×\u00a0${n}`).join(", ")}</p>` : ""}
      <div class="series" role="group" aria-label="Séries">${e.sets.map((x, i) => `<button data-a="serie" data-v="${i}" class="${x.fait ? "ok" : ""}" aria-pressed="${i === k}">Série ${i + 1}<br>${x.fait ? "✓ " + serieTxt(x, e.unite) : "à faire"}</button>`).join("")}</div>
      <div class="panneau">${regl("charge", e.charge == null && s.charge == null ? "kg (facultatif)" : "kg", s.charge, e.pas)}${regl("reps", (sec ? "secondes" : "répétitions") + (e.cote ? " par " + h(e.cote) : ""), s.reps, pas)}
        ${d ? `<p class="petit doux" style="text-align:center">${d.length ? `Barre de 20 kg, par côté : ${d.map(fr).join(" + ")} kg` : "Barre de 20 kg à vide"}</p>` : ""}
        ${s.fait ? `<button class="b large" data-a="devalider">Série validée : annuler</button>` : `${sec ? `<button class="b large" data-a="chrono">${ico("chrono")}Lancer le chrono</button>` : ""}<button class="b fort large" data-a="valider">Valider la série ${k + 1}</button>`}</div>
      ${tout ? `<div style="margin-top:20px"><p style="margin-bottom:8px">Comment c'était ?</p>${choix("effort", [["facile", "Facile"], ["bien", "Bien"], ["dur", "Dur"], ["douleur", "Douleur"]], e.effort, "Difficulté de l'exercice")}${e.effort === "douleur" ? '<p class="petit doux" style="margin-top:10px">Noté : la charge ne montera pas toute seule. Si la douleur dure, parles-en à un médecin ou un kiné.</p>' : ""}</div>` : ""}
      <button class="b large" style="margin-top:14px" data-a="machine">Machine prise ou à changer</button>
      <div class="ligne entre" style="margin-top:4px"><button class="b nu" data-a="serieEnPlus">Ajouter une série</button>${e.sets.length > 1 && !e.sets.at(-1).fait ? '<button class="b nu" data-a="serieEnMoins">Retirer une série</button>' : ""}</div>`;
  }
  const finReelle = a => Math.max(a.debut + 60000, ...a.exos.flatMap(e => e.sets.map(s => s.t || 0)));
  function vueBilan() {
    const a = E.active, b = a.bilan, touches = new Set(b.propositions.map(p => p.id)), stables = a.exos.filter(e => L.faits(e).length && !touches.has(e.id)).map(e => h(e.nom)), sautes = a.exos.filter(e => !L.faits(e).length).map(e => h(e.nom));
    return `<h1>Bilan de la séance ${a.lettre}</h1>
      <section class="stats" style="margin-top:20px"><div><span class="chiffre">${Math.round((finReelle(a) - a.debut) / 60000)}</span><span>min</span></div><div><span class="chiffre">${L.nbSeries(a)}</span><span>séries</span></div><div><span class="chiffre">${L.volume(a).toLocaleString("fr-FR")}</span><span>kg soulevés</span></div></section>
      ${b.records.length ? `<section class="record"><b>${b.records.length > 1 ? "Nouveaux records" : "Nouveau record"}</b><br>${b.records.map(r => `${h(r.nom)} : ${fr(r.charge)} kg (avant ${fr(r.avant)})`).join("<br>")}</section>` : ""}
      <section><h2>Pour ta prochaine séance ${a.lettre}</h2>${b.propositions.length ? `<ul class="liste">${b.propositions.map((p, i) => `<li class="prop ${p.ok ? "" : "non"}"><div class="ligne"><span class="pousse"><b>${h(p.nom)}</b><br><span class="doux petit">${h(p.raison)}</span></span><input type="checkbox" class="inter" id="p-${i}" data-c="prop" data-i="${i}" aria-label="Appliquer à ${h(p.nom)}"${p.ok ? " checked" : ""}></div>
        <div class="ligne entre"><span class="chiffre"><s>${p.de == null ? "à définir" : fr(p.de)}</s> → <span class="apres">${fr(p.a)} ${p.champ === "charge" ? "kg" : p.unite}</span></span><span class="mini"><button data-a="ajusterProp" data-i="${i}" data-v="-1" aria-label="Moins">−</button><button data-a="ajusterProp" data-i="${i}" data-v="1" aria-label="Plus">+</button></span></div></li>`).join("")}</ul>` : '<p class="doux">Tu as suivi le programme : mêmes charges la prochaine fois.</p>'}
        ${stables.length && b.propositions.length ? `<p class="doux petit" style="margin-top:8px">Sans changement : ${stables.join(", ")}.</p>` : ""}${sautes.length ? `<p class="doux petit" style="margin-top:8px">Non faits : ${sautes.join(", ")}.</p>` : ""}</section>
      <section><h2>Ton ressenti</h2>${choix("ressenti", [["facile", "Facile"], ["normal", "Normal"], ["dur", "Dur"], ["épuisant", "Épuisant"]], b.ressenti, "Ressenti")}<label class="champ" style="margin-top:14px">Note, douleur, sensation<textarea id="note" data-c="note" maxlength="1000">${h(b.note)}</textarea></label></section>
      <div class="pied"><div class="ligne"><button class="b" data-a="retourSeance">Revenir</button><button class="b fort" style="min-height:48px" data-a="enregistrer">Enregistrer</button></div></div>`;
  }

  // --- Affichage ---
  let derniereVue = "";
  function rendre() {
    const plein = ui.plein && E.active, vue = plein ? "seance" + (E.active.bilan ? "bilan" : E.active.etape) : ui.onglet + (ui.seance || "") + (ui.onglet === "seances" ? ui.lettre : "");
    const foyer = document.activeElement?.id, defile = $(".etapes")?.scrollLeft;
    $("#app").innerHTML = plein ? vueSeance() : ui.onglet === "accueil" ? vueAccueil() : ui.onglet === "seances" ? vueSeances() : ui.onglet === "progres" ? (ui.seance ? vueSeancePassee() : vueProgres()) : vueReglages();
    $("#nav").hidden = !!plein; document.body.classList.toggle("en-seance", !!plein);
    $("#nav").innerHTML = `<div>${[["accueil", "Accueil"], ["seances", "Séances"], ["progres", "Progrès"], ["reglages", "Réglages"]].map(([v, t]) => `<button data-a="aller" data-v="${v}"${v === ui.onglet ? ' aria-current="page"' : ""}>${ico(v)}${t}</button>`).join("")}</div>`;
    if (vue !== derniereVue) { scrollTo(0, 0); $(".etapes [aria-current]")?.scrollIntoView({ inline: "center", block: "nearest" }); }
    else { if (defile) $(".etapes") && ($(".etapes").scrollLeft = defile); if (foyer) document.getElementById(foyer)?.focus({ preventScroll: true }); }
    derniereVue = vue; tic(); dessinerCourbe(); ecranAllume();
  }

  // --- Minuteurs : calculés sur l'heure réelle, donc justes même si le téléphone s'est mis en veille ---
  let audio = null;
  function son(freq = 880, fois = 1) {
    if (!E.reglages.son || !audio) return;
    try { for (let i = 0; i < fois; i++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .28; o.frequency.value = freq; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.4, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .24); } } catch {}
  }
  function reveillerSon() { try { audio ||= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); if (audio.state !== "running") audio.resume(); } catch {} }
  const repos = e => { const t = Date.now(); E.active.minuteur = { type: "repos", debut: t, fin: t + e.repos * 1000 }; };
  function phases(m) { const p = [["Prépare-toi", 5], ["Tiens", m.secondes]]; if (m.cote) p.push(["Change de côté", 5], ["Tiens", m.secondes]); return p; }
  function phase(m, t = Date.now()) { let r = (t - m.debut) / 1000; const p = phases(m); for (let i = 0; i < p.length; i++) { if (r < p[i][1]) return { i, nom: p[i][0], ecoule: r, reste: p[i][1] - r, total: p[i][1] }; r -= p[i][1]; } return null; }
  let phaseVue = -1;
  // Fin de repos ou de chrono, même si on regarde un autre écran. Renvoie false si l'écran vient d'être redessiné.
  function echeance(a, t) {
    const m = a.minuteur;
    if (m.type === "repos") {
      const retard = t - m.fin; if (retard < 0) return true;
      a.minuteur = null; garder(); // surtout pas de rendre() ici : il effacerait une charge en cours de saisie
      if (retard < 3000) { son(880, 3); navigator.vibrate?.([200, 100, 200]); }
      if (!$("#dialogue").open) toast("Repos terminé, c'est reparti."); return true;
    }
    const p = phase(m, t);
    if (!p) { son(880, 3); navigator.vibrate?.(400); finirChrono(m.secondes); return false; }
    if (p.i !== phaseVue) { if (phaseVue >= 0) son(p.i % 2 ? 1046 : 660); phaseVue = p.i; }
    return true;
  }
  function tic() {
    const a = E.active; if (!a || a.bilan) return;
    const t = Date.now(), d = $("#duree"); if (a.minuteur && !echeance(a, t)) return;
    if (!ui.plein) return; if (d) d.textContent = t - a.debut > 5 * 3600000 ? "en pause" : mmss((t - a.debut) / 1000);
    const m = a.minuteur, z = $("#minuteur"); if (!z) return;
    $("#app").classList.toggle("avec-minuteur", !!m); z.hidden = !m; if (!m) { z.innerHTML = ""; return; }
    let nom = "Repos", reste = (m.fin - t) / 1000, total = (m.fin - m.debut) / 1000;
    if (m.type === "effort") ({ nom, reste, total } = phase(m, t));
    const effort = m.type === "effort";
    if (z.dataset.type !== m.type || !z.firstChild) { z.dataset.type = m.type; z.className = m.type; z.innerHTML = `<div class="ligne entre"><div><span class="doux" id="m-nom"></span><div class="chiffre" id="m-t" role="timer"></div></div><div class="ligne" style="gap:8px">${effort ? '<button class="b" data-a="stopChrono">Arrêter</button>' : '<button class="b" data-a="repos" data-v="-15" aria-label="15 secondes de moins">−15</button><button class="b" data-a="repos" data-v="15" aria-label="15 secondes de plus">+15</button><button class="b" data-a="passerRepos">Passer</button>'}</div></div><div class="jauge"><i></i></div>`; }
    $("#m-nom").textContent = nom; $("#m-t").textContent = mmss(Math.ceil(reste)); z.querySelector(".jauge i").style.width = Math.max(0, Math.min(100, 100 * reste / total)) + "%";
  }
  setInterval(tic, 250);
  function finirChrono(secondes) {
    const m = E.active.minuteur, e = E.active.exos[m.exo], s = e.sets[m.serie]; phaseVue = -1; E.active.minuteur = null;
    if (secondes >= 1 && s) { s.reps = secondes; validerSerie(e, m.serie); } sauver();
  }
  function validerSerie(e, k) {
    Object.assign(e.sets[k], { fait: true, t: Date.now() });
    const suivante = e.sets.findIndex(s => !s.fait);
    if (E.active.exos.indexOf(e) === E.active.etape - 1) E.active.serie = suivante < 0 ? k : suivante;
    if (E.active.exos.some(x => x.sets.some(s => !s.fait)) && e.repos > 0) repos(e);
  }
  let verrou = null, demande = false;
  async function ecranAllume() {
    const veut = ui.plein && E.active && E.reglages.ecran && document.visibilityState === "visible";
    if (!veut) { verrou?.release?.().catch(() => {}); verrou = null; return; }
    if (verrou || demande || !navigator.wakeLock) return;
    demande = true; try { verrou = await navigator.wakeLock.request("screen"); verrou.addEventListener("release", () => { verrou = null; }); } catch {} demande = false;
  }

  // --- Boutons ---
  let prep = null;
  function dialoguePrep() {
    const v = prep.version, options = { allegee: v === "allegee", courte: v === "courte" }, exos = L.exosPrevus(E, prep.lettre, options), min = L.duree(exos), c = L.conseil(E), club = L.avantClub(E, min);
    const texte = v === "allegee" ? `Une série et 10 % de charge en moins sur les jambes (${pl(exos.filter(e => e.jambes).length, "exercice")}). Ton programme ne baisse pas.` : v === "courte" ? `Seulement les ${exos.length} premiers exercices, aux charges du programme.` : c.allegee ? "Match tout proche : la version allégée est conseillée." : "Toutes les séries prévues, aux charges du programme.";
    ouvrir(`<div class="pile" style="gap:18px"><h2>Séance ${prep.lettre} : comment tu te sens ?</h2>${choix("forme", [["frais", "Frais"], ["normal", "Normal"], ["fatigué", "Fatigué"]], prep.forme, "Forme du jour")}
      <div><p style="margin-bottom:8px">Version</p>${choix("version", [["complete", "Complète"], ["allegee", "Allégée"], ["courte", "Courte"]], v, "Version")}<p class="doux petit" style="margin-top:10px">${texte}</p>
        <p style="margin-top:10px">Environ ${min} min, fin vers ${L.heure(new Date(Date.now() + min * 60000))}.${club?.passe && Date.now() < +club.club ? ` Trop juste avant le club de ${L.heure(club.club)}.` : ""}</p></div>
      <button class="b fort large" data-a="demarrer">C'est parti</button><button class="b nu large" data-a="fermer">Plus tard</button></div>`);
  }
  function supprimerAvec(texte, agir) { const avant = L.copie(E); agir(); sauver(); toast(texte, () => { const maj = E.maj; E = avant; E.maj = maj; sauver(); }); }

  const A = {
    aller: v => { ui.onglet = v; ui.seance = null; ui.exo = null; fermer(); rendre(); scrollTo(0, 0); },
    annuler: () => { const f = annulation; $("#toast").innerHTML = ""; annulation = null; f?.(); },
    fermer, confirmer: () => { const f = oui; oui = null; fermer(); f?.(); },
    choix: v => { ui.choix = v; rendre(); }, lettre: v => { ui.lettre = v; ui.exo = null; rendre(); },
    preparer: v => { const c = L.conseil(E); prep = { lettre: v, forme: "normal", version: c.allegee ? "allegee" : "complete" }; dialoguePrep(); },
    forme: v => { prep.forme = v; if (prep.version !== "courte") prep.version = v === "fatigué" || L.conseil(E).allegee ? "allegee" : "complete"; dialoguePrep(); }, version: v => { prep.version = v; dialoguePrep(); },
    demarrer: () => { reveillerSon(); if (!E.active) E.active = L.creer(E, prep.lettre, { forme: prep.forme, allegee: prep.version === "allegee", courte: prep.version === "courte" }); ui.choix = null; ui.plein = true; fermer(); sauver(); },
    reprendre: () => { ui.plein = true; reveillerSon(); rendre(); }, quitter: () => { ui.plein = false; ui.onglet = "accueil"; rendre(); },
    // Séance
    etape: v => { const a = E.active; a.etape = Math.max(0, Math.min(a.exos.length + 1, +v)); const e = exoActif(); a.serie = e ? Math.max(0, e.sets.findIndex(s => !s.fait)) : 0; sauver(); },
    pas: v => A.etape(E.active.etape + +v), serie: v => { E.active.serie = +v; sauver(); },
    ajuster: (v, d) => {
      const e = exoActif(), k = Math.min(E.active.serie, e.sets.length - 1), s = e.sets[k], n = L.arrondi((s[d.champ] || 0) + +v);
      modifierSerie(e, k, d.champ, d.champ === "charge" ? (n <= 0 ? null : n) : Math.max(1, n)); sauver();
    },
    valider: () => { const e = exoActif(); validerSerie(e, Math.min(E.active.serie, e.sets.length - 1)); sauver(); },
    devalider: () => { const s = exoActif().sets[E.active.serie]; s.fait = false; delete s.t; sauver(); },
    chrono: () => { const e = exoActif(), k = E.active.serie; phaseVue = -1; E.active.minuteur = { type: "effort", debut: Date.now(), secondes: e.sets[k].reps, cote: !!e.cote, exo: E.active.etape - 1, serie: k }; sauver(); },
    stopChrono: () => { const m = E.active.minuteur, p = phase(m); finirChrono(!p ? m.secondes : p.i % 2 ? Math.floor(p.ecoule) : p.i ? m.secondes : 0); },
    repos: v => { const m = E.active.minuteur; m.fin += v * 1000; garder(); tic(); }, passerRepos: () => { E.active.minuteur = null; sauver(); },
    effort: v => { const e = exoActif(); e.effort = e.effort === v ? null : v; sauver(); },
    serieEnPlus: () => { const e = exoActif(), d = e.sets.at(-1); if (e.sets.length >= 12) return; e.sets.push({ charge: d.charge, reps: d.reps, fait: false }); E.active.serie = e.sets.findIndex(s => !s.fait); sauver(); },
    serieEnMoins: () => { const e = exoActif(); e.sets.pop(); E.active.serie = Math.min(E.active.serie, e.sets.length - 1); sauver(); },
    machine: () => {
      const a = E.active, e = exoActif(), i = a.etape - 1, vierge = !L.faits(e).length, g = groupeDe(e.origine || e), pris = new Set(a.exos.map(x => x.nom)), choixPossibles = D.bibliotheque.filter(m => (!g || m.groupe === g) && !pris.has(m.nom));
      ouvrir(`<div class="pile"><h2>${h(e.nom)}</h2>${i < a.exos.length - 1 ? '<button class="b fort large" data-a="plusTard">Le faire à la fin</button>' : ""}${e.origine && vierge ? `<button class="b large" data-a="remettre">Revenir à : ${h(e.origine.nom)}</button>` : ""}
        ${vierge ? `<p class="doux petit" style="margin-top:6px">Ou remplace-le pour aujourd'hui seulement. Ton programme ne change pas.</p>${listeModeles(choixPossibles, "remplacer")}` : '<p class="doux petit">Tu as déjà validé une série ici, il ne peut plus être remplacé.</p>'}<button class="b nu large" data-a="fermer">Annuler</button></div>`); },
    plusTard: () => { const a = E.active, [e] = a.exos.splice(a.etape - 1, 1); a.exos.push(e); if (a.minuteur?.type === "effort") a.minuteur = null; fermer(); A.etape(a.etape); toast(`${e.nom} passe à la fin.`); },
    remplacer: v => { const a = E.active; a.exos[a.etape - 1] = L.remplacer(E, exoActif(), D.bibliotheque[v]); if (a.minuteur?.type === "effort") a.minuteur = null; a.serie = 0; fermer(); sauver(); },
    remettre: () => { const a = E.active; a.exos[a.etape - 1] = exoActif().origine; a.serie = 0; fermer(); sauver(); },
    menuSeance: () => ouvrir(`<div class="pile"><h2>Séance ${E.active.lettre}</h2><button class="b fort large" data-a="terminer">Terminer et faire le bilan</button><button class="b danger large" data-a="abandonner">Abandonner la séance</button><button class="b large" data-a="fermer">Continuer</button></div>`),
    abandonner: () => confirmer("Abandonner cette séance ?", `${pl(L.nbSeries(E.active), "série validée")} ${L.nbSeries(E.active) > 1 ? "seront perdues" : "sera perdue"}. Pour les garder, termine plutôt la séance.`, "Abandonner", () => { ui.plein = false; ui.onglet = "accueil"; supprimerAvec("Séance abandonnée.", () => { E.active = null; }); }),
    terminer: () => { fermer(); if (!L.nbSeries(E.active)) return toast("Valide au moins une série avant de faire le bilan."); E.active.minuteur = null; E.active.bilan = { ressenti: null, note: "", ...L.bilan(E, E.active) }; sauver(); },
    retourSeance: () => { E.active.bilan = null; sauver(); },
    ajusterProp: (v, d) => { const p = E.active.bilan.propositions[d.i]; p.a = Math.max(p.pas, L.arrondi(p.a + v * p.pas)); p.ok = true; sauver(); },
    ressenti: v => { const b = E.active.bilan; b.ressenti = b.ressenti === v ? null : v; sauver(); },
    enregistrer: () => {
      const a = E.active, r = L.appliquer(E.programme, a.lettre, a.bilan.propositions), maj = Date.now();
      E.programme = r.programme;
      E.seances.push({ id: a.id, maj, lettre: a.lettre, nom: a.nom, debut: a.debut, fin: finReelle(a), allegee: a.allegee, forme: a.forme, ressenti: a.bilan.ressenti, note: a.bilan.note.trim(), changements: r.faites,
        courte: a.courte, exos: a.exos.map(({ origine, ...e }) => ({ ...e, sets: L.faits(e) })).filter(e => e.sets.length) });
      E.active = null; ui.plein = false; ui.onglet = "accueil"; ui.choix = null; ui.point = null; sauver();
      const n = r.faites.filter(f => f.de == null || f.a > f.de).length; toast(n ? `Séance enregistrée. ${pl(n, "objectif")} en hausse pour la prochaine ${a.lettre}.` : "Séance enregistrée.");
    },
    // Programme
    ouvrirExo: v => { ui.exo = ui.exo === v ? null : v; rendre(); },
    bouger: v => { const x = E.programme[ui.lettre].exos, i = x.findIndex(e => e.id === ui.exo), j = i + +v; if (x[j]) { [x[i], x[j]] = [x[j], x[i]]; sauver(); } },
    supprimerExo: () => { const x = E.programme[ui.lettre].exos, i = x.findIndex(e => e.id === ui.exo); if (x.length < 2) return toast("Garde au moins un exercice dans la séance."); supprimerAvec(`${x[i].nom} supprimé du programme.`, () => { x.splice(i, 1); ui.exo = null; }); },
    ajouterExo: () => ouvrir(`<div class="pile"><h2>Ajouter à la séance ${ui.lettre}</h2><button class="b large" data-a="choisirExo" data-v="">${ico("plus")}Créer mon exercice</button>${listeModeles(D.bibliotheque, "choisirExo")}<button class="b nu large" data-a="fermer">Annuler</button></div>`),
    choisirExo: v => { const id = "x" + Date.now().toString(36), m = v === "" ? { nom: "Nouvel exercice", series: 3, cible: 10, unite: "reps", cote: "", charge: null, repos: 90, conseil: "", pas: 2.5, jambes: false, barre: false } : L.copie(D.bibliotheque[v]);
      E.programme[ui.lettre].exos.push({ ...m, id }); ui.exo = id; fermer(); sauver(); if (v === "") $("#x-nom")?.select(); else $("#x-nom")?.scrollIntoView({ block: "center" }); },
    listeTexte: v => ouvrir(`<div class="pile"><h2>${v === "retour" ? "Retour au calme" : "Échauffement"}</h2><label class="champ">Une étape par ligne<textarea id="liste" rows="7">${h(E.programme[ui.lettre][v].join("\n"))}</textarea></label><button class="b fort large" data-a="garderListe" data-v="${v}">Enregistrer</button><button class="b nu large" data-a="fermer">Annuler</button></div>`),
    garderListe: v => { E.programme[ui.lettre][v] = $("#liste").value.split("\n").map(t => t.trim()).filter(Boolean).slice(0, 20); fermer(); sauver(); },
    // Progrès
    mesurer: v => { const t = D.mesures[v]; ouvrir(`<div class="pile"><h2>${t.nom}</h2><p class="doux">${t.aide}</p><div class="grille2"><label class="champ">Valeur (${t.unite})<input id="me-valeur" inputmode="decimal"></label><label class="champ">Date<input type="date" id="me-date" value="${L.cleJour(Date.now())}" max="${L.cleJour(Date.now())}"></label></div><p id="me-err" role="alert"></p><button class="b fort large" data-a="garderMesure" data-v="${v}">Enregistrer</button><button class="b nu large" data-a="fermer">Annuler</button></div>`); $("#me-valeur").focus(); },
    garderMesure: v => { const t = D.mesures[v], n = L.nombre($("#me-valeur").value, t.max), d = $("#me-date").value; if (!n || !d || d > L.cleJour(Date.now())) { $("#me-err").textContent = n ? "Choisis une date passée ou aujourd'hui." : `Entre un nombre entre 1 et ${t.max}.`; return; }
      E.mesures = [...E.mesures.filter(m => m.type !== v || m.date !== d), { id: "m" + Date.now().toString(36), type: v, date: d, valeur: n }]; ui.exoProgres = "m:" + v; ui.point = null; fermer(); sauver(); },
    supprimerMesure: v => supprimerAvec("Mesure supprimée.", () => { E.mesures = E.mesures.filter(m => m.id !== v); ui.point = null; }),
    voirSeance: v => { ui.seance = v; rendre(); }, fermerSeance: () => { ui.seance = null; rendre(); },
    supprimerSeance: () => { const id = ui.seance, s = E.seances.find(x => x.id === id); ui.seance = null; E.seances = E.seances.filter(x => x !== s); E.supprimees[id] = Date.now(); sauver();
      toast("Séance supprimée.", () => { delete E.supprimees[id]; s.maj = Date.now(); E.seances.push(s); E.seances.sort((a, b) => a.debut - b.debut); sauver(); }); },
    // Réglages
    club: v => { const j = E.club.jours; E.club.jours = j.includes(+v) ? j.filter(x => x !== +v) : [...j, +v]; sauver(); }, objectif: v => { E.reglages.objectif = +v; sauver(); },
    match: v => { const m = E.matchs.find(x => x.id === v) || {};
      ouvrir(`<div class="pile"><h2>${v ? "Modifier le match" : "Ajouter un match"}</h2><div class="grille2"><label class="champ">Date<input type="date" id="m-date" min="${L.cleJour(Date.now())}" value="${h(m.date)}"></label><label class="champ">Heure<input type="time" id="m-heure" value="${h(m.heure)}"></label></div><label class="champ">Adversaire<input id="m-adv" maxlength="60" value="${h(m.adversaire)}"></label><label class="champ">Lieu<input id="m-lieu" maxlength="80" value="${h(m.lieu)}"></label><p id="m-err" role="alert"></p>
        <button class="b fort large" data-a="garderMatch" data-v="${h(v)}">Enregistrer</button>${v ? `<button class="b danger large" data-a="supprimerMatch" data-v="${h(v)}">Supprimer</button>` : ""}<button class="b nu large" data-a="fermer">Annuler</button></div>`); },
    garderMatch: v => { const d = $("#m-date").value; if (!d) { $("#m-err").textContent = "Choisis d'abord une date."; return; } const m = { id: v || "m" + Date.now().toString(36), date: d, heure: $("#m-heure").value, adversaire: $("#m-adv").value.trim(), lieu: $("#m-lieu").value.trim() }; E.matchs = [...E.matchs.filter(x => x.id !== m.id), m]; fermer(); sauver(); },
    supprimerMatch: v => { fermer(); supprimerAvec("Match supprimé.", () => { E.matchs = E.matchs.filter(m => m.id !== v); }); },
    exporter: () => ouvrir(`<div class="pile"><h2>Copie de tes données</h2><p class="doux">Elle contient tout : programme, matchs, mesures et historique.</p>${globalThis.claude?.use ? "" : '<button class="b fort large" data-a="fichier">Enregistrer un fichier</button><p class="doux petit">Sur iPhone, choisis « Enregistrer dans Fichiers », de préférence sur iCloud Drive.</p>'}<button class="b large" data-a="copier">Copier le texte</button><textarea id="copie" rows="4" readonly aria-label="Texte de la copie">${h(texteCopie())}</textarea><button class="b nu large" data-a="fermer">Fermer</button></div>`),
    fichier: async (v, d, el) => {
      const f = new File([texteCopie()], `hoop-performance-${L.cleJour(Date.now())}.txt`, { type: "text/plain" });
      try {
        if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
        else { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }
        el.textContent = "Fichier créé"; copieFaite();
      } catch (e) { if (e.name !== "AbortError") el.textContent = "Impossible ici : copie plutôt le texte"; }
    },
    copier: async (v, d, el) => { const z = $("#copie"); try { await navigator.clipboard.writeText(z.value); el.textContent = "Texte copié"; copieFaite(); } catch { z.focus(); z.select(); el.textContent = "Texte sélectionné : copie-le à la main"; } },
    importer: () => ouvrir(`<div class="pile"><h2>Restaurer une copie</h2><p class="doux">Elle remplacera tout ce qui est dans l'application.</p><label class="champ">Fichier de copie<input type="file" id="fichierCopie" data-c="fichierCopie" accept=".txt,.json,text/plain,application/json"></label><label class="champ">Ou colle le texte<textarea id="colle" rows="5"></textarea></label><p id="i-err" role="alert"></p><button class="b fort large" data-a="restaurer">Restaurer</button><button class="b nu large" data-a="fermer">Annuler</button></div>`),
    restaurer: () => { let n = null; try { n = L.verifier(JSON.parse($("#colle").value)); } catch {} if (!n) { $("#i-err").textContent = "Ce texte n'est pas une copie complète de Hoop Performance. Rien n'a été modifié."; return; } fermer(); remplacer(n, "Copie restaurée."); },
    essayerRappel: async () => {
      const dire = (texte, attente) => { ui.essai = { texte, attente }; if (ui.onglet === "reglages" && !ui.plein) rendre(); };
      dire("Envoi…", true);
      if (!await R.essayer()) return dire("Envoi impossible. Vérifie le réseau, puis réessaie.");
      dire("C'est parti : verrouille ton iPhone, elle arrive dans 10 secondes.", true);
      const r = await R.resultat(), heure = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
      dire(!r ? "Le relais n'a pas confirmé l'envoi. Vérifie le réseau, puis réessaie."
        : r.statut < 300 ? `Notification acceptée à ${heure}. Rien reçu ? Dans Réglages de l'iPhone, Notifications, Hoop, autorise l'écran verrouillé et les sons, et coupe le mode Concentration.`
        : `Notification refusée (${r.statut} ${r.raison}). Réessaie une fois. Si ça recommence, envoie cette ligne à Claude.`);
    },
    effacer: () => confirmer("Tout effacer ?", "Séances, charges, matchs et réglages reviendront à zéro. Fais d'abord une copie si tu veux les garder.", "Tout effacer", () => remplacer({ ...D.etat(), reprise: { seances: 0, series: 0 } }, "Données effacées.")),
  };
  const texteCopie = () => { const { synchro, ...propre } = E; return JSON.stringify(propre); };
  function copieFaite() { E.copie = { date: Date.now() }; garder(); if (!ui.plein) rendre(); }
  // Remplace tout en marquant les anciennes séances comme supprimées, pour que la synchronisation ne les fasse pas revenir.
  function remplacer(nouveau, texte) {
    const avant = L.copie(E), poser = (n, ancien) => { const t = Date.now(), ids = new Set(n.seances.map(s => s.id)), sup = {}; for (const s of ancien.seances) if (!ids.has(s.id)) sup[s.id] = t; for (const s of n.seances) s.maj = t;
      E = { ...n, supprimees: { ...ancien.supprimees, ...sup }, synchro: ancien.synchro, maj: ancien.maj }; for (const id of ids) delete E.supprimees[id]; if (!E.synchro) delete E.synchro; };
    poser(nouveau, avant); ui.seance = null; ui.plein = false; sauver(); toast(texte, () => { poser(avant, L.copie(E)); sauver(); });
  }
  // Changer une série non validée change aussi les suivantes : inutile de ressaisir la charge à chaque fois.
  function modifierSerie(e, k, champ, v) { const s = e.sets[k], etait = s.fait; s[champ] = v; if (!etait) for (const x of e.sets.slice(k + 1)) if (!x.fait) x[champ] = v; }

  const BORNES = { series: [1, 12], cible: [1, 600], repos: [0, 900], pas: [0.25, 50], charge: [0, 1000], reps: [1, 600] };
  function lireNombre(champ, texte) { const n = L.nombre(texte), [a, b] = BORNES[champ]; if (n == null || n < a || n > b || (!["charge", "pas"].includes(champ) && n % 1)) { toast(`Valeur non reconnue : entre un nombre ${["charge", "pas"].includes(champ) ? "" : "entier "}de ${fr(a)} à ${b}.`); return undefined; } return n; }
  const vide = (champ, t) => champ === "charge" && (!t.trim() || L.nombre(t) === 0);
  const C = {
    exo: (el, d) => { const e = exoProg(ui.exo), c = d.champ; if (el.type === "checkbox") e[c] = el.checked; else if (el.tagName === "SELECT") e[c] = el.value; else if (c === "nom" || c === "conseil") { const t = el.value.trim(); if (t || c === "conseil") e[c] = t; } else if (vide(c, el.value)) e[c] = null; else { const n = lireNombre(c, el.value); if (n !== undefined) e[c] = n; } sauver(); },
    serieActive: (el, d) => { const e = exoActif(), k = Math.min(E.active.serie, e.sets.length - 1), n = vide(d.champ, el.value) ? null : lireNombre(d.champ, el.value); if (n !== undefined) modifierSerie(e, k, d.champ, n); sauver(); },
    case: (el, d) => { E.active[d.champ][d.i].ok = el.checked; sauver(); },
    prop: (el, d) => { E.active.bilan.propositions[d.i].ok = el.checked; sauver(); },
    fichierCopie: async el => { if (el.files[0]) $("#colle").value = await el.files[0].text(); },
    note: el => { E.active.bilan.note = el.value; garder(); },
    exoProgres: el => { ui.exoProgres = el.value; ui.point = null; rendre(); },
    dateSeance: el => { const s = E.seances.find(x => x.id === ui.seance); if (!el.value || el.value > L.cleJour(Date.now())) return rendre(); const j = L.deCle(el.value), v = new Date(s.debut), n = new Date(j.getFullYear(), j.getMonth(), j.getDate(), v.getHours(), v.getMinutes()).getTime(); s.fin += n - s.debut; s.debut = n; s.maj = Date.now(); sauver(); },
    serie: (el, d) => { const s = E.seances.find(x => x.id === ui.seance), z = s.exos[d.i].sets[d.k], n = vide(d.champ, el.value) ? null : lireNombre(d.champ, el.value); if (n !== undefined) { z[d.champ] = n; s.maj = Date.now(); } sauver(); },
    reglage: (el, d) => { E.reglages[d.champ] = el.checked; sauver(); if (d.champ === "son" && el.checked) { reveillerSon(); son(); } },
    rappel: async el => {
      if (!el.checked) { const fini = R.desactiver(); rendre(); return fini; }
      const attente = R.activer(); activation = true; rendre(); // activer() d'abord : iOS veut la demande dans l'appui
      const e = await attente.catch(() => "panne"); activation = false; if (ui.onglet === "reglages" && !ui.plein) rendre();
      toast(e === "actif" ? "Notifications activées. Fais un essai." : e === "panne" ? "Activation impossible pour l'instant. Vérifie le réseau, puis réessaie." : "Notifications non autorisées.");
      if (e === "actif") R.suivre(L.rappelRepos(E));
    },
    club: (el, d) => { if (el.value) E.club[d.champ] = el.value; garder(); },
    reprise: (el, d) => { const n = L.nombre(el.value, 100000); if (n != null) E.reprise[d.champ] = Math.round(n); sauver(); },
  };
  document.addEventListener("click", ev => { const el = ev.target.closest("[data-a]"); if (!el || el.disabled) return; if (E.active) reveillerSon(); A[el.dataset.a](el.dataset.v, el.dataset, el); });
  document.addEventListener("change", ev => { const el = ev.target.closest("[data-c]"); if (el) C[el.dataset.c](el, el.dataset); });
  document.addEventListener("input", ev => { if (ev.target.id === "note") C.note(ev.target); });
  document.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target.matches("input[data-c]")) ev.target.blur(); });
  $("#dialogue").addEventListener("click", ev => { if (ev.target === ev.currentTarget) fermer(); });
  addEventListener("resize", dessinerCourbe);

  // --- Démarrage ---
  S.surStatut(s => { const z = $("#statut"); if (z) z.textContent = STATUTS[s]; });
  async function synchroniser() {
    const n = await S.connecter(() => E);
    if (!n) return;
    const change = JSON.stringify(n) !== JSON.stringify(E); E = n;
    if (change && !(document.activeElement?.matches?.("input,textarea") || $("#dialogue").open)) rendre();
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { R.nettoyer(); if (!ui.plein) rendre(); else { tic(); ecranAllume(); } if (globalThis.claude?.use) synchroniser(); } });
  addEventListener("online", () => S.pousser());
  R.surPanne(() => annulation || toast("Pas de notification pour ce repos : le relais ne répond pas. Garde l'app ouverte pour le son."));
  (async () => {
    const connu = !!S.lire();
    if (!connu && globalThis.claude?.use) await Promise.race([synchroniser(), new Promise(r => setTimeout(r, 10000))]); else synchroniser();
    if (E.active) ui.plein = !E.active.bilan && Date.now() - finReelle(E.active) < 3 * 3600000;
    S.secourir(E); rendre();
    navigator.storage?.persist?.().catch(() => {});
    if (!globalThis.claude?.use && isSecureContext && navigator.serviceWorker) {
      const ancienne = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (ancienne) toast("Nouvelle version prête.", () => location.reload(), "Recharger"); });
      navigator.serviceWorker.register("./sw.js").catch(() => {});
      R.suivre(L.rappelRepos(E)); R.nettoyer();
    }
  })();
})();
