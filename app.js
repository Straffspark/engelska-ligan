// Engelska ligan – frågesport. Allt innehåll ligger i fragor.json.
const app = document.getElementById('app');
const TECKEN = ['1', 'X', '2'];
const LAGER = 'engelska-ligan-1';

/* ---------- sparade resultat ---------- */
const tomt = () => ({ svar: {}, djup: {}, kupong: null });
let sparat = tomt();
try { sparat = { ...tomt(), ...JSON.parse(localStorage.getItem(LAGER) || '{}') }; } catch { /* privat läge */ }
const spara = () => { try { localStorage.setItem(LAGER, JSON.stringify(sparat)); } catch { /* fullt eller avstängt */ } };

/* ---------- frågorna ---------- */
let teman = [];
const fraga = new Map();   // id -> { ...fråga, tema }

async function hamta() {
  const r = await fetch('fragor.json');
  if (!r.ok) throw new Error(r.status);
  const d = await r.json();
  teman = d.teman;
  for (const t of teman) for (const f of t.fragor) fraga.set(f.id, { ...f, tema: t });
  // Städa bort en gammal kupong om frågorna har ändrats.
  if (sparat.kupong && !sparat.kupong.ids.every(id => fraga.has(id))) sparat.kupong = null;
}

/* ---------- småverktyg ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Håller ihop ord som FA-cupen och klubb-VM, som annars kan brytas efter bindestrecket
const txt = s => esc(s).replace(/\b(?:(?:FA|VM|A)-[a-zåäö]+|[a-z]+-[VE]M\b)/gi, '<span class="hel">$&</span>');
const talAv = s => { const m = s.replace(/[\u00a0 ](?=\d{3}(?!\d))/g, '').match(/\d+(?:,\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : 0; };
function slump(fro) {                      // samma frö ger alltid samma ordning
  let h = 2166136261;
  for (const c of fro) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function blanda(lista, rnd = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Första svaret i filen är alltid rätt. Här bestäms i vilken ordning de visas.
function ordning(f, nyckel) {
  const i = [0, 1, 2];
  if (f.ordna) return i.sort((a, b) => talAv(f.svar[a]) - talAv(f.svar[b]));
  const r = slump(sparat.kupong.fro + nyckel);
  for (let n = 0; n < 5; n++) r();
  return blanda(i, r);
}
const ring = (extra = '') => `<svg class="ring ${extra}" aria-hidden="true"><use href="#ring"/></svg>`;
const plural = (n, en, flera) => `${n} ${n === 1 ? en : flera}`;

/* ---------- kuponger ---------- */
const nyttFro = () => Math.random().toString(36).slice(2, 10);
function nyKupong(typ, namn, ids) {
  sparat.kupong = { typ, namn, ids, fro: nyttFro(), svar: {}, djup: {}, sido: {}, klar: false };
  spara();
  ga('#/kupong/1');
}
function blandadKupong() {
  // 13 frågor ur olika teman. Osedda frågor först, sedan sådana man har svarat fel på.
  const val = blanda(teman).map(t => {
    const osedd = t.fragor.filter(f => !(f.id in sparat.svar));
    const fel = t.fragor.filter(f => sparat.svar[f.id] === 0);
    const ur = osedd.length ? osedd : fel.length ? fel : t.fragor;
    return { f: ur[Math.floor(Math.random() * ur.length)], tur: osedd.length ? 0 : fel.length ? 1 : 2 };
  }).sort((a, b) => a.tur - b.tur).slice(0, 13).map(v => v.f);
  nyKupong('blandad', 'Blandad kupong', val.sort((a, b) => a.niva - b.niva).map(f => f.id));
}
const temaKupong = t => nyKupong(t.id, t.namn, t.fragor.map(f => f.id));
const missar = () => [...fraga.keys()].filter(id => sparat.svar[id] === 0);
const missKupong = ids => nyKupong('missar', 'Dina missar', blanda(ids).slice(0, 13));

const rattIndex = (f, nyckel) => ordning(f, nyckel).indexOf(0);
function forstaObesvarade() {
  const k = sparat.kupong;
  const i = k.ids.findIndex(id => !(id in k.svar));
  return i < 0 ? k.ids.length : i;
}

