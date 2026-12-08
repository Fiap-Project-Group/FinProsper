/* Forja de Heróis — builder de ficha para Tormenta20 (vanilla JS, sem dependências) */
(function () {
  'use strict';
  const B = window.T20_BASE, L = window.T20_LIVROS;
  const FONTES = { T20: 'Livro Básico', HdA: 'Heróis de Arton', DdA: 'Deuses de Arton', AdA: 'Atlas de Arton', DB199: 'Dragão Brasil 199', DB204: 'Dragão Brasil 204' };
  const ATTR_IDS = B.ATTRS.map(a => a.id);
  const ATTR_ABBR = { for: 'FOR', des: 'DES', con: 'CON', int: 'INT', sab: 'SAB', car: 'CAR' };
  const SKILL_NAMES = B.SKILLS.map(s => s.n);
  const PATAMAR = n => n <= 4 ? 'Iniciante' : n <= 10 ? 'Veterano' : n <= 16 ? 'Campeão' : 'Lenda';
  const TREINO = n => n <= 6 ? 2 : n <= 14 ? 4 : 6;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/[^a-z0-9 -]/g, '').replace(/\s+/g, ' ').trim();
  const sinal = n => (n >= 0 ? '+' : '–') + Math.abs(n);
  const num = s => { const m = String(s || '').replace('–', '-').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; };
  const fonteTag = (src, p) => `<span class="fonte ${esc(src)}" title="${esc(FONTES[src] || src)}${p ? ', p. ' + p : ''}">${esc(src)}${p ? ' p.' + p : ''}</span>`;

  // ------------------------------------------------------------------ dados normalizados
  const CLASSES = B.CLASSES;
  const VARIANTES = L.variants.filter(v => v.base);
  const TABELAS = Object.fromEntries(L.variants.map(v => [v.n, v]));
  const RACAS = B.RACAS;
  const ORIGENS = [
    ...B.ORIGENS_T20.map(n => ({ n, src: 'T20', ben: 'Escolha dois benefícios da lista desta origem (perícias e/ou poderes) — Tormenta20, cap. 1.', core: true })),
    ...L.origins.map(o => ({ ...o, src: o.src }))
  ];
  const ESPECIFICOS = { Treinador: 'Treinador', Frade: 'Frade', Miragem: 'Miragem', 'Místico': 'Místico', Samurai: 'Samurai' };
  const POWERS = [];
  const addP = p => POWERS.push(Object.assign({ pre: '', d: '' }, p));
  L.classPowers.forEach(p => addP({ n: p.n, tipo: 'Classe', cls: p.c, pre: p.pre, d: p.d, src: p.src, p: p.p }));
  Object.entries(L.extraPowers).forEach(([cls, arr]) => arr.forEach(p => {
    if (p.n === 'Aumento de Atributo') return;
    const src = cls === 'Druida' ? 'DB204' : (CLASSES.find(c => c.n === cls) || {}).src;
    addP({ n: p.n, tipo: 'Classe', cls, pre: p.pre, d: p.d, src });
  }));
  L.generalPowers.forEach(p => addP({ n: p.n, tipo: p.t, pre: p.pre, d: p.d, src: p.src, p: p.p, races: p.races, gods: p.gods }));
  Object.entries(B.PODERES_T20).forEach(([tipo, arr]) => arr.forEach(n => addP({ n, tipo, src: 'T20', d: 'Poder do livro básico (descrição no Tormenta20).' })));
  Object.entries(B.CONCEDIDOS_T20).forEach(([god, arr]) => arr.forEach(n => {
    const ex = POWERS.find(p => p.tipo === 'Concedido' && p.src === 'T20' && p.n === n);
    if (ex) ex.gods += ', ' + god; else addP({ n, tipo: 'Concedido', gods: god, src: 'T20', d: 'Poder concedido do livro básico.' });
  }));
  L.distinctions.forEach(d => d.powers.forEach(p => addP({ n: p.n, tipo: 'Distinção', dist: d.n, pre: p.pre, d: p.d, src: d.src, p: d.p })));
  const AUMENTO = { n: 'Aumento de Atributo', tipo: 'Classe', cls: '*', src: 'T20', d: '+1 em um atributo. Pode ser escolhido várias vezes, mas apenas uma vez por patamar para um mesmo atributo.', repeat: true };
  POWERS.push(AUMENTO);
  POWERS.forEach(p => { p.repeat = p.repeat || /outras vezes|várias vezes|mais de uma vez/i.test(p.d); });

  const SPELLS = L.spells.map(s => ({ ...s }));
  const ARMAS = [...B.ARMAS_T20, ...L.weapons.filter(w => w.cat !== 'Munição')];
  const MUNICOES = L.weapons.filter(w => w.cat === 'Munição');
  const ARMADURAS = [...B.ARMADURAS_T20, ...L.armors];
  const ITENS = L.gear;
  const MAGICOS = L.magicItems;

  // ------------------------------------------------------------------ estado
  const NOVO = () => ({
    v: 1, nome: '', jogador: '', conceito: '', nivel: 1, divindade: '', livre: false,
    fontes: { T20: true, HdA: true, DdA: true, AdA: true, DB199: true, DB204: true },
    raca: '', racaLivre: [], heranca: '', duende: { nat: '', natAttr: '', tam: '', dons: [], presentes: [] },
    origem: '', origemBen: ['', ''],
    classe: '', variante: '', distincao: '',
    attrModo: 'pontos', base: { FOR: 0, DES: 0, CON: 0, INT: 0, SAB: 0, CAR: 0 },
    per: { fixo: {}, classe: [], int: [], raca: [], origem: [] },
    slots: {}, // chave -> {n, attr?}
    magias: [], magiasManuais: [],
    equip: { armas: [], armadura: '', escudo: '', itens: [], magicos: [], tibares: 0 },
    notas: ''
  });
  let S = carregar();
  let aba = 'personagem';
  function carregar() {
    try { const j = JSON.parse(localStorage.getItem('forja-t20') || 'null'); if (j && j.v) return Object.assign(NOVO(), j); } catch (e) { /* ignora */ }
    return NOVO();
  }
  function salvar() { try { localStorage.setItem('forja-t20', JSON.stringify(S)); } catch (e) { /* ignora */ } }
  const on = src => !src || S.fontes[src] !== false;

  // ------------------------------------------------------------------ cálculos
  const raca = () => RACAS.find(r => r.n === S.raca);
  const classe = () => CLASSES.find(c => c.n === S.classe);
  const variante = () => VARIANTES.find(v => v.n === S.variante && v.base === S.classe);
  const tabelaClasse = () => variante() || TABELAS[(classe() || {}).table] || null;
  function bonusRaca() {
    const r = raca(), b = Object.fromEntries(ATTR_IDS.map(a => [a, 0]));
    if (!r) return b;
    Object.entries(r.attr || {}).forEach(([a, v]) => b[a] += v);
    if (r.free) S.racaLivre.slice(0, r.free.n).forEach(a => { if (a) b[a] += r.free.v; });
    if (r.duende) {
      const d = S.duende;
      if (d.nat === 'Animal' && d.natAttr) b[d.natAttr] += 1;
      const t = B.DUENDE.tamanho.find(x => x.n === d.tam);
      if (t && t.attr) Object.entries(t.attr).forEach(([a, v]) => b[a] += v);
      (d.dons || []).forEach(a => { if (a) b[a] += 1; });
    }
    return b;
  }
  function slotsAtivos() { // slots com nível <= nível atual
    return Object.entries(S.slots).filter(([k, v]) => v && v.n && nivelSlot(k) <= S.nivel).map(([k, v]) => ({ k, ...v, lvl: nivelSlot(k) }));
  }
  function nivelSlot(k) { const m = k.match(/^c(\d+)/); return m ? +m[1] : 1; }
  function aumentos(ate) {
    const b = Object.fromEntries(ATTR_IDS.map(a => [a, 0]));
    slotsAtivos().forEach(s => { if (s.n === 'Aumento de Atributo' && s.attr && s.lvl <= (ate == null ? 99 : ate)) b[s.attr] += 1; });
    return b;
  }
  function atributos(ate) {
    const r = bonusRaca(), a = aumentos(ate), t = {};
    ATTR_IDS.forEach(id => t[id] = (S.base[id] || 0) + r[id] + a[id]);
    return t;
  }
  function pontosGastos() { return ATTR_IDS.reduce((s, a) => s + (B.POINT_COST[String(S.base[a])] ?? 0), 0); }
  function periciasTreinadas() {
    const set = new Set();
    const c = classe();
    if (c) c.fixed.forEach((f, i) => { if (Array.isArray(f)) { if (S.per.fixo[i]) set.add(S.per.fixo[i]); } else set.add(f); });
    ['classe', 'int', 'raca', 'origem'].forEach(k => (S.per[k] || []).forEach(x => x && set.add(x)));
    origemPericias().forEach(x => set.add(x));
    slotsAtivos().forEach(s => { if (/^Treinamento em Perícia/.test(s.n) && s.attr) set.add(s.attr); });
    return set;
  }
  function origemPericias() {
    const o = ORIGENS.find(x => x.n === S.origem);
    if (!o) return [];
    if (o.core) return S.origemBen.filter(b => SKILL_NAMES.includes(b));
    if (!o.trained) return [];
    return o.trained.split(/,\s*|\s+e\s+/).map(s => s.replace(/\s*\(.*$/, '').trim()).filter(s => SKILL_NAMES.includes(s));
  }
  function pericia(nome, attrs) {
    const sk = B.SKILLS.find(s => s.n === nome), at = attrs || atributos();
    const tr = periciasTreinadas().has(nome);
    const pen = sk.p ? penalidadeArmadura() : 0;
    const total = Math.floor(S.nivel / 2) + at[sk.a] + (tr ? TREINO(S.nivel) : 0) + pen + bonusPericiaRaca(nome);
    return { ...sk, tr, total, pen, usavel: !sk.t || tr };
  }
  function bonusPericiaRaca(nome) {
    const r = raca(); if (!r) return 0;
    if (r.n === 'Sátiro' && (nome === 'Atuação' || nome === 'Fortitude')) return 2;
    if (r.n === 'Meio-Elfo' && B.SKILLS.find(s => s.n === nome).a === 'CAR') return 1;
    if (r.n === 'Elfo' && (nome === 'Misticismo' || nome === 'Percepção')) return 2;
    return 0;
  }
  function pv() {
    const c = classe(); if (!c) return 0;
    const at = atributos(), r = raca() || {};
    let t = c.pv + at.CON + (S.nivel - 1) * (c.pvl + at.CON);
    if (r.pvBonus) t += r.pvBonus[0] + (S.nivel - 1) * r.pvBonus[1];
    return Math.max(t, 1);
  }
  function pm() {
    const c = classe(); if (!c) return 0;
    const r = raca() || {};
    let t = c.pm * S.nivel;
    if (r.pmPerLevel) t += r.pmPerLevel * S.nivel;
    if (r.pmOdd) t += Math.ceil(S.nivel / 2);
    return t;
  }
  const itemArmadura = () => ARMADURAS.find(a => a.n === S.equip.armadura);
  const itemEscudo = () => ARMADURAS.find(a => a.n === S.equip.escudo);
  function penalidadeArmadura() { return [itemArmadura(), itemEscudo()].reduce((s, a) => s + (a ? Math.min(0, num(a.pen)) : 0), 0); }
  function defesa() {
    const at = atributos(), a = itemArmadura(), e = itemEscudo(), r = raca() || {};
    const pesada = a && a.cat === 'Armaduras Pesadas';
    return 10 + (pesada ? 0 : at.DES) + (a ? num(a.def) : 0) + (e ? num(e.def) : 0) + (r.defBonus || 0);
  }
  function proficiencias() {
    const c = classe(); const p = new Set(['simples', 'leves']);
    if (c) c.prof.forEach(x => p.add(x));
    return p;
  }
  function circuloMax() {
    const c = classe(); if (!c || !c.magic) return 0;
    return c.magic.circ.filter(l => S.nivel >= l).length;
  }
  function magiasConhecidas() {
    const c = classe(); if (!c || !c.magic) return 0;
    const m = c.magic; return m.ini + (m.per === 'nível' ? S.nivel - 1 : Math.floor(S.nivel / 2));
  }
  function cargaMax() { return 10 + 2 * atributos().FOR; }
  function cargaUsada() {
    const esp = x => { const v = parseFloat(String(x || '0').replace(',', '.')); return isNaN(v) ? 0 : v; };
    let t = 0;
    S.equip.armas.forEach(n => { const w = ARMAS.find(a => a.n === n); t += w ? esp(w.esp) : 1; });
    [itemArmadura(), itemEscudo()].forEach(a => { if (a) t += a.cat === 'Armaduras Pesadas' ? 5 : a.cat === 'Escudos' ? (a.n === 'Escudo pesado' ? 2 : 1) : 2; });
    S.equip.itens.forEach(i => { const it = ITENS.find(x => x.n === i.n); t += (it ? esp(it.esp) : 1) * (i.q || 1); });
    S.equip.magicos.forEach(() => { t += 1; });
    return t;
  }

  // ------------------------------------------------------------------ pré-requisitos
  const CLASS_WORDS = ['arcanista', 'bárbaro', 'bardo', 'bucaneiro', 'caçador', 'cavaleiro', 'clérigo', 'druida', 'guerreiro', 'inventor', 'ladino', 'lutador', 'nobre', 'paladino', 'treinador', 'frade', 'miragem', 'místico', 'samurai'];
  function partesPre(pre) {
    return String(pre || '').replace(/\.$/, '').split(/,\s*|;\s*|\s+e\s+(?=(?:[A-ZÁ-Ú\d]|treinad|devot))/).map(s => s.trim()).filter(Boolean);
  }
  function poderesPossuidos(ate) {
    const set = new Set();
    slotsAtivos().forEach(s => { if (s.lvl < ate || (s.lvl === ate && s.k.startsWith('x'))) set.add(norm(s.n)); });
    // habilidades de classe pela tabela
    habilidadesAte(ate - 0).forEach(h => set.add(norm(h)));
    (raca() || { feats: [] }).feats.forEach(f => set.add(norm(f.split(':')[0])));
    return set;
  }
  function habilidadesAte(n) {
    const t = tabelaClasse(), c = classe(), out = [];
    if (t) { for (let i = 1; i <= n; i++) String(t.levels[i] || '').split(/,\s*(?![^()]*\))/).forEach(x => out.push(x.replace(/\s*[+(].*$/, '').trim())); }
    else if (c) { out.push(...c.lv1.split(/,\s*|\s+e\s+/).map(x => x.replace(/\s*\(.*$/, ''))); if (n >= 20) out.push(c.cap); }
    if (c && c.magic) out.push('Magias');
    return out.filter(Boolean);
  }
  function classeConta(nome) {
    const c = classe(); if (!c) return false;
    const n = norm(nome);
    return norm(c.n) === n || (variante() && norm(variante().n) === n);
  }
  function avaliaCond(tok, ctx) {
    const t = tok.trim();
    let m;
    if ((m = t.match(/^(For|Des|Con|Int|Sab|Car)\s*([–-]?\d+)$/i))) {
      const a = ATTR_ABBR[m[1].toLowerCase()], v = num(m[2]);
      return { ok: ctx.attrs[a] >= v, txt: `${a} ${v}` };
    }
    if ((m = t.match(/^(\d+)\s*[º°o]?\s*nível de personagem/i))) return { ok: ctx.lvl >= +m[1], txt: t };
    if ((m = t.match(/^(\d+)\s*[º°o]?\s*nível de (\S+)/i))) {
      const cls = m[2].toLowerCase();
      if (CLASS_WORDS.includes(cls)) return { ok: ctx.lvl >= +m[1] && classeConta(cls), txt: t };
      return { ok: ctx.lvl >= +m[1], txt: t, soft: true };
    }
    if ((m = t.match(/^treinad[oa]s? em (.+)$/i))) {
      const sk = m[1].replace(/\s*\(.*$/, '').trim();
      if (SKILL_NAMES.includes(sk)) return { ok: ctx.tr.has(sk), txt: t };
      return { ok: true, txt: t, soft: true };
    }
    if (SKILL_NAMES.includes(t.replace(/\s*\(.*$/, ''))) return { ok: ctx.tr.has(t.replace(/\s*\(.*$/, '')), txt: 'treinado em ' + t };
    if ((m = t.match(/^devot[oa] de (.+)$/i))) {
      const g = m[1];
      const deus = B.DEUSES.find(d => g.includes(d));
      if (deus) return { ok: S.divindade === deus, txt: t };
      if (/aceite paladinos/.test(g)) return { ok: B.PALADINO_DEUSES.includes(S.divindade), txt: t };
      return { ok: !!S.divindade, txt: t, soft: true };
    }
    if ((m = t.match(/^druida de (.+)$/i))) return { ok: S.classe === 'Druida' && (m[1] === 'Arton' ? /Arton/.test(S.divindade) : S.divindade === m[1]), txt: t };
    if (/^(magias|lançar magias|capacidade de lançar magias)$/i.test(t)) return { ok: !!(classe() || {}).magic, txt: t };
    if (/^[a-zà-ú]/.test(t) || t.length > 45) return { ok: true, txt: t, soft: true };
    if (CLASS_WORDS.includes(t.toLowerCase())) return { ok: classeConta(t), txt: t };
    // nome de poder / habilidade
    const n = norm(t);
    const tem = ctx.pod.has(n) || [...ctx.pod].some(x => x && (x.startsWith(n) || n.startsWith(x)) && Math.min(x.length, n.length) > 5);
    return { ok: tem, txt: t, poder: true };
  }
  function avaliaPre(pre, lvl) {
    const ctx = { lvl, attrs: atributos(lvl - 1), tr: periciasTreinadas(), pod: poderesPossuidos(lvl) };
    const falhas = [], suaves = [];
    partesPre(pre).forEach(parte => {
      const alts = parte.split(/\s+ou\s+/);
      const rs = alts.map(a => avaliaCond(a, ctx));
      if (rs.some(r => r.ok && !r.soft)) return;
      if (rs.every(r => r.soft)) { suaves.push(parte); return; }
      if (rs.some(r => r.ok)) { suaves.push(parte); return; }
      falhas.push(parte);
    });
    return { ok: falhas.length === 0, falhas, suaves };
  }
  function racaAceita(p) {
    if (p.tipo !== 'Raça') return true;
    const r = raca(); if (!r) return false;
    const lst = String(p.races || '');
    if (/várias/i.test(lst)) return true;
    const base = norm(r.n.split(/[ /(]/)[0]);
    return lst.split(/,\s*/).some(x => norm(x).split(' ')[0] === base || norm(r.n).includes(norm(x)));
  }
  function deusAceita(p) {
    if (p.tipo !== 'Concedido') return true;
    return !!S.divindade && String(p.gods || '').split(/,\s*/).includes(S.divindade);
  }
  function classeAceita(p) {
    if (p.tipo !== 'Classe') return true;
    if (p.cls === '*') return true;
    const c = classe(); if (!c) return false;
    return p.cls === c.n;
  }

  // ------------------------------------------------------------------ componente autocomplete
  function combo(el, opts) {
    // opts: itens(q) -> [{n, html, bloq, valor}], aoEscolher(valor), placeholder, valor, livre(texto) -> valor
    el.classList.add('combo');
    el.innerHTML = `<input type="text" autocomplete="off" placeholder="${esc(opts.placeholder || 'Digite para buscar…')}" value="${esc(opts.valor || '')}"><div class="lista" hidden></div>`;
    const inp = el.querySelector('input'), lst = el.querySelector('.lista');
    let foco = -1, atuais = [];
    const abrir = () => {
      const q = norm(inp.value);
      atuais = opts.itens(q).slice(0, 120);
      if (opts.livre && inp.value.trim() && !atuais.some(i => norm(i.n) === q)) atuais.push({ n: inp.value.trim(), html: `<div class="nm">Usar “${esc(inp.value.trim())}”</div><div class="ds">Entrada manual (livro básico / conteúdo não listado)</div>`, valor: opts.livre(inp.value.trim()) });
      lst.innerHTML = atuais.length ? atuais.map((i, ix) => `<div class="op ${i.bloq ? 'bloq' : ''} ${ix === foco ? 'foco' : ''}" data-i="${ix}">${i.html}</div>`).join('') : '<div class="vazio">Nada encontrado.</div>';
      lst.hidden = false;
    };
    const escolher = ix => { const it = atuais[ix]; if (!it || (it.bloq && !S.livre)) return; lst.hidden = true; opts.aoEscolher(it.valor !== undefined ? it.valor : it.n); };
    inp.addEventListener('focus', () => { foco = -1; abrir(); });
    inp.addEventListener('input', () => { foco = -1; abrir(); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { foco = Math.min(foco + 1, atuais.length - 1); abrir(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { foco = Math.max(foco - 1, 0); abrir(); e.preventDefault(); }
      else if (e.key === 'Enter') { escolher(foco < 0 ? 0 : foco); e.preventDefault(); }
      else if (e.key === 'Escape') lst.hidden = true;
    });
    lst.addEventListener('mousedown', e => { const op = e.target.closest('.op'); if (op) { e.preventDefault(); escolher(+op.dataset.i); } });
    inp.addEventListener('blur', () => setTimeout(() => { lst.hidden = true; }, 150));
  }
  const filtro = (q, ...campos) => !q || campos.some(c => norm(c).includes(q));

  // ------------------------------------------------------------------ abas
  const ABAS = [
    ['personagem', 'Personagem'], ['raca', 'Raça'], ['origem', 'Origem'], ['classe', 'Classe'], ['atributos', 'Atributos'],
    ['pericias', 'Perícias'], ['poderes', 'Poderes'], ['magias', 'Magias'], ['equipamento', 'Equipamento'], ['-'], ['ficha', 'Ficha'], ['regras', 'Livros & Regras']
  ];
  function statusAba(id) {
    const c = classe();
    switch (id) {
      case 'personagem': return S.nome ? 'ok' : '';
      case 'raca': return S.raca ? 'ok' : 'pend';
      case 'origem': return S.origem ? 'ok' : 'pend';
      case 'classe': return S.classe ? 'ok' : 'pend';
      case 'atributos': return S.attrModo === 'pontos' ? (pontosGastos() === B.POINTS ? 'ok' : 'pend') : 'ok';
      case 'pericias': return c ? (pendPericias() ? 'pend' : 'ok') : '';
      case 'poderes': return c ? (slotsPendentes() ? 'pend' : 'ok') : '';
      case 'magias': return c && c.magic ? (S.magias.length + S.magiasManuais.length >= magiasConhecidas() ? 'ok' : 'pend') : '';
      default: return '';
    }
  }
  function render() {
    salvar();
    document.getElementById('abas').innerHTML = ABAS.map(([id, n], i) => id === '-' ? '<div class="sep"></div>' :
      `<button class="${aba === id ? 'ativa' : ''}" data-aba="${id}"><span class="num">${i < 9 ? i + 1 : ''}</span>${n}<span class="st">${{ ok: '✔', pend: '•' }[statusAba(id)] || ''}</span></button>`).join('');
    const c = classe();
    document.getElementById('resumoTopo').innerHTML = [
      `<span class="pilula">${esc(S.nome || 'Sem nome')}</span>`,
      `<span class="pilula">${esc(S.raca || '—')} · ${esc(S.variante || S.classe || '—')} <b>${S.nivel}</b></span>`,
      c ? `<span class="pilula">PV <b>${pv()}</b> · PM <b>${pm()}</b> · Def <b>${defesa()}</b></span>` : ''
    ].join('');
    const main = document.getElementById('conteudo');
    main.innerHTML = '';
    ({ personagem: rPersonagem, raca: rRaca, origem: rOrigem, classe: rClasse, atributos: rAtributos, pericias: rPericias, poderes: rPoderes, magias: rMagias, equipamento: rEquip, ficha: rFicha, regras: rRegras })[aba](main);
    main.insertAdjacentHTML('beforeend', navInferior());
  }
  function navInferior() {
    const ids = ABAS.filter(a => a[0] !== '-').map(a => a[0]); const i = ids.indexOf(aba);
    return `<div class="linha no-print" style="justify-content:space-between;margin-top:1rem">
      ${i > 0 ? `<button class="btn sec" data-aba="${ids[i - 1]}">← ${ABAS.find(a => a[0] === ids[i - 1])[1]}</button>` : '<span></span>'}
      ${i < ids.length - 1 ? `<button class="btn" data-aba="${ids[i + 1]}">${ABAS.find(a => a[0] === ids[i + 1])[1]} →</button>` : ''}</div>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-aba]');
    if (b) { aba = b.dataset.aba; render(); window.scrollTo(0, 0); }
  });
  const set = (fn) => { fn(); render(); };

  // ------------------------------------------------------------------ 1. personagem
  function rPersonagem(m) {
    m.innerHTML = `
      <h2>Personagem</h2>
      <div class="painel"><div class="faixa">Conceito</div>
        <div class="grade g3">
          <div><label>Nome</label><input id="fNome" value="${esc(S.nome)}"></div>
          <div><label>Jogador</label><input id="fJog" value="${esc(S.jogador)}"></div>
          <div><label>Nível de personagem</label><select id="fNivel">${Array.from({ length: 20 }, (_, i) => `<option ${S.nivel === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>
            <div class="muted">Patamar: ${PATAMAR(S.nivel)} · bônus de treino +${TREINO(S.nivel)}</div></div>
        </div>
        <div style="margin-top:.8rem"><label>Conceito / história</label><textarea id="fConc">${esc(S.conceito)}</textarea></div>
      </div>
      <div class="painel"><div class="faixa">Devoção</div>
        <div class="grade g2">
          <div><label>Divindade</label><div id="cDeus"></div>
            <div class="muted">${esc(regraDevocao())}</div></div>
          <div>${S.divindade ? `<div class="escolhido"><span class="nm">${esc(S.divindade)}</span> <button class="x" id="limpaDeus" title="remover">✕</button><div class="pequeno muted">Poderes concedidos disponíveis: ${concedidosDe(S.divindade).map(p => esc(p.n)).join(', ')}</div></div>` : '<div class="muted">Sem divindade (não devoto).</div>'}</div>
        </div>
      </div>
      <div class="painel"><div class="faixa">Livros em uso</div>
        <div class="linha">${Object.entries(FONTES).map(([k, n]) => `<label style="text-transform:none;letter-spacing:0;font-size:1rem;color:var(--osso)"><input type="checkbox" data-fonte="${k}" ${S.fontes[k] !== false ? 'checked' : ''}> ${n}</label>`).join('')}</div>
        <div style="margin-top:.6rem"><label style="text-transform:none;letter-spacing:0;font-size:1rem;color:var(--osso)"><input type="checkbox" id="fLivre" ${S.livre ? 'checked' : ''}> Modo livre — permitir escolhas que não cumprem pré-requisitos (marcadas em vermelho)</label></div>
      </div>
      <div class="painel no-print"><div class="faixa">Arquivo</div>
        <div class="linha">
          <button class="btn sec" id="bExport">Exportar ficha (.json)</button>
          <label class="btn sec" style="margin:0;text-transform:none;letter-spacing:0;color:var(--osso)">Importar ficha<input type="file" id="bImport" accept=".json" hidden></label>
          <button class="btn sec" id="bNovo">Nova ficha</button>
        </div><div class="muted" style="margin-top:.4rem">A ficha é salva automaticamente neste navegador.</div>
      </div>`;
    const bind = (id, k, f) => m.querySelector(id).addEventListener('change', e => set(() => { S[k] = f ? f(e.target.value) : e.target.value; }));
    bind('#fNome', 'nome'); bind('#fJog', 'jogador'); bind('#fConc', 'conceito'); bind('#fNivel', 'nivel', v => +v);
    m.querySelector('#fLivre').addEventListener('change', e => set(() => { S.livre = e.target.checked; }));
    m.querySelectorAll('[data-fonte]').forEach(c => c.addEventListener('change', e => set(() => { S.fontes[e.target.dataset.fonte] = e.target.checked; })));
    const lim = m.querySelector('#limpaDeus'); if (lim) lim.onclick = () => set(() => { S.divindade = ''; });
    combo(m.querySelector('#cDeus'), {
      placeholder: 'Buscar divindade…',
      itens: q => opcoesDeus().filter(d => filtro(q, d.n)).map(d => ({ n: d.n, bloq: !!d.motivo, html: `<div class="nm">${esc(d.n)}</div>${d.motivo ? `<div class="req">${esc(d.motivo)}</div>` : ''}` })),
      aoEscolher: v => set(() => { S.divindade = v; })
    });
    m.querySelector('#bExport').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }));
      a.download = (S.nome || 'personagem').replace(/\W+/g, '_') + '.t20.json'; a.click();
    };
    m.querySelector('#bImport').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => { try { S = Object.assign(NOVO(), JSON.parse(t)); render(); } catch (err) { alert('Arquivo inválido.'); } });
    };
    m.querySelector('#bNovo').onclick = () => { if (confirm('Apagar a ficha atual e começar outra?')) { S = NOVO(); render(); } };
  }
  function opcoesDeus() {
    const c = classe(), r = raca();
    const lista = B.DEUSES.map(n => ({ n }));
    if (S.classe === 'Druida') lista.push({ n: 'Arton (sem divindade)' });
    if (S.classe === 'Paladino') lista.push({ n: 'Paladino do Bem (sem divindade)' });
    return lista.map(d => {
      let motivo = '';
      if (c && c.devoto === 'druida' && !B.DRUIDA_DEUSES.includes(d.n)) motivo = 'Druidas: Allihanna, Megalokk, Oceano (T20), Aharadak, Tenebra ou Arton (DdA/DB 204).';
      if (c && c.devoto === 'paladino' && !B.PALADINO_DEUSES.includes(d.n)) motivo = 'Paladinos servem apenas deuses que aceitam paladinos.';
      if (r && r.devocao && r.devocao !== 'Qualquer' && !/sem divindade/.test(d.n) && !r.devocao.split(/,\s*/).includes(d.n)) motivo = motivo || `${r.n}: devoção apenas a ${r.devocao}.`;
      return { ...d, motivo };
    });
  }
  function regraDevocao() {
    const c = classe();
    if (!c) return 'Escolha a classe para ver as regras de devoção.';
    if (c.devoto === true) return `${c.n}s são obrigatoriamente devotos (Devoto Fiel) e recebem dois poderes concedidos.`;
    if (c.devoto === 'druida') return 'Druidas devem ser devotos de um deus da natureza (ou druida de Arton).';
    if (c.devoto === 'paladino') return 'Paladinos devem servir um deus que aceite paladinos (ou o Bem).';
    return 'Opcional. Um devoto recebe um poder concedido e deve seguir Obrigações & Restrições.';
  }
  const concedidosDe = g => POWERS.filter(p => p.tipo === 'Concedido' && on(p.src) && String(p.gods || '').split(/,\s*/).includes(g));

  // ------------------------------------------------------------------ 2. raça
  function rRaca(m) {
    const r = raca();
    m.innerHTML = `<h2>Raça</h2>
      <div class="painel"><div class="faixa">Escolha sua raça</div><div id="cRaca" style="margin-bottom:.8rem"></div>
        <div class="cartoes">${RACAS.filter(x => on(x.src)).map(x => `<button class="cartao ${S.raca === x.n ? 'sel' : ''}" data-raca="${esc(x.n)}"><div class="t">${esc(x.n)}</div><div class="s">${esc(txtAttr(x))}</div><div class="s">${fonteTag(x.src, x.p)}</div></button>`).join('')}</div>
      </div><div id="detRaca"></div>`;
    combo(m.querySelector('#cRaca'), {
      placeholder: 'Buscar raça…', valor: '',
      itens: q => RACAS.filter(x => on(x.src) && filtro(q, x.n, x.feats.join(' '))).map(x => ({ n: x.n, html: `<div class="nm">${esc(x.n)} ${fonteTag(x.src, x.p)}</div><div class="ds">${esc(txtAttr(x))}</div>` })),
      aoEscolher: v => set(() => escolheRaca(v))
    });
    m.querySelectorAll('[data-raca]').forEach(b => b.onclick = () => set(() => escolheRaca(b.dataset.raca)));
    if (!r) return;
    const d = m.querySelector('#detRaca');
    let html = `<div class="painel"><div class="faixa">${esc(r.n)} ${fonteTag(r.src, r.p)}</div>
      <p><b>Atributos:</b> ${esc(txtAttr(r))} · <b>Tamanho:</b> ${esc(r.size)} · <b>Deslocamento:</b> ${r.speed}m${r.devocao ? ` · <b>Devoção:</b> ${esc(r.devocao)}` : ''}</p>
      <ul>${r.feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul>`;
    if (r.free) {
      html += `<h4>Atributos à escolha (+${r.free.v} em ${r.free.n} diferentes${r.free.except ? ', exceto ' + r.free.except.join(', ') : ''})</h4><div class="linha">`;
      for (let i = 0; i < r.free.n; i++) html += `<select data-livre="${i}" style="width:auto"><option value="">—</option>${ATTR_IDS.filter(a => !(r.free.except || []).includes(a) && !(r.attr && r.attr[a])).map(a => `<option ${S.racaLivre[i] === a ? 'selected' : ''} ${S.racaLivre.includes(a) && S.racaLivre[i] !== a ? 'disabled' : ''}>${a}</option>`).join('')}</select>`;
      html += '</div>';
    }
    if (r.bonusSkills) html += `<p class="muted">Perícias raciais: escolha ${r.bonusSkills} na aba Perícias.</p>`;
    if (r.suraggel && on('DdA')) html += `<h4>Herança planar (Deuses de Arton, p. 36) — opcional</h4><div id="cHer"></div>${S.heranca ? `<div class="escolhido" style="margin-top:.4rem"><span class="nm">${esc(S.heranca)}</span> <button class="x" id="xHer">✕</button><div class="pequeno">${esc((L.suraggelHerancas.find(h => h.n === S.heranca) || {}).d)}</div></div>` : ''}`;
    if (r.duende) html += duendeHtml();
    html += '</div>';
    html += `<div class="painel"><div class="faixa">Poderes de raça disponíveis</div><div class="pequeno muted">Poderes gerais com pré-requisito de raça (Heróis de Arton, p. 84). Escolha-os na aba Poderes.</div><ul class="pequeno">${POWERS.filter(p => p.tipo === 'Raça' && on(p.src) && racaAceita(p)).map(p => `<li><b>${esc(p.n)}</b> — ${esc(p.d)}</li>`).join('') || '<li>Nenhum para esta raça.</li>'}</ul></div>`;
    d.innerHTML = html;
    d.querySelectorAll('[data-livre]').forEach(s => s.onchange = () => set(() => { S.racaLivre[+s.dataset.livre] = s.value; }));
    const ch = d.querySelector('#cHer');
    if (ch) combo(ch, { placeholder: 'Buscar herança…', itens: q => L.suraggelHerancas.filter(h => filtro(q, h.n, h.d)).map(h => ({ n: h.n, html: `<div class="nm">${esc(h.n)}</div><div class="ds">${esc(h.d)}</div>` })), aoEscolher: v => set(() => { S.heranca = v; }) });
    const xh = d.querySelector('#xHer'); if (xh) xh.onclick = () => set(() => { S.heranca = ''; });
    if (r.duende) bindDuende(d);
  }
  function escolheRaca(n) { if (S.raca !== n) { S.raca = n; S.racaLivre = []; S.heranca = ''; S.per.raca = []; } }
  function txtAttr(r) {
    const p = Object.entries(r.attr || {}).map(([a, v]) => `${a} ${sinal(v)}`);
    if (r.free) p.push(`+${r.free.v} em ${r.free.n} atributo${r.free.n > 1 ? 's' : ''}${r.free.except ? ' (exceto ' + r.free.except.join(', ') + ')' : ''}`);
    if (r.duende) p.push('escolhas (natureza, tamanho, dons)');
    return p.join(', ') || '—';
  }
  function duendeHtml() {
    const d = S.duende, D = B.DUENDE;
    const sel = (k, arr) => `<select data-du="${k}" style="width:auto"><option value="">—</option>${arr.map(x => `<option ${d[k] === x.n ? 'selected' : ''}>${esc(x.n)}</option>`).join('')}</select>`;
    return `<h4>Passo 1 · Natureza</h4><div class="linha">${sel('nat', D.natureza)} ${d.nat === 'Animal' ? `<select data-du="natAttr" style="width:auto"><option value="">+1 em…</option>${ATTR_IDS.map(a => `<option ${d.natAttr === a ? 'selected' : ''}>${a}</option>`).join('')}</select>` : ''}</div>
      <div class="muted">${esc((D.natureza.find(x => x.n === d.nat) || {}).d || '')}</div>
      <h4>Passo 2 · Tamanho</h4>${sel('tam', D.tamanho)}<div class="muted">${esc((D.tamanho.find(x => x.n === d.tam) || {}).d || '')}</div>
      <h4>Passo 3 · Dons (+1 em dois atributos diferentes)</h4><div class="linha">${[0, 1].map(i => `<select data-dom="${i}" style="width:auto"><option value="">—</option>${ATTR_IDS.map(a => `<option ${d.dons[i] === a ? 'selected' : ''} ${d.dons[1 - i] === a ? 'disabled' : ''}>${a}</option>`).join('')}</select>`).join('')}</div>
      <h4>Passo 4 · Presentes de Magia e de Caos (escolha 3)</h4><div class="cartoes">${D.presentes.map(p => { const ss = d.presentes.includes(p); const bloq = !ss && d.presentes.length >= 3; return `<button class="cartao ${ss ? 'sel' : ''} ${bloq ? 'bloq' : ''}" data-pres="${esc(p)}"><div class="s" style="color:var(--osso)">${esc(p)}</div></button>`; }).join('')}</div>
      <h4>Passo 5 · Limitações</h4><div class="muted">Aversão a Ferro, Aversão a Sinos e Tabu (–5 em Diplomacia, Iniciativa, Luta ou Percepção). Heróis de Arton, p. 11.</div>`;
  }
  function bindDuende(d) {
    d.querySelectorAll('[data-du]').forEach(s => s.onchange = () => set(() => { S.duende[s.dataset.du] = s.value; }));
    d.querySelectorAll('[data-dom]').forEach(s => s.onchange = () => set(() => { S.duende.dons[+s.dataset.dom] = s.value; }));
    d.querySelectorAll('[data-pres]').forEach(b => b.onclick = () => set(() => {
      const p = b.dataset.pres, a = S.duende.presentes, i = a.indexOf(p);
      if (i >= 0) a.splice(i, 1); else if (a.length < 3 && !(p.startsWith('Afinidade') && a.some(x => x.startsWith('Afinidade')))) a.push(p);
    }));
  }

  // ------------------------------------------------------------------ 3. origem
  function rOrigem(m) {
    const o = ORIGENS.find(x => x.n === S.origem);
    m.innerHTML = `<h2>Origem</h2>
      <div class="painel"><div class="faixa">Escolha sua origem</div><div id="cOri"></div>
        <p class="muted">Origens especiais (Heróis de Arton e Atlas de Arton) dão um benefício único fixo; origens do livro básico permitem escolher dois benefícios. Origens regionais pedem ligação com a região indicada.</p></div>
      <div id="detOri"></div>`;
    combo(m.querySelector('#cOri'), {
      placeholder: 'Buscar origem (nome, região, benefício)…',
      itens: q => ORIGENS.filter(x => on(x.src) && filtro(q, x.n, x.reg, x.ben)).map(x => ({ n: x.n, html: `<div class="nm">${esc(x.n)} ${fonteTag(x.src, x.p)} ${x.reg ? `<span class="tag">${esc(x.reg)}</span>` : ''}</div><div class="ds">${esc(x.ben)}</div>` })),
      aoEscolher: v => set(() => { S.origem = v; S.origemBen = ['', '']; S.per.origem = []; })
    });
    if (!o) return;
    const d = m.querySelector('#detOri');
    d.innerHTML = `<div class="painel"><div class="faixa">${esc(o.n)} ${fonteTag(o.src, o.p)}</div>
      ${o.reg ? `<p><b>Região:</b> ${esc(o.reg)}</p>` : ''}
      <p><b>Benefício:</b> ${esc(o.ben)}</p>${o.items ? `<p><b>Itens:</b> ${esc(o.items)}</p>` : ''}
      ${origemPericias().length ? `<p><span class="tag ok">Treinado automaticamente</span> ${origemPericias().map(esc).join(', ')}</p>` : ''}
      ${o.core ? `<h4>Benefícios escolhidos</h4><div class="grade g2"><div id="ob0"></div><div id="ob1"></div></div><div class="muted">Escolha perícias ou poderes gerais conforme a lista da origem no livro básico.</div>` : ''}
      </div>`;
    if (o.core) [0, 1].forEach(i => {
      const box = d.querySelector('#ob' + i);
      const atual = S.origemBen[i];
      combo(box, {
        placeholder: `Benefício ${i + 1}: perícia ou poder…`, valor: atual,
        itens: q => [...SKILL_NAMES.map(n => ({ n, t: 'Perícia' })), ...POWERS.filter(p => ['Combate', 'Destino', 'Magia'].includes(p.tipo) && on(p.src)).map(p => ({ n: p.n, t: p.tipo }))]
          .filter(x => filtro(q, x.n)).map(x => ({ n: x.n, html: `<div class="nm">${esc(x.n)}</div><div class="ds">${esc(x.t)}</div>` })),
        livre: t => t, aoEscolher: v => set(() => { S.origemBen[i] = v; })
      });
    });
  }

  // ------------------------------------------------------------------ 4. classe
  function rClasse(m) {
    const c = classe();
    m.innerHTML = `<h2>Classe</h2>
      <div class="painel"><div class="faixa">Escolha sua classe</div>
        <div class="cartoes">${CLASSES.filter(x => on(x.src)).map(x => `<button class="cartao ${S.classe === x.n ? 'sel' : ''}" data-cls="${esc(x.n)}"><div class="t">${esc(x.n)}</div><div class="s">PV ${x.pv}+Con (+${x.pvl}/nível) · PM ${x.pm}/nível</div><div class="s">${fonteTag(x.src, x.p)}</div></button>`).join('')}</div></div>
      <div id="detCls"></div>`;
    m.querySelectorAll('[data-cls]').forEach(b => b.onclick = () => set(() => { if (S.classe !== b.dataset.cls) { S.classe = b.dataset.cls; S.variante = ''; S.per.fixo = {}; S.per.classe = []; S.magias = []; } }));
    if (!c) return;
    const vs = VARIANTES.filter(v => v.base === c.n && on(v.src));
    const t = tabelaClasse();
    const d = m.querySelector('#detCls');
    d.innerHTML = `<div class="painel"><div class="faixa">${esc(c.n)} ${fonteTag(c.src, c.p)}</div>
      <div class="grade g2"><div>
        <p><b>Pontos de Vida:</b> ${c.pv} + Con no 1º nível; +${c.pvl} + Con por nível.<br><b>Pontos de Mana:</b> ${c.pm} por nível.</p>
        <p><b>Perícias:</b> ${c.fixed.map(f => Array.isArray(f) ? f.join(' ou ') : f).join(', ')} + ${c.choose} entre ${esc(c.list.join(', '))}.</p>
        <p><b>Proficiências:</b> ${c.prof.length ? esc(c.prof.join(', ')) : 'nenhuma'} (todos: armas simples e armaduras leves).</p>
        ${c.magic ? `<p><b>Magias:</b> ${c.magic.tipo}; círculos nos níveis ${c.magic.circ.join(', ')}. Começa com ${c.magic.ini} magias, +1 ${c.magic.per === 'nível' ? 'por nível' : 'a cada nível par'}.</p>` : ''}
      </div><div>
        ${vs.length ? `<label>Classe variante (Heróis de Arton)</label><select id="fVar"><option value="">— ${esc(c.n)} padrão —</option>${vs.map(v => `<option ${S.variante === v.n ? 'selected' : ''}>${esc(v.n)}</option>`).join('')}</select>
        <div class="muted">A variante substitui habilidades da classe básica; PV, PM, perícias e proficiências seguem a classe básica salvo indicação.</div>` : ''}
        ${!t ? `<div class="avisos" style="margin-top:.6rem"><li>As habilidades de classe detalhadas do(a) ${esc(c.n)} básico(a) estão no livro básico (não incluso nos PDFs). Abaixo: estrutura de progressão.</li></div>` : ''}
      </div></div></div>
      <div class="painel"><div class="faixa">Progressão por nível ${variante() ? '— ' + esc(variante().n) : ''}</div>${tabelaProgressao()}</div>
      ${t && Object.keys(t.abil || {}).length ? `<div class="painel"><div class="faixa">Habilidades de classe</div>${Object.entries(t.abil).map(([k, v]) => `<p><b>${esc(k)}.</b> ${esc(v)}</p>`).join('')}<div class="muted">Resumo — texto integral em ${esc(FONTES[t.src] || t.src)}.</div></div>` : ''}
      ${c.n === 'Treinador' ? `<div class="painel"><div class="faixa">Melhor amigo e mascotes</div><h4>Mascotes</h4><ul class="pequeno">${L.treinadorMascotes.map(x => `<li><b>${esc(x.n)}.</b> ${esc(x.d)}</li>`).join('')}</ul><h4>Tipos e truques do melhor amigo</h4><ul class="pequeno">${L.treinadorAmigo.map(x => `<li><b>${esc(x.n)}.</b> ${esc(x.d)}${x.pre ? ` <span class="req">(${esc(x.pre)})</span>` : ''}</li>`).join('')}</ul></div>` : ''}`;
    const fv = d.querySelector('#fVar'); if (fv) fv.onchange = () => set(() => { S.variante = fv.value; });
  }
  function linhasProgressao() {
    const c = classe(), t = tabelaClasse(), rows = [];
    for (let n = 1; n <= 20; n++) {
      let txt;
      if (t) txt = t.levels[n] || '';
      else {
        const p = [];
        if (n === 1) p.push(c.lv1); else p.push('Poder de ' + c.n.toLowerCase());
        if (c.magic && n > 1 && c.magic.circ.includes(n)) p.push(`magias (${c.magic.circ.indexOf(n) + 1}º círculo)`);
        if (n === 20) p.push(c.cap);
        txt = p.join(', ');
      }
      rows.push({ n, txt });
    }
    return rows;
  }
  function tabelaProgressao() {
    return `<table><tr><th class="num-c">Nível</th><th>Habilidades de classe</th><th class="num-c">PV</th><th class="num-c">PM</th></tr>${linhasProgressao().map(r => {
      const c = classe(), con = atributos().CON;
      const pvN = c.pv + con + (r.n - 1) * (c.pvl + con);
      return `<tr class="${r.n === S.nivel ? 'atual' : r.n > S.nivel ? 'futuro' : ''}"><td class="num-c">${r.n}º</td><td>${esc(r.txt)}</td><td class="num-c">${pvN}</td><td class="num-c">${c.pm * r.n}</td></tr>`;
    }).join('')}</table><div class="muted">PV/PM sem bônus raciais. Linhas apagadas: níveis ainda não alcançados.</div>`;
  }

  // ------------------------------------------------------------------ 5. atributos
  function rAtributos(m) {
    const r = bonusRaca(), au = aumentos(), t = atributos(), gasto = pontosGastos();
    m.innerHTML = `<h2>Atributos</h2>
      <div class="painel"><div class="faixa">Método</div>
        <div class="linha"><label style="text-transform:none;letter-spacing:0;font-size:1rem;color:var(--osso)"><input type="radio" name="modo" value="pontos" ${S.attrModo === 'pontos' ? 'checked' : ''}> Compra de pontos (10 pontos)</label>
        <label style="text-transform:none;letter-spacing:0;font-size:1rem;color:var(--osso)"><input type="radio" name="modo" value="manual" ${S.attrModo === 'manual' ? 'checked' : ''}> Rolagem / valores manuais</label></div>
        ${S.attrModo === 'pontos' ? `<p>Pontos gastos: <b style="color:${gasto === B.POINTS ? 'var(--ok)' : gasto > B.POINTS ? 'var(--sangue)' : 'var(--aviso)'}">${gasto} / ${B.POINTS}</b> · custo: –1 (+1 ponto), 0 (0), 1 (1), 2 (2), 3 (4), 4 (7).</p>` : '<p class="muted">Digite os valores base (antes de raça).</p>'}
      </div>
      <div class="painel"><div class="grade g6">${B.ATTRS.map(a => `<div class="attr">
        <div class="sig">${a.id}</div><div class="pequeno muted">${a.n}</div>
        <div class="val">${sinal(t[a.id])}</div>
        <div class="det">base ${sinal(S.base[a.id])}${r[a.id] ? ` · raça ${sinal(r[a.id])}` : ''}${au[a.id] ? ` · aum. ${sinal(au[a.id])}` : ''}</div>
        ${S.attrModo === 'pontos' ? `<div class="ctl"><button data-a="${a.id}" data-d="-1" ${S.base[a.id] <= -1 ? 'disabled' : ''}>−</button><button data-a="${a.id}" data-d="1" ${S.base[a.id] >= 4 || gasto + custoInc(S.base[a.id]) > B.POINTS ? 'disabled' : ''}>+</button></div>`
        : `<input type="number" data-man="${a.id}" value="${S.base[a.id]}" min="-5" max="10" style="margin:.3rem auto 0;display:block">`}
      </div>`).join('')}</div></div>
      <div class="painel"><div class="faixa">Ao longo dos níveis</div><p class="pequeno">Aumentos de atributo são escolhidos como poder de classe na aba Poderes (uma vez por patamar para o mesmo atributo).</p>
        <table><tr><th>Nível</th>${ATTR_IDS.map(a => `<th class="num-c">${a}</th>`).join('')}</tr>${[1, 5, 11, 17, S.nivel].filter((v, i, a) => v <= S.nivel && a.indexOf(v) === i).sort((a, b) => a - b).map(n => { const at = atributos(n); return `<tr><td>${n}º</td>${ATTR_IDS.map(a => `<td class="num-c">${sinal(at[a])}</td>`).join('')}</tr>`; }).join('')}</table></div>`;
    m.querySelectorAll('[name=modo]').forEach(r2 => r2.onchange = () => set(() => { S.attrModo = r2.value; if (r2.value === 'pontos') ATTR_IDS.forEach(a => { S.base[a] = Math.max(-1, Math.min(4, S.base[a])); }); }));
    m.querySelectorAll('[data-a]').forEach(b => b.onclick = () => set(() => { S.base[b.dataset.a] = Math.max(-1, Math.min(4, S.base[b.dataset.a] + +b.dataset.d)); }));
    m.querySelectorAll('[data-man]').forEach(i => i.onchange = () => set(() => { S.base[i.dataset.man] = parseInt(i.value, 10) || 0; }));
  }
  const custoInc = v => (B.POINT_COST[String(v + 1)] ?? 99) - (B.POINT_COST[String(v)] ?? 0);

  // ------------------------------------------------------------------ 6. perícias
  function vagasPericias() {
    const c = classe(), r = raca() || {}, at = atributos();
    return { classe: c ? c.choose : 0, int: Math.max(0, at.INT), raca: r.bonusSkills || 0 };
  }
  function pendPericias() {
    const c = classe(), v = vagasPericias(); if (!c) return false;
    const fx = c.fixed.some((f, i) => Array.isArray(f) && !S.per.fixo[i]);
    return fx || S.per.classe.filter(Boolean).length < v.classe || S.per.int.filter(Boolean).length < v.int || S.per.raca.filter(Boolean).length < v.raca;
  }
  function rPericias(m) {
    const c = classe();
    if (!c) { m.innerHTML = '<h2>Perícias</h2><div class="painel">Escolha uma classe primeiro.</div>'; return; }
    const v = vagasPericias(), tr = periciasTreinadas();
    const grupo = (k, n, lista, rot) => {
      const sel = S.per[k] || [];
      return `<div class="painel"><div class="faixa">${rot} (${sel.filter(Boolean).length}/${n})</div><div class="cartoes">${lista.map(s => {
        const ss = sel.includes(s); const ja = !ss && tr.has(s); const cheio = !ss && sel.filter(Boolean).length >= n;
        return `<button class="cartao ${ss ? 'sel' : ''} ${(ja || cheio) ? 'bloq' : ''}" data-pk="${k}" data-s="${esc(s)}" data-n="${n}"><div class="s" style="color:var(--osso)">${esc(s)}</div><div class="s">${ja ? 'já treinada' : B.SKILLS.find(x => x.n === s).a}</div></button>`;
      }).join('')}</div></div>`;
    };
    m.innerHTML = `<h2>Perícias</h2>
      <div class="painel"><div class="faixa">Perícias fixas da classe</div><div class="linha">${c.fixed.map((f, i) => Array.isArray(f)
        ? `<select data-fixo="${i}" style="width:auto"><option value="">${f.join(' ou ')}…</option>${f.map(s => `<option ${S.per.fixo[i] === s ? 'selected' : ''}>${s}</option>`).join('')}</select>`
        : `<span class="tag ok">${esc(f)}</span>`).join(' ')}</div>
        ${origemPericias().length ? `<p class="pequeno">Pela origem: ${origemPericias().map(x => `<span class="tag ok">${esc(x)}</span>`).join('')}</p>` : ''}</div>
      ${grupo('classe', v.classe, c.list, 'Perícias de classe')}
      ${v.int ? grupo('int', v.int, SKILL_NAMES, `Perícias por Inteligência (+${v.int})`) : '<div class="muted" style="margin-bottom:1rem">Inteligência 0 ou menor: sem perícias adicionais.</div>'}
      ${v.raca ? grupo('raca', v.raca, SKILL_NAMES, 'Perícias raciais') : ''}
      <div class="painel"><div class="faixa">Tabela de perícias (nível ${S.nivel})</div>
        <table><tr><th>Perícia</th><th class="num-c">Atr.</th><th class="num-c">Treino</th><th class="num-c">Total</th><th>Obs.</th></tr>${B.SKILLS.map(s => { const p = pericia(s.n); return `<tr><td>${esc(s.n)}</td><td class="num-c">${s.a}</td><td class="num-c">${p.tr ? '✔' : ''}</td><td class="num-c"><b>${p.usavel ? sinal(p.total) : '—'}</b></td><td class="pequeno muted">${s.t ? 'só treinada' : ''}${p.pen ? ` pen. armadura ${p.pen}` : ''}</td></tr>`; }).join('')}</table>
        <div class="muted">Total = metade do nível + atributo + treino (+2/+4/+6 nos níveis 1/7/15) + outros.</div></div>`;
    m.querySelectorAll('[data-fixo]').forEach(s => s.onchange = () => set(() => { S.per.fixo[s.dataset.fixo] = s.value; }));
    m.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => set(() => {
      const k = b.dataset.pk, s = b.dataset.s, arr = S.per[k] = S.per[k] || [];
      const i = arr.indexOf(s);
      if (i >= 0) arr.splice(i, 1); else if (arr.filter(Boolean).length < +b.dataset.n && !periciasTreinadas().has(s)) arr.push(s);
    }));
  }

  // ------------------------------------------------------------------ 7. poderes
  function slotsDefinidos() {
    const c = classe(), r = raca() || {}, out = [];
    if (!c) return out;
    if (S.divindade && !/sem divindade/.test(S.divindade)) {
      const q = c.devoto === true || c.devoto === 'druida' || c.n === 'Frade' ? 2 : 1;
      for (let i = 0; i < q; i++) out.push({ k: 'xdeus' + i, lvl: 1, rot: 'Poder concedido', tipos: ['Concedido'] });
    }
    if (r.n === 'Meio-Elfo') out.push({ k: 'xmeioelfo', lvl: 1, rot: 'Ambição Herdada', tipos: ['Combate', 'Destino', 'Magia', 'Tormenta', 'Raça', 'Grupo', 'Concedido'] });
    if (r.n === 'Humano') out.push({ k: 'xhumano', lvl: 1, rot: 'Versátil (opcional: troca 1 perícia)', tipos: ['Combate', 'Destino', 'Magia', 'Tormenta', 'Raça', 'Grupo'], opcional: true });
    if (r.n === 'Lefou') out.push({ k: 'xlefou', lvl: 1, rot: 'Deformidade (opcional)', tipos: ['Tormenta'], opcional: true });
    const o = ORIGENS.find(x => x.n === S.origem);
    if (o && o.core) S.origemBen.forEach((b, i) => { if (b && !SKILL_NAMES.includes(b)) out.push({ k: 'xori' + i, lvl: 1, rot: 'Origem', fixo: b }); });
    for (let n = 2; n <= 20; n++) out.push({ k: 'c' + n, lvl: n, rot: 'Poder de ' + (S.variante ? (variante().base) : c.n).toLowerCase(), tipos: ['Classe', 'Combate', 'Destino', 'Magia', 'Tormenta', 'Raça', 'Grupo', 'Concedido', 'Distinção'] });
    return out;
  }
  function slotsPendentes() { return slotsDefinidos().filter(s => s.lvl <= S.nivel && !s.fixo && !s.opcional && !(S.slots[s.k] || {}).n).length; }
  function opcoesPoder(slot) {
    return POWERS.filter(p => on(p.src) && slot.tipos.includes(p.tipo) && classeAceita(p) && racaAceita(p) && deusAceita(p) && (p.tipo !== 'Distinção' || p.dist === S.distincao))
      .filter(p => p.tipo !== 'Classe' || slot.tipos.includes('Classe'));
  }
  function jaTem(nome, exceto) { return Object.entries(S.slots).some(([k, v]) => k !== exceto && v && v.n === nome && nivelSlot(k) <= S.nivel); }
  function rPoderes(m) {
    const c = classe();
    if (!c) { m.innerHTML = '<h2>Poderes</h2><div class="painel">Escolha uma classe primeiro.</div>'; return; }
    const slots = slotsDefinidos();
    const distOk = L.distinctions.filter(d => on(d.src));
    const dist = distOk.find(d => d.n === S.distincao);
    m.innerHTML = `<h2>Poderes</h2>
      <div class="painel"><div class="faixa">Como funciona</div><p class="pequeno">A cada nível a partir do 2º você recebe um poder de classe, que pode ser trocado por um poder geral (combate, destino, magia, Tormenta, raça, grupo ou concedido, se devoto). Opções que não cumprem os pré-requisitos <b>no nível em que são escolhidas</b> aparecem bloqueadas (✗). Poderes de classe do livro básico podem ser digitados manualmente.</p></div>
      <div class="painel"><div class="faixa">Distinção (opcional)</div>
        <div class="grade g2"><div><div id="cDist"></div><div class="muted">Distinções exigem cumprir a admissão narrativa com o mestre. Seus poderes podem ser escolhidos no lugar de poderes de classe.</div></div>
        <div>${dist ? `<div class="escolhido"><span class="nm">${esc(dist.n)}</span> ${fonteTag(dist.src, dist.p)} <button class="x" id="xDist">✕</button>
          ${dist.req ? `<div class="pequeno"><b>Pré-requisitos:</b> ${esc(dist.req)} ${badgePre(dist.req, S.nivel)}</div>` : ''}
          ${dist.marca ? `<div class="pequeno"><b>Marca:</b> ${esc(dist.marca)}</div>` : ''}</div>` : ''}</div></div></div>
      <div class="painel"><div class="faixa">Escolhas por nível</div><div id="slots"></div></div>`;
    combo(m.querySelector('#cDist'), {
      placeholder: 'Buscar distinção…',
      itens: q => distOk.filter(d => filtro(q, d.n, d.req)).map(d => { const a = avaliaPre(d.req, S.nivel); return { n: d.n, bloq: !a.ok, html: `<div class="nm">${esc(d.n)} ${fonteTag(d.src, d.p)}</div>${d.req ? `<div class="req">${esc(d.req)}</div>` : ''}<div class="ds">${esc((d.marca || '').slice(0, 140))}</div>` }; }),
      aoEscolher: v => set(() => { S.distincao = v; })
    });
    const xd = m.querySelector('#xDist'); if (xd) xd.onclick = () => set(() => { S.distincao = ''; });
    const box = m.querySelector('#slots');
    slots.forEach(sl => {
      const div = document.createElement('div');
      div.className = 'slot';
      const v = S.slots[sl.k];
      const inativo = sl.lvl > S.nivel;
      if (inativo && !(v && v.n)) return;
      const p = v && v.n ? POWERS.find(x => x.n === v.n && (!v.tipo || x.tipo === v.tipo)) || { n: v.n, d: 'Entrada manual.', src: 'T20', pre: '' } : null;
      const aval = p ? avaliaPre(p.pre, sl.lvl) : null;
      const dup = p && !p.repeat && jaTem(p.n, sl.k);
      let extra = '';
      if (p && p.n === 'Aumento de Atributo') {
        const usados = Object.entries(S.slots).filter(([k, x]) => k !== sl.k && x && x.n === 'Aumento de Atributo' && PATAMAR(nivelSlot(k)) === PATAMAR(sl.lvl)).map(([, x]) => x.attr);
        extra = `<select data-aum="${sl.k}" style="width:auto;margin-top:.3rem"><option value="">atributo…</option>${ATTR_IDS.map(a => `<option ${v.attr === a ? 'selected' : ''} ${usados.includes(a) ? 'disabled' : ''}>${a}</option>`).join('')}</select>`;
      }
      if (p && /^Treinamento em Perícia/.test(p.n)) extra = `<select data-aum="${sl.k}" style="width:auto;margin-top:.3rem"><option value="">perícia…</option>${SKILL_NAMES.map(a => `<option ${v.attr === a ? 'selected' : ''}>${a}</option>`).join('')}</select>`;
      div.innerHTML = `<div class="nv">${sl.lvl}º</div><div>
          <div class="pequeno muted">${esc(sl.rot)}${inativo ? ' — <b>inativo (acima do nível atual)</b>' : ''}</div>
          ${sl.fixo ? `<div class="escolhido"><span class="nm">${esc(sl.fixo)}</span> <span class="tag">origem</span></div>` :
          p ? `<div class="escolhido ${aval && !aval.ok || dup ? 'invalido' : ''}"><span class="nm">${esc(p.n)}</span> <span class="tag">${esc(p.tipo || 'manual')}</span>${fonteTag(p.src, p.p)}
              <div class="pequeno">${esc(p.d)}</div>${p.pre ? `<div class="pequeno">Pré-req.: ${esc(p.pre)} ${badgePre(p.pre, sl.lvl)}</div>` : ''}${dup ? '<div class="pequeno" style="color:var(--sangue)">Já escolhido em outro nível (não acumulável).</div>' : ''}${extra}</div>`
          : `<div data-combo="${sl.k}"></div>`}
        </div><div>${p && !sl.fixo ? `<button class="x" data-limpa="${sl.k}" title="remover">✕</button>` : ''}</div>`;
      box.appendChild(div);
      const cb = div.querySelector('[data-combo]');
      if (cb) combo(cb, {
        placeholder: 'Buscar poder (nome, efeito, tipo)…',
        itens: q => opcoesPoder(sl).filter(x => filtro(q, x.n, x.d, x.tipo, x.cls, x.dist)).map(x => {
          const a = avaliaPre(x.pre, sl.lvl); const d2 = !x.repeat && jaTem(x.n, sl.k);
          return { n: x.n, valor: { n: x.n, tipo: x.tipo }, bloq: !a.ok || d2, html: `<div class="nm">${esc(x.n)} <span class="tag">${esc(x.tipo)}${x.cls && x.cls !== '*' ? ' · ' + esc(x.cls) : ''}${x.dist ? ' · ' + esc(x.dist) : ''}</span>${fonteTag(x.src, x.p)}</div>${x.pre ? `<div class="req">Pré-req.: ${esc(x.pre)}${a.falhas.length ? ' — falta: ' + esc(a.falhas.join(', ')) : ''}</div>` : ''}${d2 ? '<div class="req">já escolhido</div>' : ''}<div class="ds">${esc(x.d.slice(0, 160))}</div>` };
        }).sort((a, b) => (a.bloq - b.bloq) || a.n.localeCompare(b.n)),
        livre: t => ({ n: t, tipo: '' }),
        aoEscolher: val => set(() => { S.slots[sl.k] = typeof val === 'string' ? { n: val } : val; })
      });
    });
    box.querySelectorAll('[data-limpa]').forEach(b => b.onclick = () => set(() => { delete S.slots[b.dataset.limpa]; }));
    box.querySelectorAll('[data-aum]').forEach(s => s.onchange = () => set(() => { S.slots[s.dataset.aum].attr = s.value; }));
  }
  function badgePre(pre, lvl) {
    const a = avaliaPre(pre, lvl);
    if (!a.ok) return `<span class="tag">falta: ${esc(a.falhas.join(', '))}</span>`;
    if (a.suaves.length) return `<span class="tag av" title="verifique com o mestre">conferir: ${esc(a.suaves.join(', '))}</span>`;
    return '<span class="tag ok">ok</span>';
  }

  // ------------------------------------------------------------------ 8. magias
  function rMagias(m) {
    const c = classe();
    if (!c || !c.magic) { m.innerHTML = `<h2>Magias</h2><div class="painel">${c ? esc(c.n) + ' não lança magias por classe.' : 'Escolha uma classe primeiro.'} Magias de raça/poder aparecem na ficha pelos poderes escolhidos.</div>`; return; }
    const cm = circuloMax(), total = S.magias.length + S.magiasManuais.length, lim = magiasConhecidas();
    const at = atributos(), key = c.key || (c.magic.tipo === 'Divina' ? 'SAB' : 'INT');
    const tipoOk = s => s.tipo === 'Universal' || (c.magic.tipo.startsWith('Arcana') ? s.tipo === 'Arcana' : s.tipo === 'Divina');
    m.innerHTML = `<h2>Magias</h2>
      <div class="painel"><div class="faixa">Conjuração</div>
        <p><b>Tipo:</b> ${esc(c.magic.tipo)} · <b>Círculo máximo:</b> ${cm}º · <b>Conhecidas:</b> <span style="color:${total > lim ? 'var(--sangue)' : total === lim ? 'var(--ok)' : 'var(--aviso)'}">${total}/${lim}</span> · <b>CD:</b> ${10 + Math.floor(S.nivel / 2) + at[key]} (10 + ½ nível + ${key})</p>
        <p class="muted">A lista inclui as magias novas dos PDFs (Heróis de Arton, Deuses de Arton, DB 199). Magias do livro básico podem ser adicionadas manualmente.</p>
        <div id="cMag"></div></div>
      <div class="painel"><div class="faixa">Magias conhecidas</div>
        <table><tr><th>Magia</th><th class="num-c">Círc.</th><th>Escola</th><th>Execução / alcance / duração</th><th></th></tr>
        ${S.magias.map(n => SPELLS.find(s => s.n === n)).filter(Boolean).map(s => `<tr class="${s.c > cm ? 'futuro' : ''}"><td><b>${esc(s.n)}</b> ${fonteTag(s.src)}<div class="pequeno muted">${esc(s.d)}</div></td><td class="num-c">${s.c}º</td><td>${esc(s.tipo)} · ${esc(s.esc)}</td><td class="pequeno">${esc([s.exe, s.alc, s.dur].filter(Boolean).join(' / '))}</td><td><button class="x" data-rm="${esc(s.n)}">✕</button></td></tr>`).join('')}
        ${S.magiasManuais.map((s, i) => `<tr><td><b>${esc(s.n)}</b> <span class="fonte T20">manual</span></td><td class="num-c">${s.c}º</td><td>—</td><td></td><td><button class="x" data-rmm="${i}">✕</button></td></tr>`).join('')}
        </table>
        <div class="linha no-print" style="margin-top:.6rem"><input id="mmN" placeholder="Magia do livro básico (nome)" style="max-width:280px"><select id="mmC" style="width:auto">${[1, 2, 3, 4, 5].filter(x => x <= Math.max(cm, 1)).map(x => `<option value="${x}">${x}º círculo</option>`).join('')}</select><button class="btn mini" id="mmAdd">Adicionar</button></div>
      </div>`;
    combo(m.querySelector('#cMag'), {
      placeholder: 'Buscar magia (nome, escola, efeito)…',
      itens: q => SPELLS.filter(s => on(s.src) && filtro(q, s.n, s.esc, s.d, s.tipo)).map(s => {
        const motivo = !tipoOk(s) ? `magia ${s.tipo.toLowerCase()} — sua classe lança ${c.magic.tipo.toLowerCase()}` : s.c > cm ? `requer ${s.c}º círculo` : S.magias.includes(s.n) ? 'já conhecida' : total >= lim ? 'limite de magias conhecidas' : '';
        return { n: s.n, bloq: !!motivo, html: `<div class="nm">${esc(s.n)} <span class="tag">${esc(s.tipo)} ${s.c} · ${esc(s.esc)}</span>${fonteTag(s.src)}</div>${motivo ? `<div class="req">${esc(motivo)}</div>` : ''}<div class="ds">${esc(s.d.slice(0, 150))}</div>` };
      }).sort((a, b) => a.bloq - b.bloq),
      aoEscolher: v => set(() => { if (!S.magias.includes(v)) S.magias.push(v); })
    });
    m.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => set(() => { S.magias = S.magias.filter(x => x !== b.dataset.rm); }));
    m.querySelectorAll('[data-rmm]').forEach(b => b.onclick = () => set(() => { S.magiasManuais.splice(+b.dataset.rmm, 1); }));
    m.querySelector('#mmAdd').onclick = () => { const n = m.querySelector('#mmN').value.trim(); if (n) set(() => { S.magiasManuais.push({ n, c: +m.querySelector('#mmC').value }); }); };
  }

  // ------------------------------------------------------------------ 9. equipamento
  function profArma(w) {
    const p = proficiencias();
    if (w.prof === 'Simples') return true;
    if (w.prof === 'Marciais') return p.has('marciais');
    const nomes = slotsAtivos().filter(s => s.n === 'Proficiência').length;
    return nomes > 0 ? null : false; // exóticas/fogo exigem o poder Proficiência
  }
  function rEquip(m) {
    const at = atributos();
    const arm = itemArmadura(), esc2 = itemEscudo(), p = proficiencias();
    m.innerHTML = `<h2>Equipamento</h2>
      <div class="painel"><div class="faixa">Proteção</div><div class="grade g2">
        <div><label>Armadura</label><div id="cArm"></div>${arm ? `<div class="escolhido" style="margin-top:.4rem"><span class="nm">${esc(arm.n)}</span> ${fonteTag(arm.src)} <button class="x" id="xArm">✕</button><div class="pequeno">${esc(arm.cat)} · Defesa ${esc(arm.def)} · Penalidade ${esc(arm.pen)} · ${esc(arm.pr)}</div>${arm.d ? `<div class="pequeno muted">${esc(arm.d)}</div>` : ''}${arm.cat === 'Armaduras Pesadas' && !p.has('pesadas') ? '<div class="pequeno" style="color:var(--sangue)">Sem proficiência em armaduras pesadas.</div>' : ''}</div>` : ''}</div>
        <div><label>Escudo</label><div id="cEsc"></div>${esc2 ? `<div class="escolhido" style="margin-top:.4rem"><span class="nm">${esc(esc2.n)}</span> ${fonteTag(esc2.src)} <button class="x" id="xEsc">✕</button><div class="pequeno">Defesa ${esc(esc2.def)} · Penalidade ${esc(esc2.pen)} · ${esc(esc2.pr)}</div>${!p.has('escudos') ? '<div class="pequeno" style="color:var(--sangue)">Sem proficiência em escudos.</div>' : ''}</div>` : ''}</div>
      </div><p><b>Defesa:</b> ${defesa()} · <b>Penalidade de armadura:</b> ${penalidadeArmadura()}</p></div>
      <div class="painel"><div class="faixa">Armas</div><div id="cArma"></div>
        <table style="margin-top:.6rem"><tr><th>Arma</th><th class="num-c">Ataque</th><th>Dano</th><th class="num-c">Crít.</th><th>Alcance</th><th>Tipo</th><th></th></tr>
        ${S.equip.armas.map((n, i) => { const w = ARMAS.find(a => a.n === n); if (!w) return ''; const dist = /Distância/.test(w.cat); const ok = profArma(w); const atk = (dist ? pericia('Pontaria').total : pericia('Luta').total) + (ok === false ? -5 : 0);
          return `<tr><td><b>${esc(w.n)}</b> ${fonteTag(w.src)}<div class="pequeno muted">${esc(w.prof)} · ${esc(w.cat)} · ${esc(w.pr)}${ok === false ? ' · <span style="color:var(--sangue)">não proficiente (–5)</span>' : ok === null ? ' · confira o poder Proficiência' : ''}</div>${w.d ? `<div class="pequeno muted">${esc(w.d)}</div>` : ''}</td><td class="num-c">${sinal(atk)}</td><td>${esc(w.dano)}${!dist ? ' ' + sinal(at.FOR) : ''}</td><td class="num-c">${esc(w.crit)}</td><td>${esc(w.alc)}</td><td>${esc(w.tipo)}</td><td><button class="x" data-rma="${i}">✕</button></td></tr>`; }).join('')}
        </table></div>
      <div class="painel"><div class="faixa">Itens gerais e mágicos</div><div class="grade g2"><div><label>Itens gerais</label><div id="cItem"></div></div><div><label>Itens mágicos, encantos, litúrgicos e artefatos</label><div id="cMag2"></div></div></div>
        <table style="margin-top:.6rem"><tr><th>Item</th><th class="num-c">Qtd.</th><th>Preço</th><th></th></tr>
        ${S.equip.itens.map((it, i) => { const x = ITENS.find(y => y.n === it.n) || { n: it.n, pr: '—', src: '' }; return `<tr><td><b>${esc(x.n)}</b> ${x.src ? fonteTag(x.src) : ''}<div class="pequeno muted">${esc(x.cat || '')} ${esc(x.d || '')}</div></td><td class="num-c"><input type="number" min="1" value="${it.q || 1}" data-q="${i}" style="width:4rem"></td><td>${esc(x.pr)}</td><td><button class="x" data-rmi="${i}">✕</button></td></tr>`; }).join('')}
        ${S.equip.magicos.map((n, i) => { const x = MAGICOS.find(y => y.n === n) || { n, d: '' }; return `<tr><td><b>${esc(x.n)}</b> <span class="tag">${esc(x.tipo || 'mágico')}</span>${x.src ? fonteTag(x.src, x.p) : ''}${x.god ? ` <span class="tag">${esc(x.god)}</span>` : ''}<div class="pequeno muted">${esc(x.cat || '')} ${esc(x.d)}</div>${x.god && S.divindade !== x.god ? `<div class="pequeno" style="color:var(--aviso)">Efeitos plenos apenas para devotos de ${esc(x.god)}.</div>` : ''}</td><td class="num-c">1</td><td>${esc(x.pr || '—')}</td><td><button class="x" data-rmg="${i}">✕</button></td></tr>`; }).join('')}
        </table></div>
      <div class="painel"><div class="faixa">Carga e dinheiro</div><div class="linha"><span>Espaços: <b style="color:${cargaUsada() > cargaMax() ? 'var(--sangue)' : 'var(--osso)'}">${cargaUsada()}</b> / ${cargaMax()} (10 + 2×For)${cargaUsada() > cargaMax() ? ' — sobrecarregado' : ''}</span>
        <span style="margin-left:auto">T$ <input type="number" id="fTib" value="${S.equip.tibares}" style="width:7rem"></span></div></div>`;
    const ac = (sel, lista, fn) => combo(m.querySelector(sel), lista);
    ac('#cArm', { placeholder: 'Buscar armadura…', itens: q => ARMADURAS.filter(a => on(a.src) && a.cat !== 'Escudos' && filtro(q, a.n, a.cat, a.d)).map(a => ({ n: a.n, bloq: a.cat === 'Armaduras Pesadas' && !p.has('pesadas'), html: `<div class="nm">${esc(a.n)} ${fonteTag(a.src)}</div><div class="ds">${esc(a.cat)} · Def ${esc(a.def)} · pen ${esc(a.pen)} · ${esc(a.pr)}</div>${a.cat === 'Armaduras Pesadas' && !p.has('pesadas') ? '<div class="req">sem proficiência</div>' : ''}` })), aoEscolher: v => set(() => { S.equip.armadura = v; }) });
    ac('#cEsc', { placeholder: 'Buscar escudo…', itens: q => ARMADURAS.filter(a => on(a.src) && a.cat === 'Escudos' && filtro(q, a.n, a.d)).map(a => ({ n: a.n, bloq: !p.has('escudos'), html: `<div class="nm">${esc(a.n)} ${fonteTag(a.src)}</div><div class="ds">Def ${esc(a.def)} · pen ${esc(a.pen)} · ${esc(a.pr)}</div>` })), aoEscolher: v => set(() => { S.equip.escudo = v; }) });
    ac('#cArma', { placeholder: 'Buscar arma (nome, tipo, categoria)…', itens: q => ARMAS.filter(w => on(w.src) && filtro(q, w.n, w.cat, w.tipo, w.prof, w.d)).map(w => { const ok = profArma(w); return { n: w.n, html: `<div class="nm">${esc(w.n)} <span class="tag">${esc(w.prof)}</span>${fonteTag(w.src)}</div><div class="ds">${esc(w.dano)} · ${esc(w.crit)} · ${esc(w.alc)} · ${esc(w.tipo)} · ${esc(w.pr)}</div>${ok === false ? '<div class="req">não proficiente (–5 no ataque)</div>' : ''}` }; }), aoEscolher: v => set(() => { S.equip.armas.push(v); }) });
    ac('#cItem', { placeholder: 'Buscar item, alquímico, comida, veículo…', itens: q => [...ITENS, ...MUNICOES.map(x => ({ ...x, cat: 'Munição' }))].filter(x => on(x.src) && filtro(q, x.n, x.cat, x.d)).map(x => ({ n: x.n, html: `<div class="nm">${esc(x.n)} <span class="tag">${esc(x.cat || '')}</span>${fonteTag(x.src)}</div><div class="ds">${esc(x.pr)} · ${esc(x.esp || '')} esp. ${esc((x.d || '').slice(0, 120))}</div>` })), livre: t => t, aoEscolher: v => set(() => { S.equip.itens.push({ n: v, q: 1 }); }) });
    ac('#cMag2', { placeholder: 'Buscar item mágico, encanto, artefato…', itens: q => MAGICOS.filter(x => on(x.src) && filtro(q, x.n, x.tipo, x.d, x.god)).map(x => ({ n: x.n, html: `<div class="nm">${esc(x.n)} <span class="tag">${esc(x.tipo)}</span>${x.god ? `<span class="tag">${esc(x.god)}</span>` : ''}${fonteTag(x.src, x.p)}</div><div class="ds">${esc([x.cat, x.pr].filter(Boolean).join(' · '))} ${esc((x.d || '').slice(0, 130))}</div>` })), aoEscolher: v => set(() => { S.equip.magicos.push(v); }) });
    const bx = (id, fn) => { const e = m.querySelector(id); if (e) e.onclick = () => set(fn); };
    bx('#xArm', () => { S.equip.armadura = ''; }); bx('#xEsc', () => { S.equip.escudo = ''; });
    m.querySelectorAll('[data-rma]').forEach(b => b.onclick = () => set(() => S.equip.armas.splice(+b.dataset.rma, 1)));
    m.querySelectorAll('[data-rmi]').forEach(b => b.onclick = () => set(() => S.equip.itens.splice(+b.dataset.rmi, 1)));
    m.querySelectorAll('[data-rmg]').forEach(b => b.onclick = () => set(() => S.equip.magicos.splice(+b.dataset.rmg, 1)));
    m.querySelectorAll('[data-q]').forEach(i => i.onchange = () => set(() => { S.equip.itens[+i.dataset.q].q = Math.max(1, +i.value || 1); }));
    m.querySelector('#fTib').onchange = e => set(() => { S.equip.tibares = +e.target.value || 0; });
  }

  // ------------------------------------------------------------------ 10. ficha + validação
  function avisos() {
    const out = [], c = classe(), r = raca();
    if (!r) out.push(['erro', 'Escolha uma raça.']);
    if (!S.origem) out.push(['erro', 'Escolha uma origem.']);
    if (!c) out.push(['erro', 'Escolha uma classe.']);
    if (r && r.free && S.racaLivre.filter(Boolean).length < r.free.n) out.push(['', `Distribua os bônus de atributo da raça (${r.free.n}).`]);
    if (r && r.duende) { const d = S.duende; if (!d.nat || !d.tam || d.dons.filter(Boolean).length < 2 || d.presentes.length < 3) out.push(['', 'Complete os 5 passos do duende.']); }
    if (S.attrModo === 'pontos' && pontosGastos() !== B.POINTS) out.push([pontosGastos() > B.POINTS ? 'erro' : '', `Pontos de atributo: ${pontosGastos()}/${B.POINTS}.`]);
    if (c && c.devoto && !S.divindade) out.push(['erro', `${c.n} precisa de uma divindade.`]);
    if (S.divindade) { const d = opcoesDeus().find(x => x.n === S.divindade); if (d && d.motivo) out.push(['erro', d.motivo]); }
    if (c && pendPericias()) out.push(['', 'Há perícias a escolher.']);
    if (c && slotsPendentes()) out.push(['', `${slotsPendentes()} poder(es) a escolher até o nível ${S.nivel}.`]);
    slotsAtivos().forEach(s => {
      const p = POWERS.find(x => x.n === s.n && (!s.tipo || x.tipo === s.tipo)); if (!p) return;
      const a = avaliaPre(p.pre, s.lvl);
      if (!a.ok) out.push(['erro', `${s.n} (${s.lvl}º): falta ${a.falhas.join(', ')}.`]);
      if (p.tipo === 'Concedido' && !deusAceita(p)) out.push(['erro', `${s.n}: exige devoção a ${p.gods}.`]);
      if (p.tipo === 'Distinção' && p.dist !== S.distincao) out.push(['erro', `${s.n}: poder da distinção ${p.dist}.`]);
      if (p.n === 'Aumento de Atributo' && !s.attr) out.push(['', `Aumento de atributo do ${s.lvl}º nível sem atributo escolhido.`]);
    });
    if (c && c.magic && S.magias.length + S.magiasManuais.length > magiasConhecidas()) out.push(['erro', 'Magias conhecidas acima do limite.']);
    S.magias.forEach(n => { const s = SPELLS.find(x => x.n === n); if (s && s.c > circuloMax()) out.push(['erro', `${n}: círculo ${s.c} acima do permitido no nível ${S.nivel}.`]); });
    if (cargaUsada() > cargaMax()) out.push(['', 'Carga acima do limite.']);
    const a = itemArmadura(); if (a && a.cat === 'Armaduras Pesadas' && !proficiencias().has('pesadas')) out.push(['erro', 'Armadura pesada sem proficiência.']);
    if (!out.length) out.push(['ok', 'Ficha válida segundo as regras implementadas.']);
    return out;
  }
  function rFicha(m) {
    const c = classe(), r = raca(), at = atributos(), o = ORIGENS.find(x => x.n === S.origem);
    const pods = slotsAtivos().sort((a, b) => a.lvl - b.lvl);
    m.innerHTML = `<h2 class="no-print">Ficha</h2>
      <div class="painel no-print"><div class="faixa">Validação</div><ul class="avisos">${avisos().map(([t, x]) => `<li class="${t}">${esc(x)}</li>`).join('')}</ul>
        <div class="linha" style="margin-top:.6rem"><button class="btn" onclick="window.print()">Imprimir / PDF</button></div></div>
      <div class="ficha">
        <div class="linha" style="justify-content:space-between;align-items:flex-end;border-bottom:3px solid var(--rubi);padding-bottom:.4rem;margin-bottom:.8rem">
          <div><h2 style="margin:0">${esc(S.nome || 'Herói sem nome')}</h2><div class="muted">${esc(S.jogador ? 'Jogador: ' + S.jogador : '')}</div></div>
          <div style="text-align:right"><b>${esc(r ? r.n : '—')}</b> · <b>${esc(S.variante ? S.variante + ' (' + S.classe + ')' : S.classe || '—')}</b> ${S.nivel}º nível<br>
          <span class="muted">Origem: ${esc(S.origem || '—')} · Divindade: ${esc(S.divindade || '—')}${S.distincao ? ' · Distinção: ' + esc(S.distincao) : ''}</span></div>
        </div>
        <div class="grade g6" style="margin-bottom:.8rem">${B.ATTRS.map(a => `<div class="caixa"><div class="r">${a.id}</div><div class="v">${sinal(at[a.id])}</div></div>`).join('')}</div>
        <div class="grade g6" style="margin-bottom:.8rem">
          <div class="caixa"><div class="r">PV</div><div class="v">${pv()}</div></div><div class="caixa"><div class="r">PM</div><div class="v">${pm()}</div></div>
          <div class="caixa"><div class="r">Defesa</div><div class="v">${defesa()}</div></div><div class="caixa"><div class="r">Desloc.</div><div class="v">${(B.DUENDE.tamanho.find(x => x.n === S.duende.tam && r && r.duende) || r || { speed: 9 }).speed}m</div></div>
          <div class="caixa"><div class="r">Carga</div><div class="v">${cargaUsada()}/${cargaMax()}</div></div><div class="caixa"><div class="r">T$</div><div class="v">${S.equip.tibares}</div></div>
        </div>
        <div class="grade g2">
          <div><h3>Perícias</h3><table>${B.SKILLS.map(s => { const p = pericia(s.n); return `<tr><td>${p.tr ? '●' : '○'} ${esc(s.n)} <span class="muted">(${s.a})</span></td><td class="num-c"><b>${p.usavel ? sinal(p.total) : '—'}</b></td></tr>`; }).join('')}</table></div>
          <div>
            <h3>Ataques</h3><table>${S.equip.armas.map(n => { const w = ARMAS.find(a => a.n === n); if (!w) return ''; const dist = /Distância/.test(w.cat); return `<tr><td>${esc(w.n)}</td><td>${sinal((dist ? pericia('Pontaria') : pericia('Luta')).total + (profArma(w) === false ? -5 : 0))}</td><td>${esc(w.dano)}${dist ? '' : sinal(at.FOR)}</td><td>${esc(w.crit)}</td></tr>`; }).join('') || '<tr><td class="muted">—</td></tr>'}</table>
            <h3 style="margin-top:.8rem">Proteção</h3><p>${esc([S.equip.armadura, S.equip.escudo].filter(Boolean).join(' + ') || '—')} · penalidade ${penalidadeArmadura()}</p>
            <h3>Raça</h3><p class="pequeno">${esc((r ? r.feats : []).join(' · '))}${S.heranca ? ' · ' + esc(S.heranca) : ''}${r && r.duende ? ' · Presentes: ' + esc(S.duende.presentes.join(', ')) : ''}</p>
            <h3>Origem</h3><p class="pequeno">${o ? esc(o.ben) : '—'}${o && o.core ? ' (' + esc(S.origemBen.filter(Boolean).join(', ')) + ')' : ''}</p>
          </div>
        </div>
        <h3 style="margin-top:.8rem">Habilidades de classe</h3><p class="pequeno">${c ? linhasProgressao().filter(x => x.n <= S.nivel).map(x => `<b>${x.n}º</b> ${esc(x.txt)}`).join(' · ') : '—'}</p>
        <h3>Poderes</h3><table>${pods.map(s => { const p = POWERS.find(x => x.n === s.n && (!s.tipo || x.tipo === s.tipo)) || { d: '' }; return `<tr><td style="width:3rem">${s.lvl}º</td><td><b>${esc(s.n)}${s.attr ? ' (' + esc(s.attr) + ')' : ''}</b> <span class="muted pequeno">${esc(p.d)}</span></td></tr>`; }).join('') || '<tr><td class="muted">—</td></tr>'}</table>
        ${c && c.magic ? `<h3 style="margin-top:.8rem">Magias (CD ${10 + Math.floor(S.nivel / 2) + at[c.key || 'INT']})</h3><p class="pequeno">${[...S.magias.map(n => { const s = SPELLS.find(x => x.n === n); return s ? `${s.n} (${s.c}º)` : n; }), ...S.magiasManuais.map(s => `${s.n} (${s.c}º)`)].map(esc).join(' · ') || '—'}</p>` : ''}
        <h3>Inventário</h3><p class="pequeno">${esc([...S.equip.itens.map(i => i.n + (i.q > 1 ? ' x' + i.q : '')), ...S.equip.magicos].join(' · ') || '—')}</p>
        <h3>Anotações</h3><textarea id="fNotas" class="no-print" style="background:#fff;color:#1b0f0f">${esc(S.notas)}</textarea><p class="pequeno" style="white-space:pre-wrap">${esc(S.notas)}</p>
      </div>`;
    m.querySelector('#fNotas').onchange = e => set(() => { S.notas = e.target.value; });
  }

  // ------------------------------------------------------------------ 11. referência
  function rRegras(m) {
    const cnt = (arr, f) => arr.filter(f || (() => true)).length;
    m.innerHTML = `<h2>Livros & Regras</h2>
      <div class="painel"><div class="faixa">Conteúdo carregado</div><table>
        <tr><th>Categoria</th><th class="num-c">Qtd.</th><th>Fontes</th></tr>
        <tr><td>Raças</td><td class="num-c">${RACAS.length}</td><td>T20 (estrutura), HdA</td></tr>
        <tr><td>Classes / variantes</td><td class="num-c">${CLASSES.length} / ${VARIANTES.length}</td><td>T20 (estrutura), HdA, DdA, DB199</td></tr>
        <tr><td>Origens</td><td class="num-c">${ORIGENS.length}</td><td>T20 (nomes), HdA, AdA</td></tr>
        <tr><td>Poderes</td><td class="num-c">${POWERS.length}</td><td>HdA, DdA, DB199, DB204 (+ nomes do T20)</td></tr>
        <tr><td>Distinções</td><td class="num-c">${L.distinctions.length}</td><td>HdA, DdA</td></tr>
        <tr><td>Magias</td><td class="num-c">${SPELLS.length}</td><td>HdA, DdA, DB199</td></tr>
        <tr><td>Armas / armaduras e escudos</td><td class="num-c">${ARMAS.length} / ${ARMADURAS.length}</td><td>T20 (estatísticas), HdA</td></tr>
        <tr><td>Itens gerais</td><td class="num-c">${ITENS.length + MUNICOES.length}</td><td>HdA, DdA</td></tr>
        <tr><td>Itens mágicos, encantos, litúrgicos, artefatos</td><td class="num-c">${MAGICOS.length}</td><td>HdA, DdA</td></tr>
      </table></div>
      <div class="painel"><div class="faixa">Buscar em tudo</div><div id="cTudo"></div><div id="resTudo" style="margin-top:.6rem"></div></div>
      <div class="painel"><div class="faixa">Regras aplicadas pelo builder</div><ul class="pequeno">
        <li>Atributos por compra de 10 pontos (–1 a 4) ou manuais; bônus raciais e aumentos de atributo (1×/patamar por atributo).</li>
        <li>Perícia = ½ nível + atributo + treino (+2/+4/+6 nos níveis 1–6/7–14/15–20); perícias “só treinadas” ficam indisponíveis sem treino; penalidade de armadura em Acrobacia, Furtividade e Ladinagem.</li>
        <li>PV = PV inicial + Con, +PV/nível + Con a cada nível; PM = PM/nível × nível (+ bônus raciais).</li>
        <li>Defesa = 10 + Des (não soma com armadura pesada) + armadura + escudo.</li>
        <li>Um poder por nível a partir do 2º (de classe, ou geral no lugar); pré-requisitos checados no nível em que o poder é escolhido.</li>
        <li>Devotos recebem 1 poder concedido (clérigo, druida e frade: 2); poderes concedidos limitados à divindade; restrições de devoção por raça e classe.</li>
        <li>Magias limitadas ao tipo da classe (arcana/divina; universais para todos), ao círculo máximo do nível e ao número de magias conhecidas.</li>
        <li>Carga = 10 + 2×Força espaços.</li>
      </ul><p class="muted">Textos de efeito são resumos curtos; use a página indicada (ex.: HdA p.54) para o texto integral.</p></div>`;
    const res = m.querySelector('#resTudo');
    const TODOS = [
      ...POWERS.map(p => ({ n: p.n, t: 'Poder · ' + p.tipo, d: p.d, src: p.src, p: p.p, pre: p.pre })),
      ...SPELLS.map(s => ({ n: s.n, t: `Magia · ${s.tipo} ${s.c}`, d: s.d, src: s.src })),
      ...ARMAS.map(w => ({ n: w.n, t: 'Arma · ' + w.prof, d: `${w.dano} ${w.crit} ${w.tipo} ${w.pr}. ${w.d || ''}`, src: w.src })),
      ...ARMADURAS.map(a => ({ n: a.n, t: a.cat, d: `Def ${a.def}, pen ${a.pen}, ${a.pr}. ${a.d || ''}`, src: a.src })),
      ...ITENS.map(x => ({ n: x.n, t: 'Item · ' + (x.cat || ''), d: `${x.pr}. ${x.d || ''}`, src: x.src })),
      ...MAGICOS.map(x => ({ n: x.n, t: x.tipo, d: `${x.pr || ''} ${x.d || ''}`, src: x.src, p: x.p })),
      ...ORIGENS.map(o => ({ n: o.n, t: 'Origem', d: o.ben, src: o.src, p: o.p })),
      ...L.distinctions.map(d => ({ n: d.n, t: 'Distinção', d: d.marca, src: d.src, p: d.p, pre: d.req }))
    ];
    combo(m.querySelector('#cTudo'), {
      placeholder: 'Pesquisar poderes, magias, itens, origens…',
      itens: q => q.length < 2 ? [] : TODOS.filter(x => filtro(q, x.n, x.d, x.t)).map(x => ({ n: x.n, valor: x, html: `<div class="nm">${esc(x.n)} <span class="tag">${esc(x.t)}</span>${fonteTag(x.src, x.p)}</div><div class="ds">${esc((x.d || '').slice(0, 140))}</div>` })),
      aoEscolher: x => { res.innerHTML = `<div class="escolhido"><span class="nm">${esc(x.n)}</span> <span class="tag">${esc(x.t)}</span>${fonteTag(x.src, x.p)}${x.pre ? `<div class="pequeno">Pré-req.: ${esc(x.pre)}</div>` : ''}<div class="pequeno">${esc(x.d)}</div></div>`; }
    });
  }

  render();
})();