/* ---------- vägar i adressen ---------- */
const ga = h => { if (location.hash === h) visa(); else location.hash = h; };
function vag() {
  const d = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (d[0] === 'om') return { vy: 'om' };
  if (d[0] === 'facit' && sparat.kupong) return { vy: 'facit' };
  if (d[0] === 'kupong' && sparat.kupong) {
    const n = +d[1];
    if (n >= 1 && n <= sparat.kupong.ids.length) {
      const v = { vy: 'fraga', n: n - 1, id: sparat.kupong.ids[n - 1], bas: `#/kupong/${n}` };
      let i = 2;
      if (d[i] === 'vidare') {
        v.vidare = true; i++;
        if (d[i] && d[i] !== 'fordjupning' && fraga.has(d[i])) { v.sido = d[i]; i++; }
      }
      if (d[i] === 'fordjupning' && +d[i + 1] >= 1 && +d[i + 1] <= 3) v.djup = +d[i + 1] - 1;
      return v;
    }
  }
  return { vy: 'start' };
}

/* ---------- startsidan ---------- */
function rutnat(k) {
  let ut = '';
  for (let n = 0; n < 13; n++) {
    const id = k?.ids[n], f = id && fraga.get(id), mitt = id !== undefined ? k.svar[id] : undefined;
    const ratt = f && mitt !== undefined ? rattIndex(f, id) : -1;
    for (let i = 0; i < 3; i++) {
      const klass = mitt === undefined ? '' : i === ratt ? 'ratt' : i === mitt ? 'fel' : '';
      ut += `<span class="ruta ${klass}">${TECKEN[i]}</span>`;
    }
  }
  return `<div class="rutnat" aria-hidden="true">${ut}</div>`;
}
function temaRad(t) {
  const s = t.fragor.map(f => sparat.svar[f.id]), ratt = s.filter(x => x === 1).length, sedda = s.filter(x => x !== undefined).length;
  const djup = t.fragor.map(f => sparat.djup[f.id] || []), harDjup = djup.some(d => d.some(x => x != null));
  return `<li><button class="tema" data-tema="${t.id}">
    <span class="tema-rad"><span class="tema-namn">${txt(t.namn)}</span>${sedda ? `<span class="tema-antal">${ratt} av ${t.fragor.length}<span class="dold"> rätt</span></span>` : ''}</span>
    <span class="tema-text">${txt(t.text)}</span>
    <span class="remsa" aria-hidden="true">${s.map(x => `<i class="${x === 1 ? 'r' : x === 0 ? 'f' : ''}"></i>`).join('')}</span>
    ${harDjup ? `<span class="remsa djup" aria-hidden="true">${djup.map(d => `<b>${[0, 1, 2].map(i => `<u class="${d[i] === 1 ? 'r' : ''}"></u>`).join('')}</b>`).join('')}</span>` : ''}
  </button></li>`;
}
function start() {
  const k = sparat.kupong, pagar = k && !k.klar, borjad = k && Object.keys(k.svar).length > 0;
  const fel = missar(), r = Object.values(sparat.svar).filter(x => x === 1).length;
  const dj = Object.values(sparat.djup).flat().filter(x => x === 1).length;
  const kort = pagar
    ? `<h2>${txt(k.namn)}</h2><p>Du är på fråga ${Math.min(forstaObesvarade() + 1, k.ids.length)} av ${k.ids.length}.</p>${rutnat(k)}
       <button class="knapp" data-gor="fortsatt">Fortsätt</button><button class="lank" data-gor="blandad">Ny blandad kupong</button>`
    : `<h2>Blandad kupong</h2><p>13 frågor ur olika teman.</p>${rutnat(borjad && k.typ === 'blandad' ? k : null)}
       <button class="knapp" data-gor="blandad">Starta</button>`;
  app.innerHTML = `
    <div class="start-vanster">
      <header class="start-topp"><h1 tabindex="-1">Engelska<br>ligan</h1><p>Frågesport om de två högsta divisionerna i engelsk fotboll, från 1888 till i dag.</p></header>
      <section class="ark hog start-kupong" aria-label="${pagar ? 'Påbörjad kupong' : 'Blandad kupong'}">${kort}</section>
    </div>
    <section aria-labelledby="valj">
      <h2 class="rubrik-grund" id="valj">Välj tema</h2>
      <p>${r || dj ? `Du har klarat ${r} av ${fraga.size} frågor och ${dj} av ${fraga.size * 3} fördjupningar.` : `${teman.length} teman med 13 frågor i varje. Till varje fråga finns tre fördjupningsfrågor.`}</p>
      <ul class="ark teman">
        ${fel.length ? `<li><button class="tema" data-gor="missar"><span class="tema-rad"><span class="tema-namn">Dina missar</span><span class="tema-antal">${plural(fel.length, 'fråga', 'frågor')}</span></span><span class="tema-text">Försök igen med dem du har svarat fel på</span></button></li>` : ''}
        ${teman.map(temaRad).join('')}
      </ul>
      <div class="start-fot pa-grund"><a class="lank" href="#/om">Om appen och källorna</a></div>
    </section>`;
}

/* ---------- frågorna på arken ---------- */
const tillbakaPil = '<svg viewBox="0 0 11 18" aria-hidden="true"><path d="M9 2 2 9l7 7"/></svg>';
function kupongRad(n) {
  const k = sparat.kupong;
  return `<ol class="rad" aria-label="Kupongen">${k.ids.map((id, i) => {
    const mitt = k.svar[id];
    if (mitt === undefined) return `<li class="ruta ${i === n ? 'nu' : ''}" ${i === n ? 'aria-current="step"' : ''}>${i + 1}</li>`;
    const ok = mitt === rattIndex(fraga.get(id), id);
    return `<li class="ruta ${ok ? 'ratt' : 'fel'} ${i === n ? 'nu' : ''}" ${i === n ? 'aria-current="step"' : ''}><span class="dold">Fråga ${i + 1} ${ok ? 'rätt' : 'fel'}, tecken </span>${TECKEN[mitt]}</li>`;
  }).join('')}</ol>`;
}
function alternativ(f, nyckel, mitt) {
  const o = ordning(f, nyckel), klar = mitt !== undefined && mitt !== null;
  return `<div class="svar" role="group" aria-label="Svarsalternativ">${o.map((s, i) => {
    const klass = !klar ? '' : s === 0 ? 'ratt' : i === mitt ? 'fel' : 'ovrig';
    return `<button class="alt ${klass}" data-i="${i}" ${klar ? 'aria-disabled="true"' : ''}><span class="tecken"><b>${TECKEN[i]}</b>${klar && i === mitt ? ring() : ''}</span><span class="txt">${txt(f.svar[s])}${klar && s === 0 ? '<span class="dold"> (rätt svar)</span>' : klar && i === mitt ? '<span class="dold"> (ditt svar)</span>' : ''}</span></button>`;
  }).join('')}</div>`;
}
const besked = (f, ok, nytt) => `<div class="besked ${nytt ? 'nytt' : ''}"><h2>${ok ? 'Rätt' : 'Fel'}</h2><p>${ok ? '' : `Rätt svar: ${txt(f.svar[0])}. `}${txt(f.fakta)}</p></div>`;

// Vad som är den aktuella frågan på varje nivå, och var svaret sparas.
function lage(v) {
  const k = sparat.kupong, id = v.sido || v.id, f = fraga.get(id);
  if (v.djup !== undefined) return {
    f: f.fordjupning[v.djup], nyckel: `${id}/${v.djup}`, mitt: k.djup[id]?.[v.djup],
    satt(i, ok) { (k.djup[id] ??= [null, null, null])[v.djup] = i; (sparat.djup[id] ??= [null, null, null])[v.djup] = ok ? 1 : 0; },
  };
  if (v.sido) return { f, nyckel: `sido/${id}`, mitt: k.sido[id], satt(i, ok) { k.sido[id] = i; sparat.svar[id] = ok ? 1 : 0; } };
  return { f, nyckel: id, mitt: k.svar[id], satt(i, ok) { k.svar[id] = i; sparat.svar[id] = ok ? 1 : 0; if (forstaObesvarade() === k.ids.length) k.klar = true; } };
}
function nasta(v) {
  const k = sparat.kupong;
  if (k.klar) return { h: '#/facit', t: 'Visa facit' };
  const i = k.ids.findIndex((id, j) => j > v.n && !(id in k.svar));
  const j = i < 0 ? forstaObesvarade() : i;
  if (j === v.n) return { h: v.bas, t: 'Till kupongens fråga' };
  return { h: `#/kupong/${j + 1}`, t: 'Nästa fråga' };
}
function valrad(v) {
  const n = nasta(v), k = sparat.kupong, id = v.sido || v.id;
  const upp = v.sido ? `${v.bas}/vidare/${v.sido}` : v.bas;
  const kvar = [0, 1, 2].filter(i => k.djup[id]?.[i] == null);
  let djup = '';
  if (v.djup === undefined && !(v.vidare && !v.sido)) {
    djup = kvar.length
      ? `<a class="knapp gul" href="${upp}/fordjupning/${kvar[0] + 1}"><span>Fördjupning<small>${kvar.length === 3 ? 'tre frågor till' : plural(kvar.length, 'fråga kvar', 'frågor kvar')}</small></span></a>`
      : `<a class="knapp rosa" href="${v.bas}/vidare">Gräv vidare</a>`;
  } else if (v.djup !== undefined) {
    const nk = kvar.find(i => i > v.djup) ?? kvar[0];
    djup = nk !== undefined
      ? `<a class="knapp gul" href="${upp}/fordjupning/${nk + 1}"><span>Nästa fördjupning<small>${nk + 1} av 3</small></span></a>`
      : `<a class="knapp rosa" href="${v.bas}/vidare">Gräv vidare</a>`;
  }
  return `<nav class="val" aria-label="Gå vidare">${djup}<a class="knapp vidare" href="${n.h}">${n.t}</a></nav>`;
}
function djupRutor(id, nu) {
  const d = sparat.kupong.djup[id] || [], f = fraga.get(id);
  return `<ol class="rad tre" aria-label="Fördjupningsfrågor">${[0, 1, 2].map(i => {
    if (d[i] == null) return `<li class="ruta ${i === nu ? 'nu' : ''}">${i + 1}</li>`;
    const ok = d[i] === rattIndex(f.fordjupning[i], `${id}/${i}`);
    return `<li class="ruta ${ok ? 'ratt' : 'fel'} ${i === nu ? 'nu' : ''}"><span class="dold">${ok ? 'rätt' : 'fel'} </span>${TECKEN[d[i]]}</li>`;
  }).join('')}</ol>`;
}
function vidareLista(v) {
  // Tre frågor om närliggande saker. Byt ut dem som redan är besvarade mot nya, om det går.
  const k = sparat.kupong, tagna = new Set([v.id]);
  const lista = [], ko = [...fraga.get(v.id).mer], sedda = new Set(ko);
  while (ko.length && lista.length < 3) {
    const id = ko.shift(), f = fraga.get(id);
    if (!f || tagna.has(id)) continue;
    if (k.sido[id] === undefined && !(id in k.svar) && !k.ids.includes(id)) { lista.push(id); tagna.add(id); }
    for (const m of f.mer) if (!sedda.has(m)) { sedda.add(m); ko.push(m); }
  }
  return lista;
}
function visaFraga(v, inpass) {
  const k = sparat.kupong, l = lage(v), rot = fraga.get(v.id), klar = l.mitt !== undefined && l.mitt !== null;
  // Fördjupning och sidospår går att öppna först när frågan ovanför är besvarad.
  if ((v.djup !== undefined || v.vidare) && k.svar[v.id] === undefined) return ga(v.bas);
  if (v.djup !== undefined && v.sido && k.sido[v.sido] === undefined) return ga(`${v.bas}/vidare/${v.sido}`);

  const topp = `<div class="topp pa-grund"><a href="#/">${tillbakaPil}Kuponger</a><span>${txt(k.namn)}</span></div>`;
  let mitt;
  if (v.vidare && !v.sido) {
    const l3 = vidareLista(v);
    mitt = `<a class="forald" href="${v.bas}">${txt(rot.fraga)} <strong>${txt(rot.svar[0])}</strong></a>
      <article class="ark rosa ${inpass}"><div class="nivarad"><h2 tabindex="-1" data-fokus>Gräv vidare</h2></div>
      ${l3.length ? `<p>Frågor från andra delar av historien som hänger ihop med den här.</p><ul class="sparlista">${l3.map(id => `<li><a class="spar" href="${v.bas}/vidare/${id}"><span class="spar-text">${txt(fraga.get(id).fraga)}</span></a></li>`).join('')}</ul>` : '<p>Här finns inga fler frågor just nu. Fortsätt med kupongen, så dyker det upp nya spår.</p>'}</article>`;
  } else if (v.djup !== undefined) {
    const id = v.sido || v.id, over = fraga.get(id);
    mitt = `<a class="forald" ${v.sido ? 'style="background:var(--rosa)"' : ''} href="${v.sido ? `${v.bas}/vidare/${v.sido}` : v.bas}">${txt(over.fraga)} <strong>${txt(over.svar[0])}</strong></a>
      <article class="ark gul hog ${inpass}"><div class="nivarad"><p>Fördjupning</p>${djupRutor(id, v.djup)}</div>
      <h1 class="fraga" tabindex="-1" data-fokus>${txt(l.f.fraga)}</h1>${alternativ(l.f, l.nyckel, l.mitt)}
      <div class="dom" aria-live="polite">${klar ? besked(l.f, l.mitt === rattIndex(l.f, l.nyckel)) : ''}</div></article>`;
  } else if (v.sido) {
    mitt = `<article class="ark rosa ${inpass}"><div class="nivarad"><p>${txt(l.f.tema.namn)}</p></div>
      <h1 class="fraga" tabindex="-1" data-fokus>${txt(l.f.fraga)}</h1>${alternativ(l.f, l.nyckel, l.mitt)}
      <div class="dom" aria-live="polite">${klar ? besked(l.f, l.mitt === rattIndex(l.f, l.nyckel)) : ''}</div></article>`;
  } else {
    mitt = `<article class="ark hog ${inpass}">${kupongRad(v.n)}
      ${k.typ === 'blandad' || k.typ === 'missar' ? `<p class="tema-lapp">${txt(rot.tema.namn)}</p>` : ''}
      <h1 class="fraga" tabindex="-1" data-fokus><span class="dold">Fråga ${v.n + 1} av ${k.ids.length}. </span>${txt(rot.fraga)}</h1>${alternativ(l.f, l.nyckel, l.mitt)}
      ${!klar && v.n === 0 ? '<p class="tips tangent">Du kan också svara med tangenterna 1, X och 2.</p>' : ''}
      <div class="dom" aria-live="polite">${klar ? besked(l.f, l.mitt === rattIndex(l.f, l.nyckel)) : ''}</div></article>`;
  }
  app.innerHTML = topp + mitt + (klar || (v.vidare && !v.sido) ? valrad(v) : '');
}
function svara(i) {
  const v = vag();
  if (v.vy !== 'fraga' || (v.vidare && !v.sido && v.djup === undefined)) return;
  const l = lage(v);
  if (l.mitt !== undefined && l.mitt !== null) return;
  const ratt = rattIndex(l.f, l.nyckel), ok = i === ratt;
  l.satt(i, ok); spara();
  app.querySelectorAll('.alt').forEach((b, j) => {
    b.setAttribute('aria-disabled', 'true');
    b.classList.add('nyss', j === ratt ? 'ratt' : j === i ? 'fel' : 'ovrig');
    if (j === i) b.querySelector('.tecken').insertAdjacentHTML('beforeend', ring('rita'));
  });
  app.querySelector('.tips')?.remove();
  app.querySelector('.dom').innerHTML = besked(l.f, ok, true);
  const rad = app.querySelector('.ark .rad');
  if (rad) rad.outerHTML = v.djup !== undefined ? djupRutor(v.sido || v.id, v.djup) : kupongRad(v.n);
  app.insertAdjacentHTML('beforeend', valrad(v));
  // Se till att förklaringen syns ovanför knapparna.
  const b = app.querySelector('.besked').getBoundingClientRect(), n = app.querySelector('.val').getBoundingClientRect();
  if (b.bottom > n.top - 12) scrollBy({ top: b.bottom - n.top + 26, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

/* ---------- facit ---------- */
function omdome(r, av) {
  if (r === av) return av === 13 ? 'Bättre än så går det inte.' : 'Alla rätt den här gången.';
  if (av < 13) return r ? 'Resten ligger kvar bland dina missar tills de sitter.' : 'De ligger kvar bland dina missar tills de sitter.';
  if (r >= 10) return 'På Stryktipset hade det gett utdelning.';
  if (r >= 7) return `${['Tre', 'Två', 'En'][r - 7]} rätt till hade gett utdelning på Stryktipset.`;
  if (r >= 4) return 'Den som bara gissar får i snitt drygt fyra rätt.';
  return 'Färre än den som bara gissar. Det kan bara bli bättre.';
}
function facit() {
  const k = sparat.kupong;
  if (!k.klar) return ga(`#/kupong/${forstaObesvarade() + 1}`);
  const fel = k.ids.filter(id => k.svar[id] !== rattIndex(fraga.get(id), id)), r = k.ids.length - fel.length;
  let dj = 0, djR = 0;
  for (const [id, d] of Object.entries(k.djup)) d.forEach((x, i) => { if (x != null) { dj++; if (x === rattIndex(fraga.get(id).fordjupning[i], `${id}/${i}`)) djR++; } });
  const ti = teman.findIndex(t => t.id === k.typ), nt = ti >= 0 ? teman[(ti + 1) % teman.length] : null;
  app.innerHTML = `<div class="topp pa-grund"><a href="#/">${tillbakaPil}Kuponger</a><span>${txt(k.namn)}</span></div>
    <article class="ark"><h1 class="poang" tabindex="-1" data-fokus><b>${r}</b><span>rätt av ${k.ids.length}</span></h1>
      <p class="omdome">${omdome(r, k.ids.length)}</p>${dj ? `<p class="omdome djup">Fördjupningar: ${djR} rätt av ${dj}.</p>` : ''}
      <ol class="facit">${k.ids.map((id, i) => {
        const f = fraga.get(id), ratt = rattIndex(f, id), mitt = k.svar[id];
        return `<li><a class="facit-rad" href="#/kupong/${i + 1}"><span class="facit-nr">${i + 1}</span><span class="facit-fraga">${txt(f.fraga)}</span><span class="facit-tecken" aria-label="${mitt === ratt ? 'Rätt' : 'Fel'}. Rätt svar: ${esc(f.svar[0])}">${TECKEN.map((t, j) => `<span class="ruta ${j === ratt ? 'ratt' : j === mitt ? 'fel' : ''}" aria-hidden="true">${t}${j === mitt ? ring() : ''}</span>`).join('')}</span></a></li>`;
      }).join('')}</ol></article>
    <nav class="val" aria-label="Gå vidare">${fel.length ? '<button class="knapp" data-gor="missar-nu">Öva på missarna</button>' : ''}${nt ? `<button class="knapp" data-tema="${nt.id}"><span>Nästa tema<small>${txt(nt.namn)}</small></span></button>` : '<button class="knapp" data-gor="blandad">Ny blandad kupong</button>'}</nav>`;
}

/* ---------- om appen ---------- */
function om() {
  app.innerHTML = `<div class="topp pa-grund"><a href="#/">${tillbakaPil}Kuponger</a></div>
  <article class="ark om"><h1 tabindex="-1" data-fokus>Om appen</h1>
    <p>Frågorna handlar om högsta och näst högsta divisionen i England: Football League från 1888, andradivisionen från 1892, Premier League från 1992 och Championship från 2004. ”Högsta divisionen” betyder alltså First Division fram till 1992 och Premier League därefter. Två teman handlar om cuperna: ett om FA-cupen och Ligacupen, ett om de engelska lagen i Europa.</p>
    <h2>Så gick frågorna till</h2>
    <p>428 av de 884 svaren är uträknade ur resultaten från drygt 108\u00a0000 ligamatcher, nära 26\u00a0000 cupmatcher och 2\u00a0900 matcher i Europa. 225 är kontrollerade mot Wikipedia, Premier Leagues webbplats och svenska och engelska medier. De sista 231 är allmänt kända fakta som inte har slagits upp ett och ett.</p>
    <p>Uppgifterna gäller till och med säsongen 2025/26 om inget annat står i frågan.</p>
    <h2>Källor</h2>
    <p>Matchresultat: <a href="https://github.com/jalapic/engsoccerdata">engsoccerdata</a> av James P. Curley, <a href="https://github.com/openfootball/england">openfootball</a> och <a href="https://github.com/schochastics/football-data">football-data</a> av David Schoch.</p>
    <p>Rekord och spelarstatistik: Wikipedias sidor om <a href="https://en.wikipedia.org/wiki/Premier_League_records_and_statistics">Premier Leagues rekord</a>, <a href="https://en.wikipedia.org/wiki/List_of_English_football_first_tier_top_scorers">skyttekungar</a>, <a href="https://en.wikipedia.org/wiki/Football_records_and_statistics_in_England">engelska rekord</a>, <a href="https://en.wikipedia.org/wiki/List_of_English_football_championship-winning_managers">managers</a> och <a href="https://en.wikipedia.org/wiki/EFL_Championship">Championship</a>.</p>
    <p>Arenor: Wikipedias sidor om <a href="https://en.wikipedia.org/wiki/List_of_Premier_League_stadiums">Premier Leagues arenor</a> och om varje arena för sig.</p>
    <p>FA-cupen och Ligacupen: Wikipedias sidor om <a href="https://en.wikipedia.org/wiki/FA_Cup">FA-cupen</a>, <a href="https://en.wikipedia.org/wiki/EFL_Cup">Ligacupen</a> och ett dussin av finalerna.</p>
    <p>Europa: Wikipedias sida om <a href="https://en.wikipedia.org/wiki/English_football_clubs_in_international_competitions">engelska klubbar i internationella cuper</a>.</p>
    <h2>Dina resultat</h2>
    <p>De sparas bara i den här webbläsaren. Appen fungerar utan uppkoppling när den har öppnats en gång, och går att lägga på hemskärmen.</p>
    <button class="knapp" data-gor="nollstall">Nollställ mina resultat</button>
    <p role="status" data-status></p>
  </article>`;
}

/* ---------- visa ---------- */
let forra = null;
const djupniva = v => v.vy !== 'fraga' ? -1 : (v.vidare ? 1 : 0) + (v.sido ? 1 : 0) + (v.djup !== undefined ? 1 : 0);
function visa() {
  const v = vag(), byte = forra !== null;
  document.body.dataset.vy = v.vy;
  if (v.vy === 'fraga') {
    const upp = byte && forra.vy === 'fraga' && djupniva(v) > djupniva(forra), ned = byte && forra.vy === 'fraga' && djupniva(v) < djupniva(forra) && v.n === forra.n;
    visaFraga(v, !byte || ned ? '' : upp ? 'in-upp' : 'in-nasta');
  } else ({ start, facit, om })[v.vy]();
  document.title = (v.vy === 'fraga' || v.vy === 'facit' ? `${sparat.kupong.namn} – ` : v.vy === 'om' ? 'Om appen – ' : '') + 'Engelska ligan';
  if (byte) { scrollTo(0, 0); (app.querySelector('[data-fokus]') || app.querySelector('h1'))?.focus({ preventScroll: true }); }
  forra = v;
}

app.addEventListener('click', e => {
  const alt = e.target.closest('.alt');
  if (alt) return svara(+alt.dataset.i);
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.tema) return temaKupong(teman.find(t => t.id === b.dataset.tema));
  switch (b.dataset.gor) {
    case 'blandad': return blandadKupong();
    case 'fortsatt': return ga(`#/kupong/${Math.min(forstaObesvarade() + 1, sparat.kupong.ids.length)}`);
    case 'missar': return missKupong(missar());
    case 'missar-nu': { const k = sparat.kupong; return missKupong(k.ids.filter(id => k.svar[id] !== rattIndex(fraga.get(id), id))); }
    case 'nollstall':
      if (b.dataset.saker) { sparat = tomt(); spara(); b.remove(); app.querySelector('[data-status]').textContent = 'Dina resultat är nollställda.'; }
      else { b.dataset.saker = '1'; b.textContent = 'Tryck igen för att ta bort allt'; }
      return;
    case 'igen': return boot();
  }
});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const i = { 1: 0, x: 1, X: 1, 2: 2 }[e.key];
  if (i !== undefined) return svara(i);
  const t = e.target.closest('a, button');
  if (e.key === 'Enter' && (!t || t.matches('.alt[aria-disabled]'))) { const n = app.querySelector('.val .vidare'); if (n) { e.preventDefault(); n.click(); } }
});
addEventListener('hashchange', visa);

async function boot() {
  try { await hamta(); visa(); }
  catch {
    app.innerHTML = `<header class="start-topp"><h1>Engelska<br>ligan</h1></header><section class="ark"><h2>Frågorna gick inte att hämta</h2><p>Kontrollera uppkopplingen och försök igen.</p><p style="margin-top:16px"><button class="knapp" data-gor="igen">Försök igen</button></p></section>`;
  }
}
boot();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
