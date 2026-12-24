'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => String(Math.round(n * 100) / 100).replace('.', ',');
const leer = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.min(n, 999) : null; };
const uno = a => a[Math.floor(Math.random() * a.length)];
const icono = p => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const CHULO = icono('M4 12.5l5.5 5.5L20 6.5');

/* ---------- Datos guardados en este celular ---------- */
const LLAVE = 'migym.v1';
const nuevo = () => ({ v: 1, plan: {}, subio: {}, descanso: {}, dias: {}, cual: {}, libres: {}, propios: {}, sesiones: [], actual: null, reloj: null, chat: [],
  perfil: { nombre: '', altura: '', meta: 6, medidas: [] }, ajustes: { sonido: true, vibrar: true, pantalla: true }, copia: 0 });
const completa = d => { const b = nuevo(); return { ...b, ...d, perfil: { ...b.perfil, ...d.perfil }, ajustes: { ...b.ajustes, ...d.ajustes } }; };
let S = nuevo(), sinGuardar = false;
try { const d = JSON.parse(localStorage.getItem(LLAVE)); if (d && d.v === 1) S = completa(d); } catch { sinGuardar = true; }
function guardar() {
  try { localStorage.setItem(LLAVE, JSON.stringify(S)); avisaNube(); }
  catch { if (!sinGuardar) { sinGuardar = true; aviso('Este navegador no deja guardar. Tus datos se pierden al cerrar.'); } }
}

/* ---------- Ejercicios y rutina ---------- */
const info = id => EJ[id] || S.propios[id] || { n: 'Ejercicio borrado', tipo: 'peso', s: [[null, 10]], d: 90, paso: 2.5, tope: 10, pri: 2, z: [], alt: [], pal: [], tip: '' };
const base = id => info(id).como || id;            // con qué nombre va al historial
const pk = id => info(id).mismoPlan ? base(id) : id; // con qué nombre se guardan sus pesos
const plan = id => S.plan[pk(id)] || info(id).s.map(([k, r]) => ({ k, r }));
const descanso = (id, i = 0) => S.descanso[id] || (Array.isArray(info(id).d) ? info(id).d[Math.min(i, info(id).d.length - 1)] : info(id).d);
const lista = l => l.map(e => Array.isArray(e) ? { id: e[0], reps: e[1] } : { id: e });
const esOrig = d => S.cual[d] === 'o';
const delDia = d => esOrig(d) ? lista(DIAS[d].o) : S.dias[d] || lista(DIAS[d].e);
const UNI = { peso: 'kg', lado: 'kg por lado', mano: 'kg por mano', asist: 'kg de ayuda' };
function serieTxt(id, s, corto) {
  const t = info(id).tipo;
  if (t === 'tiempo') return `${s.r} min`;
  if (t === 'cuerpo') return `${s.r} repeticiones`;
  if (t === 'asist' && s.k === 0) return `Sin ayuda × ${s.r}`;
  return `${s.k == null ? '¿?' : num(s.k)} ${corto ? 'kg' : UNI[t]} × ${s.r}`;
}
// La serie más pesada (en asistidas, la de menos ayuda). Con empate, la última.
function mejorSerie(id, series) {
  const as = info(id).tipo === 'asist';
  return series.reduce((m, s) => s.k == null || (as && s.k === 0) ? m : !m || (as ? s.k <= m.k : s.k >= m.k) ? s : m, null);
}

let U = 0;
const item = (id, reps) => ({ u: 'e' + Date.now().toString(36) + U++, id, sets: plan(id).map((s, i) => ({ k: s.k, r: reps ? reps[Math.min(i, reps.length - 1)] : s.r, ok: 0 })), salt: false });
function empezarDia(d) { S.actual = { dia: d, ini: 0, i: 0, s: 0, ligera: false, corta: false, items: delDia(d).map(e => item(e.id, e.reps)) }; S.reloj = null; guardar(); }
// La rutina es un ciclo del Día 1 al 6, sin importar el día de la semana.
// Lo traído de otra app cuenta para avances y logros, pero no mueve el ciclo.
const toca = () => { const u = S.sesiones.filter(s => !s.de).at(-1); return u ? u.dia % 6 + 1 : 1; };
const A = () => S.actual;
const act = () => A().items[A().i];
const pend = it => !it.salt && it.sets.some(s => !s.ok);
const hechas = () => A().items.reduce((n, it) => n + it.sets.filter(s => s.ok).length, 0);
const faltaMin = items => Math.round(items.filter(pend).reduce((t, it) => t + 60 + it.sets.reduce((a, s, i) => a + (s.ok ? 0 : info(it.id).tipo === 'tiempo' ? s.r * 60 : 40 + descanso(it.id, i)), 0), 0) / 60);

function siguiente() {
  const a = A(), it = act(), n = it.sets.findIndex(s => !s.ok);
  if (!it.salt && n >= 0) { a.s = n; return true; }
  const orden = [...a.items.keys()].map(k => (a.i + k) % a.items.length);
  const j = orden.find(k => pend(a.items[k]));
  if (j == null) return false;
  a.i = j; a.s = a.items[j].sets.findIndex(s => !s.ok); return true;
}

/* ---------- Fechas ---------- */
const lunes = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
const mas = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fecha = (t, o = { day: 'numeric', month: 'short' }) => new Date(t).toLocaleDateString('es', o);
const enSemana = l => S.sesiones.filter(s => s.t >= +l && s.t < +mas(l, 7));
const diasDistintos = ss => new Set(ss.map(s => new Date(s.t).toDateString())).size;
function racha() {
  let l = lunes(Date.now()), n = 0;
  if (enSemana(l).length) n++;
  for (l = mas(l, -7); enSemana(l).length; l = mas(l, -7)) n++;
  return n;
}

/* ---------- Calendario ---------- */
const COLOR = { 1: '#1557b0', 2: '#c4122f', 3: '#1f7a3d', 4: '#6b34a8', 5: '#a65a00', 6: '#0b7480' };
let mesCal = 0, diaCal = 0; // meses desde el actual, y fecha tocada
const hoy0 = () => new Date().setHours(0, 0, 0, 0);
const sesDe = t => S.sesiones.filter(s => new Date(s.t).setHours(0, 0, 0, 0) === t);
const clave = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
// Descanso: después de 6 días seguidos entrenando, o cuando lo marcas tú. No depende del día de la semana.
// Devuelve { n: día de la rutina, 0 si es descanso; mio: lo marcaste tú }.
function planDe(t) {
  let d = new Date(hoy0()), n = toca(), seguidos = 0;
  if (t < +d) return { n: 0, mio: !!S.libres[clave(t)] };
  for (let a = mas(d, -1); sesDe(+a).length; a = mas(a, -1)) seguidos++;
  if (sesDe(+d).length) { seguidos++; d = mas(d, 1); }
  for (; ; d = mas(d, 1)) {
    const mio = !!S.libres[clave(d)], libre = mio || seguidos >= 6;
    if (+d >= t) return { n: libre ? 0 : n, mio };
    if (libre) seguidos = 0; else { seguidos++; n = n % 6 + 1; }
  }
}
const LUNA = icono('M19 14.5A7.500 7.500 0 119.500 5a6 6 0 009.500 9.500z');
function vCalendario() {
  const h = hoy0(), m = new Date(h); m.setDate(1); m.setMonth(m.getMonth() + mesCal);
  const fin = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), sel = diaCal || h;
  const celdas = Array.from({ length: fin }, (_, i) => {
    const t = +mas(m, i), ss = sesDe(t), pl = planDe(t), p = ss.length ? 0 : pl.n, libre = !ss.length && !p && (t >= h || pl.mio), d = ss.at(-1)?.dia || p;
    const que = ss.length ? `hiciste Día ${ss.map(s => s.dia).join(' y ')}` : p ? `toca Día ${p}` : libre ? 'descanso' : 'sin entreno';
    return `<button id="c${i}" data-a="fecha:${t}" class="${ss.length ? 'hizo' : p ? 'plan' : ''} ${t === h ? 'es-hoy' : ''}" aria-pressed="${t === sel}" style="${i ? '' : `grid-column:${(m.getDay() + 6) % 7 + 1};`}${d ? `--c:${COLOR[d]}` : ''}" aria-label="${fecha(t, { weekday: 'long', day: 'numeric', month: 'long' })}, ${que}"><small>${i + 1}</small>${d ? `<b>${d}</b>` : libre ? LUNA : ''}</button>`;
  }).join('');
  const ss = sesDe(sel), pl = planDe(sel), p = ss.length ? 0 : pl.n, et = fecha(sel, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase());
  const det = ss.length ? ss.map(s => `<p>Hiciste el Día ${s.dia}, ${DIAS[s.dia].n}: ${s.dur ? s.dur + ' minutos, ' : ''}series hechas: ${s.ej.reduce((n, e) => n + e.s.length, 0)}.</p>`).join('')
    : p ? `<p>Toca el Día ${p}, ${DIAS[p].n}.</p><div class="fila"><button data-a="dia:${p}">${sel === h ? 'Entrenar ahora' : `Ver el Día ${p}`}</button><button class="gris" data-a="libre:${sel}">${sel === h ? 'Hoy descanso' : 'Descansar ese día'}</button></div>`
      : sel < h ? `<p>${pl.mio ? 'Descanso.' : 'Ese día no hay entreno guardado.'}</p>`
        : pl.mio ? `<p>Descanso, lo marcaste tú.</p><button data-a="libre:${sel}">Quitar el descanso</button>`
          : `<p>Descanso, por completar 6 días seguidos. El músculo también crece hoy.</p>${sel === h ? `<button data-a="dia:${toca()}">Igual quiero entrenar</button>` : ''}`;
  return `<div class="cuerpo dos" id="cal"><section><div class="ent mes"><button data-a="mes:-1" id="m-" aria-label="Mes anterior">‹</button><h2 aria-live="polite">${fecha(m, { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())}</h2><button data-a="mes:1" id="m+" aria-label="Mes siguiente">›</button></div>
  <div class="cal"><i>L</i><i>M</i><i>M</i><i>J</i><i>V</i><i>S</i><i>D</i>${celdas}</div><p class="dim" style="margin-top:10px">Color lleno: ya lo hiciste. Color suave: lo que te toca. Luna: descanso, después de 6 días seguidos o cuando tú lo marques. Si faltas un día, el ciclo se corre solo.</p></section>
  <section><div class="nota det"><h3>${et}</h3>${det}</div><ul class="ley">${[1, 2, 3, 4, 5, 6].map(d => `<li><b style="background:${COLOR[d]}">${d}</b>${DIAS[d].n}</li>`).join('')}</ul></section></div>`;
}

/* ---------- Motivación ---------- */
const FRASES = {
  inicio: ['Hoy también se construye.', 'Llegar es la mitad. Hazle.', 'Una serie a la vez.', 'Constancia le gana a talento.', 'Tu yo de hace un año estaría orgulloso.', 'Hoy toca sumar, así sea una repetición.'],
  serie: ['¡Eso!', '¡Bien ahí!', '¡Qué bacano!', '¡Dale que va!', 'Una menos.', '¡Sólido!', '¡Con toda!'],
  fin: ['¡Qué chévere entreno!', '¡Lo lograste!', '¡Bacano, día completo!', '¡Así se hace!']
};
const DISCOS = ['#c4122f', '#1557b0', '#f0b400', '#1f7a3d'];
// Cada logro: [marca del disco, nombre, ¿ganado?, cuánto llevas, meta]
function logros() {
  const ss = S.sesiones, n = ss.length, ej = ss.flatMap(s => s.ej), sets = ej.flatMap(e => e.s.map(q => ({ id: e.id, ...q })));
  const subidas = ss.reduce((a, s) => a + (s.subidas || 0), 0);
  const con = z => ss.filter(s => s.ej.some(e => info(e.id).z.includes(z))).length;
  const hizo = id => ss.filter(s => s.ej.some(e => e.id === id)).length;
  const tope = (...ids) => Math.max(0, ...sets.filter(q => ids.includes(q.id)).map(q => q.k || 0));
  const sinAyuda = sets.some(q => q.id.startsWith('dominadas') && q.k === 0) ? 1 : 0;
  // Semanas seguidas y días seguidos: se cuenta la mejor marca, para que un logro ganado no se pierda.
  const mejorRacha = (claves, salto) => { let m = 0, c = 0, ant; claves.forEach(t => { c = ant != null && Math.round((t - ant) / salto) === 1 ? c + 1 : 1; ant = t; m = Math.max(m, c); }); return m; };
  const unicos = f => [...new Set(ss.map(f))].sort((a, b) => a - b);
  const sem = mejorRacha(unicos(s => +lunes(s.t)), 7 * 864e5), seguidos = mejorRacha(unicos(s => new Date(s.t).setHours(0, 0, 0, 0)), 864e5);
  const semanas = unicos(s => +lunes(s.t)), llenas = semanas.filter(l => diasDistintos(enSemana(new Date(l))) >= S.perfil.meta).length;
  const distintos = new Set(ss.map(s => s.dia)).size;
  const kg = S.perfil.medidas.filter(m => m.kg), sube = kg.length > 1 ? Math.round((Math.max(...kg.map(m => m.kg)) - kg[0].kg) * 10) / 10 : 0;
  const ton = Math.floor(sets.reduce((a, q) => { const t = info(q.id).tipo; return a + (t === 'asist' || !q.k ? 0 : q.k * q.r * (t === 'lado' || t === 'mano' ? 2 : 1)); }, 0) / 1000);
  const L = (marca, nombre, llevo, meta) => [marca, nombre, llevo >= meta, Math.min(llevo, meta), meta];
  return [
    L('1', 'Primer entreno', n, 1), L('5', '5 entrenos', n, 5), L('10', '10 entrenos', n, 10), L('25', '25 entrenos', n, 25), L('50', '50 entrenos', n, 50), L('100', '100 entrenos', n, 100), L('200', '200 entrenos', n, 200),
    L('1-6', 'Vuelta completa del Día 1 al 6', distintos, 6), L(S.perfil.meta + 'd', 'Semana completa', llenas, 1), L('x4', '4 semanas completas', llenas, 4), L('6s', '6 días seguidos', seguidos, 6),
    L('2s', '2 semanas seguidas', sem, 2), L('4s', '4 semanas seguidas', sem, 4), L('8s', '8 semanas seguidas', sem, 8), L('12s', '3 meses sin parar', sem, 12), L('26s', 'Medio año sin parar', sem, 26), L('52s', 'Un año sin parar', sem, 52),
    L('+1', 'Primera subida de peso', subidas, 1), L('+10', '10 subidas de peso', subidas, 10), L('+25', '25 subidas de peso', subidas, 25), L('+50', '50 subidas de peso', subidas, 50), L('+100', '100 subidas de peso', subidas, 100),
    L('100', '100 series', sets.length, 100), L('500', '500 series', sets.length, 500), L('1k', '1.000 series', sets.length, 1000), L('5k', '5.000 series', sets.length, 5000),
    L('10t', '10 toneladas levantadas', ton, 10), L('100t', '100 toneladas levantadas', ton, 100), L('500t', '500 toneladas levantadas', ton, 500),
    L('DOM', 'Dominada sin ayuda', sinAyuda, 1), L('20', 'Banca: 20 kg por lado', tope('banca'), 20), L('30', 'Banca: 30 kg por lado', tope('banca'), 30), L('50', 'Prensa: 50 kg por lado', tope('prensa'), 50), L('80', 'Prensa: 80 kg por lado', tope('prensa'), 80),
    L('P10', '10 días de pierna, sin saltártela', con('cuadriceps'), 10), L('P50', '50 días de pierna', con('cuadriceps'), 50), L('12', '12 días de abdomen', con('abdomen'), 12), L('50', '50 días de abdomen', con('abdomen'), 50),
    L('C10', '10 caminatas, con todo y pereza', hizo('caminata'), 10), L('kg', '4 pesajes anotados', kg.length, 4), L('+2', 'Subiste 2 kg de peso', sube, 2), L('+5', 'Subiste 5 kg de peso', sube, 5)
  ];
}

/* ---------- Cronómetro ---------- */
let audio, bloqueo;
// Dentro del APK existe "Android", que pone las notificaciones.
const APK = window.Android || null;
let programado = 0, rotulo = '';
function avisoAndroid() {
  if (!APK) return;
  const r = S.reloj, fin = r ? r.fin : 0, txt = r ? r.txt : '';
  if (fin === programado && txt === rotulo) return;
  if (fin > Date.now()) APK.descanso(String(fin), r.cardio ? 'Cardio' : 'Descanso', r.cardio ? txt : 'Sigue: ' + txt);
  else if (programado > Date.now()) APK.cancelar();
  // Si el tiempo ya pasó solo, no se cancela: la alarma es la que avisa.
  programado = fin; rotulo = txt;
}
// Botón atrás de Android.
function atras() {
  if ($('#modal').open) { cerrar(); return true; }
  if ($('#reloj').classList.contains('grande')) { $('#reloj').classList.remove('grande'); return true; }
  if (vista !== 'entreno') { ver('entreno'); return true; }
  return false;
}
function despertarAudio() { try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch { } }
function pito() {
  if (APK && document.hidden) return; // en segundo plano avisa la notificación
  if (S.ajustes.vibrar && navigator.vibrate) navigator.vibrate([300, 120, 300, 120, 500]);
  if (!S.ajustes.sonido || !audio) return;
  try { [0, .22, .44].forEach((t, i) => { const o = audio.createOscillator(), g = audio.createGain(), a = audio.currentTime + t; o.type = 'square'; o.frequency.value = i === 2 ? 1175 : 880; g.gain.setValueAtTime(.18, a); g.gain.exponentialRampToValueAtTime(.001, a + .2); o.connect(g).connect(audio.destination); o.start(a); o.stop(a + .21); }); } catch { }
}
async function pantalla() {
  if (APK) return APK.pantalla(!!(S.ajustes.pantalla && A()?.ini));
  try {
    if (S.ajustes.pantalla && A()?.ini && document.visibilityState === 'visible') { if (!bloqueo || bloqueo.released) bloqueo = await navigator.wakeLock?.request('screen'); }
    else if (bloqueo) { await bloqueo.release(); bloqueo = null; }
  } catch { }
}
document.addEventListener('visibilitychange', () => { pantalla(); tic(); });
function contar(seg, txt, extra = {}) { S.reloj = { fin: Date.now() + seg * 1000, total: seg, txt, ...extra }; guardar(); pintarReloj(); }
function pararReloj() { S.reloj = null; $('#reloj').classList.remove('grande'); guardar(); pintarReloj(); }
const LARGO = 2 * Math.PI * 44;
function pintarReloj() {
  const c = $('#reloj'), r = S.reloj;
  c.hidden = !r; document.body.classList.toggle('descansa', !!r);
  if (!r) return;
  c.innerHTML = `<button class="disco" data-a="grande" aria-label="Agrandar o achicar el cronómetro"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="#ffffff30" stroke-width="9"/><circle id="aro" cx="50" cy="50" r="44" fill="none" stroke="#fff" stroke-width="9" stroke-dasharray="${LARGO}"/></svg><b id="seg"></b></button>
  <p><span id="rt"></span></p><div class="fila"><button data-a="reloj:-15">−15 s</button><button data-a="reloj:15">+15 s</button><button data-a="${r.cardio ? 'cardio-fin' : 'reloj-fin'}">${r.cardio ? 'Terminé' : 'Saltar'}</button></div>`;
  tic();
}
function tic() {
  const r = S.reloj;
  avisoAndroid();
  if (A()?.ini && $('#lleva')) $('#lleva').textContent = Math.max(0, Math.floor((Date.now() - A().ini) / 60000)) + ' min';
  if (!r || !$('#seg')) return;
  const q = (r.fin - Date.now()) / 1000, s = Math.ceil(q);
  if (q <= 0 && !r.avisado) {
    r.avisado = true; guardar();
    if (q > -5) pito();
    if (r.cardio) { cerrarCardio(r); return; }
  }
  if (q < -90) return pararReloj();
  $('#reloj').classList.toggle('listo', q <= 0);
  $('#seg').textContent = q <= 0 ? '¡Ya!' : s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s;
  $('#aro').setAttribute('stroke-dashoffset', LARGO * (1 - Math.max(0, Math.min(1, q / r.total))));
  $('#rt').textContent = r.cardio ? r.txt : q <= 0 ? '¡Dale! ' + r.txt.replace(/^s/, 'S') : 'Sigue: ' + r.txt;
}
setInterval(tic, 250);

/* ---------- Acciones del entreno ---------- */
function marcar() {
  const a = A(), it = act(), s = it.sets[a.s], x = info(it.id);
  if (s.k == null && x.tipo !== 'cuerpo' && x.tipo !== 'tiempo') { aviso('Pon primero el peso que vas a usar.'); $('#k')?.focus(); return; }
  despertarAudio();
  if (!a.ini) { a.ini = Date.now(); navigator.storage?.persist?.().catch(() => { }); }
  const era = a.s, primera = !s.ok; s.ok = Date.now();
  // Si cambiaste el peso, las series que faltan sin peso lo toman de esta.
  it.sets.forEach(o => { if (o.k == null) o.k = s.k; });
  if (!primera) { siguiente(); return pinta(); }
  const hay = siguiente();
  if (!hay) { S.reloj = null; pinta(); pintarReloj(); return cierre(); }
  const n = act(), txt = n === it ? `serie ${a.s + 1}, ${serieTxt(n.id, n.sets[a.s], true)}` : info(n.id).n;
  const seg = x.tipo === 'tiempo' ? 0 : descanso(it.id, era);
  if (seg) contar(seg, txt); else pararReloj();
  if (n !== it) scrollTo({ top: 0, behavior: 'smooth' });
  const sube = !a.ligera && s === mejorSerie(it.id, it.sets) && subida(it.id, it.sets.filter(q => q.ok), it.sets);
  if (sube) aviso(`¡Llegaste a ${num(s.r)}! Próxima vez: ${pesos(it.id, sube.p)}`, 5000); else aviso(uno(FRASES.serie), 1400);
  pinta(); pantalla();
}
function cerrarCardio(r) {
  const it = A()?.items.find(x => x.u === r.cardio); S.reloj = null;
  if (it) { const s = it.sets.find(s => !s.ok); if (s) s.ok = Date.now(); }
  guardar(); pintarReloj();
  if (A() && !siguiente()) { pinta(); cierre(); } else pinta();
}
function paso(que, dir) {
  const a = A(), it = act(), x = info(it.id), s = it.sets[a.s];
  if (que === 'r') s.r = Math.max(1, Math.min(200, s.r + dir));
  else s.k = Math.max(0, Math.round(((s.k ?? 0) + dir * (x.paso || 1)) * 100) / 100);
  guardar(); pinta();
}
// Baja o sube lo que falta de un ejercicio. En asistidas, más ayuda es más fácil.
function mover(it, dir, n = 1) {
  const x = info(it.id), signo = x.tipo === 'asist' ? -dir : dir;
  it.sets.forEach(s => { if (!s.ok && s.k != null && !(x.tipo === 'asist' && s.k === 0)) s.k = Math.max(0, Math.round((s.k + signo * n * x.paso) * 100) / 100); });
}
function ligera() {
  const a = A();
  if (a.ligera) return 'El día ya está en modo suave.';
  a.ligera = true;
  a.items.filter(pend).forEach(it => {
    const x = info(it.id), m = mejorSerie(it.id, it.sets), libres = it.sets.filter(s => !s.ok).length;
    if (m && x.paso) mover(it, -1, Math.max(1, Math.round(m.k * .1 / x.paso)));
    if (libres > 2) it.sets.pop();
  });
  siguiente(); return 'Listo: bajé cerca de 10 % los pesos y quité una serie por ejercicio. Tus pesos normales no cambian para la próxima.';
}
function ajustar(min) {
  const a = A(), antes = faltaMin(a.items); let fuera = [], cortas = false;
  while (faltaMin(a.items) > min) {
    const p = a.items.filter(it => pend(it) && it !== act());
    const quitables = p.filter(it => info(it.id).pri > 1);
    if (!quitables.length) break;
    const peor = Math.max(...quitables.map(it => info(it.id).pri)), x = quitables.filter(it => info(it.id).pri === peor).at(-1);
    x.salt = true; fuera.push(info(x.id).n);
  }
  while (faltaMin(a.items) > min) {
    const x = a.items.filter(pend).filter(it => it.sets.length > 2 && !it.sets.at(-1).ok && it.sets.filter(s => !s.ok).length > 1).sort((p, q) => q.sets.length - p.sets.length)[0];
    if (!x) break;
    x.sets.splice(x.sets.findIndex(s => !s.ok), 1); cortas = true; // conserva las series pesadas del final
  }
  while (faltaMin(a.items) > min) {
    const p = a.items.filter(it => pend(it) && it !== act()); if (!p.length) break;
    p.at(-1).salt = true; fuera.push(info(p.at(-1).id).n);
  }
  a.corta = true; siguiente();
  const queda = faltaMin(a.items);
  if (!fuera.length && !cortas) return `Te alcanza: lo que falta son unos ${antes} minutos.`;
  return `Quedó en unos ${queda} minutos.` + (fuera.length ? ` Salté: ${fuera.join(', ')}.` : '') + (cortas ? ' También quité algunas series.' : '') + ' Si te sobra tiempo, toca un ejercicio saltado para volver a hacerlo.';
}

/* ---------- Subir de peso ---------- */
// Pesos seguidos de las máquinas del gym. Fuera de esta lista se suma el paso del ejercicio.
const PINES = [40, 42.5, 45, 47, 49.5, 52, 54, 56.5, 59, 61, 63.5, 66, 68, 70.5, 73, 75];
function pesoSiguiente(id, k) {
  const x = info(id), n = PINES.indexOf(k);
  if (x.tipo === 'asist') return Math.max(0, k - x.paso);
  return x.tipo === 'peso' && x.paso === 2.5 && n >= 0 && n < PINES.length - 1 ? PINES[n + 1] : Math.round((k + x.paso) * 100) / 100;
}
// Si llegaste a la meta en la serie más pesada, cada serie toma el peso de la siguiente y la última sube:
// 40, 42.5, 45 pasa a 42.5, 45, 47. Las series sin ayuda o más livianas que van después no cambian.
function subida(id, hechas, p) {
  const x = info(id), m = mejorSerie(id, hechas), mp = mejorSerie(id, p);
  if (!m || !mp || !x.paso || m.r < x.tope || m.k !== mp.k || (x.tipo === 'asist' && m.k <= x.paso)) return null;
  const i = p.indexOf(mp), nueva = p.map(s => ({ ...s })), van = [...p.keys()].filter(j => j <= i && p[j].k != null && !(x.tipo === 'asist' && p[j].k === 0));
  van.forEach((j, n) => { nueva[j].k = n < van.length - 1 ? p[van[n + 1]].k : pesoSiguiente(id, mp.k); });
  nueva[i].r = x.vuelve || 8;
  return { i, de: m.k, r: m.r, a: nueva[i].k, p: nueva };
}
const pesos = (id, p) => p.filter(s => !(info(id).tipo === 'asist' && s.k === 0)).map(s => num(s.k)).join(' · ');

/* ---------- Terminar: guarda y calcula la próxima ---------- */
let subiendo = [];
function filaSube(s, n) {
  const p = S.plan[s.q];
  return `<b>${esc(info(s.id).n)}</b><small>Hoy: ${pesos(s.id, s.antes)}<br>Próxima: ${pesos(s.id, p)} ${UNI[info(s.id).tipo]}</small><span><input id="nk${n}" data-sube="${n}" inputmode="decimal" autocomplete="off" value="${num(p[s.i].k)}" aria-label="Peso nuevo de la serie más pesada"><button data-a="nosubir:${n}">No subir</button></span>`;
}
function terminar() {
  const a = A(); if (!hechas()) { S.actual = null; S.reloj = null; pinta(); return pintarReloj(); }
  const ultimo = Math.max(...a.items.flatMap(it => it.sets.map(s => s.ok)));
  const ses = { t: a.ini, dur: Math.max(1, Math.round((ultimo - a.ini) / 60000)), dia: a.dia, orig: esOrig(a.dia), ligera: a.ligera, ej: [], subidas: 0 };
  const suben = [];
  a.items.forEach(it => {
    const listas = it.sets.filter(s => s.ok); if (!listas.length) return;
    ses.ej.push({ id: base(it.id), n: info(it.id).n, s: listas.map(({ k, r }) => ({ k, r })) });
    if (a.ligera) return;
    const x = info(it.id), propio = delDia(a.dia).find(e => e.id === it.id)?.reps, viejo = plan(it.id);
    // La próxima vez arrancas con lo que hiciste hoy. Con el día recortado solo se guardan las subidas.
    const p = a.corta ? viejo.map(s => ({ ...s })) : it.sets.map((s, i) => s.ok ? { k: s.k, r: propio ? (viejo[i]?.r ?? s.r) : Math.max(viejo[i]?.r ?? 0, Math.min(s.r, x.tope)) } : viejo[i] ? { ...viejo[i] } : { k: s.k, r: s.r });
    const q = pk(it.id), sube = subida(it.id, listas, p);
    delete S.subio[q]; S.plan[q] = p;
    if (sube) {
      S.plan[q] = sube.p; S.subio[q] = { de: sube.de, a: sube.a, r: sube.r, i: sube.i }; ses.subidas++;
      suben.push({ q, id: it.id, i: sube.i, antes: p });
    }
  });
  const ganados = logros().map(l => l[2]);
  S.sesiones.push(ses); delete S.libres[clave(ses.t)]; S.actual = null; S.reloj = null; S.chat = []; guardar(); pantalla(); pintarReloj(); vista = 'avances'; subiendo = suben; pinta();
  const nuevos = logros().filter((l, i) => l[2] && !ganados[i]).map(l => l[1]);
  abrir(`<h2>${uno(FRASES.fin)}</h2><p>Día ${ses.dia}, ${DIAS[ses.dia].n}</p>
  <div class="cifras"><div><b>${ses.dur}</b>minutos</div><div><b>${ses.ej.reduce((n, e) => n + e.s.length, 0)}</b>series</div><div><b>${diasDistintos(enSemana(lunes(Date.now())))}/${S.perfil.meta}</b>esta semana</div></div>
  ${nuevos.length ? `<p><strong>Logro nuevo: ${esc(nuevos.join(', '))}</strong></p>` : ''}
  ${suben.length ? `<p><strong>¡Subes de peso!</strong> Así quedan para la próxima. Si tu máquina no tiene ese número, cámbialo aquí.</p><ul class="suben">${suben.map((s, n) => `<li id="su${n}">${filaSube(s, n)}</li>`).join('')}</ul>` : ''}
  <div class="fila"><button class="pri" data-a="cerrar">Ver mis avances</button></div>`, 'fiesta');
}
function cierre() {
  const f = A().items.filter(pend).length;
  abrir(`<h2>${f ? '¿Terminamos por hoy?' : 'Ya hiciste todo'}</h2><p>${f ? `Te ${f > 1 ? 'quedan' : 'queda'} ${f} ${f > 1 ? 'ejercicios' : 'ejercicio'}. Se guarda lo que ya marcaste.` : 'Guarda el entreno para sumar a tus avances.'}</p>
  <div class="fila"><button data-a="cerrar">Seguir aquí</button><button class="pri" data-a="guardar-fin">Terminar y guardar</button></div>`);
}

/* ---------- Dibujos ---------- */
// Barra completa: "por lado" es lo mismo a la izquierda y a la derecha.
function barraOlimpica(k) {
  const F = { 20: [96, 17, '#1557b0'], 10: [78, 14, '#1f7a3d'], 5: [60, 12, '#c9c9c5'], 2.5: [46, 10, '#c4122f'] };
  let q = k, x = 65; const ds = [];
  for (const d of [20, 10, 5, 2.5]) while (q >= d - .001 && ds.length < 8) { ds.push(d); q -= d; }
  const discos = ds.map(d => { const [h, w, c] = F[d], r = `<rect x="${x}" y="${50 - h / 2}" width="${w}" height="${h}" rx="3" fill="${c}"/><rect x="${x + w - 3}" y="${50 - h / 2}" width="3" height="${h}" rx="1.5" fill="#ffffff55"/>`; x += w + 2; return r; }).join('');
  const M = Math.max(170, x + 22), t = ds.length ? ds.map(num).join(' + ') + ' kg' : 'sin discos';
  const lado = `<rect x="57" y="36" width="8" height="28" rx="2" fill="#6d7077"/><rect x="65" y="44" width="${Math.max(62, x - 65 + 14)}" height="12" rx="2" fill="#a9acb2"/>${discos}`;
  return `<figure class="barraolimpica" role="img" aria-label="A la izquierda ${t} y a la derecha ${t}. En total, ${num(k * 2)} kg en discos."><svg viewBox="${-M} 0 ${M * 2} 100" aria-hidden="true"><rect x="-60" y="46" width="120" height="8" fill="#8d9097"/><g>${lado}</g><g transform="scale(-1,1)">${lado}</g></svg>
  <figcaption aria-hidden="true"><span>Izquierda<b>${t}</b></span><span>Total en discos<b>${num(k * 2)} kg</b></span><span>Derecha<b>${t}</b></span></figcaption>${q > .01 ? `<p class="dim">Faltan ${num(q)} kg por lado que no salen con los discos del gym.</p>` : ''}</figure>`;
}

// Alterna las dos posiciones del ejercicio.
function dibujo(id) {
  const d = DIBUJOS[id] || DIBUJOS[base(id)];
  return d ? `<div class="dibujo" role="img" aria-label="Dibujo: ${esc(info(id).n)}"><img src="dibujos/${d}-1.webp" alt=""><img src="dibujos/${d}-2.webp" alt=""></div>` : '';
}

/* ---------- Vistas ---------- */
let vista = ['entreno', 'ayuda', 'avances', 'perfil'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'entreno', ejGraf = '';
const SECC = [['entreno', 'Entreno', 'M3 9v6M6.5 6v12M17.5 6v12M21 9v6M6.5 12h11'], ['ayuda', 'Ayuda', 'M4 5h16v11H10l-5 4v-4H4zM9 10.5h6'], ['avances', 'Avances', 'M4 19h16M5 15l5-5 4 3 6-7'], ['perfil', 'Perfil', 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20c1-4 4-5 7.5-5s6.500 1 7.500 5']];

function vEntreno() {
  if (!A()) empezarDia(toca());
  const a = A(), it = act(), x = info(it.id), s = it.sets[a.s] || it.sets[0], h = hechas(), tot = a.items.reduce((n, i) => n + (i.salt ? i.sets.filter(s => s.ok).length : i.sets.length), 0);
  const sem = new Set(enSemana(lunes(Date.now())).map(s => s.dia)), ant = [...S.sesiones].reverse().map(q => q.ej.find(e => e.id === base(it.id))).find(Boolean), su = S.subio[pk(it.id)];
  const pesa = !['cuerpo', 'tiempo'].includes(x.tipo), libre = x.tipo === 'asist' && s.k === 0;
  const campo = (id, et, v, q) => `<div class="num"><span>${et}</span><div><button data-a="paso:${q}:-1" aria-label="Bajar ${et}" id="${id}-">−</button><input id="${id}" inputmode="decimal" autocomplete="off" value="${v == null ? '' : num(v)}" placeholder="¿kg?" aria-label="${et}"><button data-a="paso:${q}:1" aria-label="Subir ${et}" id="${id}+">+</button></div></div>`;
  return `<header class="top"><div><div class="ent"><h1>Día ${a.dia}</h1><small>${a.ini ? `<span id="lleva"></span>` : `unos ${faltaMin(a.items)} min`}</small></div>
  <p>${DIAS[a.dia].n}${a.ligera ? ', modo suave' : ''}. ${a.ini ? `${h} de ${tot} series` : FRASES.inicio[new Date().getDate() % FRASES.inicio.length]}</p>
  <div class="dias" role="group" aria-label="Elegir día">${[1, 2, 3, 4, 5, 6].map(d => `<button id="d${d}" data-a="dia:${d}" aria-pressed="${d === a.dia}" style="--c:${COLOR[d]}" class="${sem.has(d) ? 'hecho' : ''}" aria-label="Día ${d}, ${DIAS[d].n}${sem.has(d) ? ', hecho esta semana' : ''}">${d}</button>`).join('')}</div>
  <div class="cual" role="group" aria-label="Qué rutina hacer"><button id="va" data-a="version:a" aria-pressed="${!esOrig(a.dia)}">Ajustada</button><button id="vo" data-a="version:o" aria-pressed="${esOrig(a.dia)}">Mi original</button></div>
  <div class="barra"><i style="width:${tot ? h / tot * 100 : 0}%"></i></div></div></header>
  <div class="cuerpo dos"><section class="act">${!h && !sesDe(hoy0()).length && !planDe(hoy0()).n ? `<p class="nota" style="margin:0 0 16px">${planDe(hoy0()).mio ? 'Hoy marcaste descanso.' : 'Llevas 6 días seguidos: hoy toca descansar.'} Si entrenas igual, queda guardado normal.</p>` : ''}<h2>${esc(x.n)}</h2>${dibujo(it.id)}
  ${su && !it.sets.some(q => q.ok) ? `<p class="nota">Subiste: la vez pasada hiciste ${num(su.r)} con ${num(su.de)}. Hoy vas por ${num(su.a)} kg.</p>` : ''}
  ${it.salt ? '<p class="nota">Saltado por hoy.</p><button class="hecha pri" data-a="volver" style="margin-top:12px">Sí lo voy a hacer</button>' : `
  <div class="marca" ${pesa ? '' : 'style="grid-template-columns:1fr"'}>${pesa ? campo('k', UNI[x.tipo].replace(/^\w/, c => c.toUpperCase()), s.k, 'k') : ''}${campo('r', x.tipo === 'tiempo' ? 'Minutos' : 'Repeticiones', s.r, 'r')}</div>
  ${x.tipo === 'tiempo' && !s.ok ? `<button class="hecha pri" id="hecha" data-a="cardio">Empezar ${s.r} min</button><button class="txt" data-a="hecha">Ya la hice, marcar</button>` : `<button class="hecha pri" id="hecha" data-a="hecha">${s.ok ? 'Guardar cambio' : `Serie ${a.s + 1} hecha`}</button>`}
  ${libre ? '<p class="dim" style="margin-top:8px">0 kg de ayuda: esta va sin máquina.</p>' : ''}`}
  ${x.tipo === 'lado' && s.k != null ? barraOlimpica(s.k) : ''}
  <ol class="series">${it.sets.map((q, i) => `<li class="${q.ok ? 'si' : ''} ${i === a.s && !it.salt ? 'hoy' : ''}"><button id="s${i}" data-a="serie:${i}" aria-label="Serie ${i + 1}: ${serieTxt(it.id, q)}${q.ok ? ', hecha' : ''}"><span class="ok">${CHULO}</span><span>${serieTxt(it.id, q)}</span><small>${ant?.s[i] ? 'antes ' + (pesa ? num(ant.s[i].k) + '×' : '') + ant.s[i].r : ''}</small></button></li>`).join('')}</ol>
  <p class="tip">${esc(x.tip)}</p>
  <div class="fila acc"><button data-a="ocupada">Máquina ocupada</button><button data-a="ver:ayuda">Me pasó algo</button><button data-a="mas-ej">Más opciones</button></div></section>
  <section><h2>Rutina de hoy</h2><ol class="lista">${a.items.map((q, i) => { const n = q.sets.filter(s => s.ok).length; return `<li class="${pend(q) || q.salt ? '' : 'si'} ${q.salt ? 'salt' : ''}"><button id="i${i}" data-a="ir:${i}" ${i === a.i ? 'aria-current="true"' : ''}><span class="ok">${CHULO}</span><b>${esc(info(q.id).n)}</b><small>${q.salt ? 'saltado' : n + '/' + q.sets.length}</small></button></li>`; }).join('')}</ol>
  <div class="fila acc">${esOrig(a.dia) ? '' : '<button data-a="editar">Editar este día</button>'}${h ? '<button class="pri" data-a="terminar">Terminar entreno</button>' : '<button data-a="libre-hoy">Hoy descanso</button>'}</div></section></div>`;
}

const CASOS = ['Máquina ocupada', 'Tengo poco tiempo', 'Estoy cansado', 'Me duele algo', 'Muy pesado', 'Muy fácil', 'Falté un día', 'Motívame'];
function vAyuda() {
  const it = A() && act();
  return `<header class="top"><div><h1>¿Qué pasó?</h1><p>${it ? `Vas en ${esc(info(it.id).n)}.` : 'Escríbelo y lo acomodamos.'}</p></div></header>
  <div class="cuerpo dos"><section style="display:grid;gap:16px"><form id="preg"><input id="q" autocomplete="off" maxlength="400" placeholder="La máquina está llena" aria-label="Escribe qué pasó"><button class="pri" id="env">Enviar</button></form>
  <div class="fila casos">${CASOS.map(c => `<button data-a="decir:${c}">${c}</button>`).join('')}</div>
  <div class="chat" aria-live="polite">${[...S.chat].map((m, i) => ({ m, i })).reverse().map(({ m, i }) => m.yo ? `<p class="yo">${esc(m.t)}</p>` : `<div class="app"><p>${esc(m.t)}</p>${m.b?.length && i === S.chat.length - 1 ? `<div class="fila">${m.b.map((b, j) => `<button data-a="chat:${j}">${esc(b.t)}</button>`).join('')}</div>` : ''}</div>`).join('')}</div></section>
  <section><h2>Pregúntale a Claude</h2><p style="margin:8px 0 14px">Para dudas más largas. La app arma tu pregunta con la rutina de hoy, el ejercicio en el que vas y tus últimos pesos, y abre Claude para que te responda.</p><button class="pri" data-a="claude">Preguntarle a Claude</button>
  <p class="dim" style="margin-top:16px">La ayuda de esta pantalla no es una inteligencia artificial: reconoce lo que escribes y hace ajustes ya preparados. Funciona sin internet y no reemplaza a un médico.</p></section></div>`;
}

const conHist = () => [...new Set(S.sesiones.flatMap(s => s.ej.map(e => e.id)))].filter(id => info(id).tipo !== 'tiempo');
function vAvances() {
  const l0 = lunes(Date.now()), ids = conHist(); if (!ids.includes(ejGraf)) ejGraf = S.sesiones.at(-1)?.ej.map(e => e.id).find(id => ids.includes(id)) || '';
  const sem = Array.from({ length: 8 }, (_, i) => mas(l0, -7 * i)), subidas = S.sesiones.reduce((a, s) => a + (s.subidas || 0), 0);
  return `<header class="top"><div><h1>Tus avances</h1><div class="cifras"><div><b>${S.sesiones.length}</b><span>entrenos</span></div><div><b>${racha()}</b><span>semanas seguidas</span></div><div><b>${subidas}</b><span>subidas de peso</span></div></div></div></header>${vCalendario()}
  ${S.sesiones.length ? `<div class="cuerpo dos"><section style="display:grid;gap:30px"><div><h2>Peso por ejercicio</h2><select id="ejg" aria-label="Ejercicio" style="margin-top:12px">${ids.map(id => `<option value="${esc(id)}" ${id === ejGraf ? 'selected' : ''}>${esc(info(id).n)}</option>`).join('')}</select><div class="graf" id="graf"></div></div>
  <div><h2>Días por semana</h2><div class="sem">${sem.map((l, i) => { const n = diasDistintos(enSemana(l)); return `<div><span>${i ? fecha(l) : 'Esta'}</span><i aria-hidden="true">${Array.from({ length: S.perfil.meta }, (_, j) => `<u class="${j < n ? 'x' : ''}"></u>`).join('')}</i><b>${n}</b></div>`; }).join('')}</div></div></section>
  <section><h2>Historial</h2>${[...S.sesiones].reverse().slice(0, 60).map(s => `<details><summary>${fecha(s.t, { weekday: 'short', day: 'numeric', month: 'short' })}, Día ${s.dia}${s.orig ? ' original' : ''}${s.dur ? `, ${s.dur} min` : ''}${s.de ? `, de ${esc(s.de)}` : ''}${s.ligera ? ', suave' : ''}</summary><ul>${s.ej.map(e => `<li><strong>${esc(e.n)}</strong>: ${e.s.map(q => serieTxt(e.id, q, true)).join(', ')}</li>`).join('')}</ul><button class="txt" data-a="borrar:${s.t}">Borrar este entreno</button></details>`).join('')}</section></div>`
      : `<div class="cuerpo"><section><h2>Aquí se va a ver tu progreso</h2><p style="margin:10px 0 18px;max-width:60ch">Cuando termines tu primer entreno aparecen tus pesos por ejercicio, los días que fuiste cada semana y el historial completo.</p><button class="pri" data-a="ver:entreno">Ir a entrenar</button></section></div>`}`;
}
function grafica(caja, pts, uni) {
  if (!caja) return;
  const W = caja.clientWidth, H = 220, L = 44, R = 26, T = 28, B = 30;
  if (!pts.length || !W) { caja.innerHTML = ''; return; }
  let lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)); const m = Math.max((hi - lo) * .2, hi * .04, 1); lo = Math.max(0, lo - m); hi += m;
  const X = i => pts.length === 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (pts.length - 1), Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo)), u = pts.length - 1, f = p => fecha(p.t);
  caja.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(pts.map(p => `${f(p)}: ${num(p.v)} ${uni}`).join('; '))}">${[0, .5, 1].map(q => { const v = lo + (hi - lo) * q; return `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${num(Math.round(v * 10) / 10)}</text>`; }).join('')}
  <path d="${pts.map((p, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(p.v)).join('')}" fill="none" stroke="var(--red)" stroke-width="2.5" stroke-linejoin="round"/>${(pts.length < 25 ? pts : [pts[u]]).map(p => `<circle cx="${X(pts.indexOf(p))}" cy="${Y(p.v)}" r="5" fill="var(--red)" stroke="var(--bg)" stroke-width="2"/>`).join('')}
  <text class="v" x="${Math.min(X(u) + 6, W - 2)}" y="${Y(pts[u].v) - 12}" text-anchor="${pts.length === 1 ? 'middle' : 'end'}">${num(pts[u].v)} ${uni}</text><text x="${pts.length === 1 ? X(0) : L}" y="${H - 6}" text-anchor="${pts.length === 1 ? 'middle' : 'start'}">${f(pts[0])}</text>${pts.length > 1 ? `<text x="${W - R}" y="${H - 6}" text-anchor="end">${f(pts[u])}</text>` : ''}</svg><div class="globo" hidden></div>`;
  const g = caja.querySelector('.globo');
  caja.onpointermove = caja.onpointerdown = e => { const x = e.clientX - caja.getBoundingClientRect().left, i = pts.length === 1 ? 0 : Math.max(0, Math.min(u, Math.round((x - L) / (W - L - R) * u))), p = pts[i]; g.hidden = false; g.textContent = `${f(p)}: ${num(p.v)} ${uni}${p.r ? ' × ' + p.r : ''}`; g.style.left = Math.max(0, Math.min(W - g.offsetWidth, X(i) - g.offsetWidth / 2)) + 'px'; g.style.top = (Y(p.v) > 80 ? Y(p.v) - 52 : Y(p.v) + 16) + 'px'; };
  caja.onpointerleave = () => { g.hidden = true; };
}
function graficas() {
  if (vista === 'avances' && ejGraf) {
    const cu = info(ejGraf).tipo === 'cuerpo';
    grafica($('#graf'), S.sesiones.filter(s => !s.ligera).map(s => { const e = s.ej.find(e => e.id === ejGraf); if (!e) return; const m = cu ? { r: 0, k: Math.max(...e.s.map(q => q.r)) } : mejorSerie(ejGraf, e.s); return m && { t: s.t, v: m.k, r: m.r }; }).filter(Boolean).slice(-40), cu ? 'reps' : info(ejGraf).tipo === 'asist' ? 'kg de ayuda' : 'kg');
  }
  if (vista === 'perfil') grafica($('#grafp'), S.perfil.medidas.filter(m => m.kg).map(m => ({ t: m.t, v: m.kg })), 'kg');
}
addEventListener('resize', graficas);

function vLogros() {
  const l = logros(), van = l.filter(x => x[2]).length;
  return `<div><h2>Logros</h2><p class="dim" style="margin-top:4px">Llevas ${van} de ${l.length}.</p><div class="logros">${l.map((x, i) => `<div class="${x[2] ? 'g' : ''} ${i % 4 === 2 ? 'y' : ''}" style="--c:${DISCOS[i % 4]}"><i aria-hidden="true">${x[0]}</i>${x[1]}${x[2] ? '' : `<span class="dim"><br>${x[4] > 1 ? `vas ${num(x[3])} de ${x[4]}` : 'falta'}</span>`}</div>`).join('')}</div></div>`;
}
function vPerfil() {
  const p = S.perfil, m = p.medidas.at(-1), pr = p.medidas.find(x => x.kg), ul = [...p.medidas].reverse().find(x => x.kg), dif = pr && ul && pr !== ul ? ul.kg - pr.kg : null;
  return `<header class="top"><div><h1>${p.nombre ? esc(p.nombre) : 'Tu perfil'}</h1><p>Meta: ganar músculo y marcar el abdomen, sin afán.</p>
  <div class="cifras"><div><b>${ul ? num(ul.kg) : '–'}</b><span>kg de peso</span></div><div><b>${dif == null ? '–' : (dif > 0 ? '+' : dif < 0 ? '−' : '') + num(Math.abs(dif))}</b><span>kg desde que empezaste</span></div><div><b>${diasDistintos(enSemana(lunes(Date.now())))}/${p.meta}</b><span>días esta semana</span></div></div></div></header>
  <div class="cuerpo dos"><section style="display:grid;gap:32px"><div><h2>Cómo vas</h2><p class="dim" style="margin-top:6px">Pésate una vez por semana, en ayunas. Subir entre 0,2 y 0,4 kg por semana es buen ritmo para ganar músculo sin llenarte de grasa.</p>
  <form id="fmed"><div class="campos"><label>Peso (kg)<input id="mkg" inputmode="decimal" autocomplete="off"></label><label>Cintura (cm)<input id="mcm" inputmode="decimal" autocomplete="off"></label></div><button class="pri" style="margin-top:12px;width:100%">Guardar medida de hoy</button></form>
  <div class="graf" id="grafp"></div>${m ? `<details><summary>Medidas guardadas (${p.medidas.length})</summary><ul>${[...p.medidas].reverse().map(x => `<li>${fecha(x.t, { day: 'numeric', month: 'short', year: 'numeric' })}: ${[x.kg && num(x.kg) + ' kg', x.cm && 'cintura ' + num(x.cm) + ' cm'].filter(Boolean).join(', ')} <button class="txt" data-a="bmed:${x.t}">Borrar</button></li>`).join('')}</ul></details>` : ''}</div>
  ${vLogros()}</section>
  <section style="display:grid;gap:32px"><div><h2>Tus datos</h2><div class="campos"><label>Cómo te digo<input id="pnombre" maxlength="24" autocomplete="off" value="${esc(p.nombre)}"></label><label>Altura (m)<input id="paltura" inputmode="decimal" autocomplete="off" value="${esc(p.altura)}"></label><label>Días por semana<select id="pmeta">${[2, 3, 4, 5, 6].map(n => `<option ${n === p.meta ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div></div>
  <div><h2>Ajustes</h2>${[['sonido', 'Sonido al terminar el descanso'], ['vibrar', 'Vibrar (en iPhone no funciona)'], ['pantalla', 'Pantalla encendida mientras entreno']].map(([k, t]) => `<label class="sw"><input type="checkbox" id="aj-${k}" ${S.ajustes[k] ? 'checked' : ''}>${t}</label>`).join('')}<button class="txt" data-a="probar">Probar el sonido</button></div>
  <div><h2>Copia de seguridad</h2><p style="margin:6px 0 12px">${N.url ? 'Tu historial vive en este celular y se copia solo en tu Google.' : 'Todo se guarda solo en este celular y navegador. Si borras los datos del navegador se pierde, así que saca una copia.'}${S.copia ? ` Última: ${fecha(S.copia)}.` : ''}</p>${vNube()}<div class="fila" style="margin-top:16px"><button data-a="exportar">Sacar copia</button><button data-a="importar">Recuperar o importar</button></div><button class="txt" data-a="reiniciar">Borrar todo y empezar de cero</button></div>
  ${APK ? '' : `<div><h2>Ponla como app</h2><p style="margin-top:6px"><strong>Android (Chrome):</strong> menú de tres puntos, luego Agregar a la pantalla principal.<br><strong>iPhone (Safari):</strong> botón Compartir, luego Agregar a inicio.</p></div>`}<p class="dim">Dibujos de los ejercicios: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>, recortados y sin fondo.</p></section></div>`;
}

function pinta() {
  const foco = document.activeElement?.id;
  if (vista === 'entreno' && !A()) empezarDia(toca());
  // En Entreno toda la pantalla toma el color del día.
  const color = vista === 'entreno' ? COLOR[A().dia] : COLOR[2];
  document.documentElement.style.setProperty('--red', color); $('meta[name=theme-color]').content = color;
  APK?.color(color);
  $('#nav').innerHTML = SECC.map(([id, n, p]) => `<button data-a="ver:${id}" ${id === vista ? 'aria-current="page"' : ''}>${icono(p)}${n}</button>`).join('');
  $('#vista').innerHTML = { entreno: vEntreno, ayuda: vAyuda, avances: vAvances, perfil: vPerfil }[vista]();
  if (foco) document.getElementById(foco)?.focus({ preventScroll: true });
  graficas(); tic(); guardar();
}
function ver(v) { if (v !== vista) { mesCal = 0; diaCal = 0; } vista = v; pinta(); scrollTo(0, 0); try { history.replaceState(null, '', '#' + v); } catch { } }

/* ---------- Avisos y ventanas ---------- */
let tAviso;
function aviso(t, ms = 3500, deshacer) {
  $('#aviso').innerHTML = `<div>${esc(t)}${deshacer ? '<button id="desh">Deshacer</button>' : ''}</div>`;
  if (deshacer) $('#desh').onclick = () => { deshacer(); $('#aviso').innerHTML = ''; pinta(); };
  clearTimeout(tAviso); tAviso = setTimeout(() => { $('#aviso').innerHTML = ''; }, deshacer ? 7000 : ms);
}
function abrir(html, clase = '') { const m = $('#modal'); m.className = clase; m.innerHTML = html.replace('<h2>', '<h2 tabindex="-1" autofocus>'); if (!m.open) m.showModal(); m.scrollTop = 0; }
const cerrar = () => $('#modal').open && $('#modal').close();

/* ---------- Ayuda ---------- */
function contexto() {
  if (!A()) empezarDia(toca());
  return { items: A().items.map(i => ({ ...i, pend: pend(i) })), item: { ...act(), pend: pend(act()) }, info, base, descanso, falta: faltaMin(A().items), toca: toca(), frase: () => uno(FRASES.inicio) + ' ' + (S.sesiones.length ? `Ya llevas ${S.sesiones.length} entrenos guardados.` : 'Hoy arranca tu historial.') };
}
let ultima = '';
function decir(t) { t = t.trim(); if (!t) return; ultima = t; S.chat.push({ yo: 1, t }); S.chat.push(responder(t, contexto())); S.chat = S.chat.slice(-30); pinta(); }
const dice = t => { S.chat.push({ t, b: [] }); pinta(); };
function resumen(pregunta) {
  const a = A(), ses = S.sesiones.slice(-6);
  return [pregunta || 'Tengo una duda con mi rutina de gimnasio:', '', 'Mi meta es ganar masa muscular y marcar abdomen. Respóndeme corto y en español.',
    a ? `Hoy: Día ${a.dia}, ${DIAS[a.dia].n}. Voy en: ${info(act().id).n}.` : '',
    ...(a ? a.items.map(i => `- ${info(i.id).n}${i.salt ? ' (saltado)' : ''}: ${i.sets.map(s => serieTxt(i.id, s, true) + (s.ok ? ' ✓' : '')).join(', ')}`) : []),
    ses.length ? '\nÚltimos entrenos:' : '', ...ses.map(s => `- ${fecha(s.t)}, Día ${s.dia}, ${s.dur} min: ${s.ej.map(e => { const m = mejorSerie(e.id, e.s) || e.s[0]; return e.n + ' ' + serieTxt(e.id, m, true); }).join('; ')}`)].filter((l, i) => l || i === 1).join('\n');
}
async function copiar(t) { if (APK) { APK.copiar(t); return true; } try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
function preguntarClaude() {
  const t = resumen(ultima);
  abrir(`<h2>Preguntarle a Claude</h2><label>Tu pregunta con la rutina incluida<textarea id="tclaude" rows="9" style="margin-top:6px;font-weight:400">${esc(t)}</textarea></label><p class="dim" style="margin-top:8px">Al tocar el botón se copia y se abre Claude. Si no aparece escrita, mantén el dedo en el chat y pega.</p>
  <div class="fila"><button data-a="cerrar">Cerrar</button><a id="irclaude" class="btn" target="_blank" rel="noopener" href="https://claude.ai/new" style="flex:1 1 150px;display:grid;place-items:center;min-height:46px;border-radius:8px;background:var(--red);color:#fff;font-weight:600;text-decoration:none">Copiar y abrir</a></div>`);
  $('#irclaude').onclick = e => { const v = $('#tclaude').value; copiar(v); e.currentTarget.href = 'https://claude.ai/new?q=' + encodeURIComponent(v.slice(0, 3500)); };
}

/* ---------- Editar un día ---------- */
function editar() {
  const d = A().dia, l = delDia(d);
  abrir(`<h2>Editar Día ${d}</h2><p class="dim">Este cambio queda para siempre, no solo hoy.</p><ul class="edita">${l.map((e, i) => `<li><span>${esc(info(e.id).n)}</span><button data-a="ed:${i}:-1" aria-label="Subir" ${i ? '' : 'disabled'}>↑</button><button data-a="ed:${i}:1" aria-label="Bajar" ${i < l.length - 1 ? '' : 'disabled'}>↓</button><button data-a="ed:${i}:0" aria-label="Quitar" ${l.length > 1 ? '' : 'disabled'}>×</button></li>`).join('')}</ul>
  <label>Agregar ejercicio<select id="agr" style="margin-top:5px"><option value="">Elige uno</option>${[...Object.keys(EJ).filter(id => !EJ[id].como), ...Object.keys(S.propios)].filter(id => !l.some(e => e.id === id)).map(id => `<option value="${esc(id)}">${esc(info(id).n)}</option>`).join('')}</select></label>
  <details><summary>Crear uno nuevo</summary><div class="campos" style="margin-top:0"><label>Nombre<input id="nn" maxlength="50" autocomplete="off"></label><label>Tipo<select id="nt"><option value="peso">Máquina o polea</option><option value="lado">Discos por lado</option><option value="mano">Mancuernas</option><option value="cuerpo">Sin peso</option></select></label><label>Series<input id="ns" inputmode="numeric" value="3"></label><label>Descanso (s)<input id="nd" inputmode="numeric" value="90"></label></div><button data-a="crear" style="margin:12px 0">Crear y agregar</button></details>
  <div class="fila">${S.dias[d] ? '<button data-a="original">Deshacer mis cambios</button>' : ''}<button class="pri" data-a="cerrar">Listo</button></div>`);
}
function cambiarDia(l) {
  const a = A(); S.dias[a.dia] = l; const cur = act();
  // Conserva lo que ya marcaste hoy y sigue el orden nuevo.
  const usados = new Set(), nuevos = l.map(e => { const v = a.items.find(i => i.id === e.id && !usados.has(i.u)); if (v) usados.add(v.u); return v || item(e.id, e.reps); });
  a.items = [...nuevos, ...a.items.filter(i => !usados.has(i.u) && i.sets.some(s => s.ok))];
  a.i = Math.max(0, a.items.findIndex(i => i.u === cur.u)); siguiente(); pinta(); editar();
}
function masOpciones() {
  const it = act();
  abrir(`<h2>${esc(info(it.id).n)}</h2><div class="col"><button data-a="set:1">Agregar una serie</button><button data-a="set:-1">Quitar la última serie</button><button data-a="despues:${it.u}">Dejarlo para el final</button><button data-a="saltar:${it.u}">Saltarlo por hoy</button>${it.sets.some(s => s.ok) ? '<button data-a="desmarcar">Desmarcar la última serie hecha</button>' : ''}</div>
  <label style="margin-top:18px">Descanso entre series (segundos)<input id="dsc" inputmode="numeric" value="${descanso(it.id, A().s)}" style="margin-top:5px"></label><div class="fila"><button class="pri" data-a="cerrar">Listo</button></div>`);
}

/* ---------- Todas las acciones ---------- */
const porU = u => A().items.findIndex(i => i.u === u);
const ACC = {
  ver: v => ver(v), cerrar, hecha: marcar, paso: (q, d) => paso(q, +d), 'mas-ej': masOpciones, editar, terminar: cierre, claude: preguntarClaude,
  'guardar-fin': () => { cerrar(); terminar(); },
  serie: i => { A().s = +i; pinta(); }, ir: i => { const a = A(); a.i = +i; a.s = Math.max(0, act().sets.findIndex(s => !s.ok)); pinta(); scrollTo({ top: 0, behavior: 'smooth' }); },
  dia: d => {
    if (+d === A()?.dia) return vista !== 'entreno' && ver('entreno');
    if (A() && hechas()) return abrir(`<h2>Tienes el Día ${A().dia} a medias</h2><p>Llevas ${hechas()} series marcadas. ¿Qué hacemos con ellas?</p><div class="col"><button class="pri" data-a="cerrar">Seguir con el Día ${A().dia}</button><button data-a="guardar-fin">Guardarlo y terminar</button><button data-a="descartar:${d}">Borrarlas y pasar al Día ${d}</button></div>`);
    empezarDia(+d); pintarReloj(); ver('entreno');
  },
  version: v => {
    const d = A().dia; if ((v === 'o') === esOrig(d)) return;
    if (hechas()) return abrir(`<h2>Ya marcaste series</h2><p>Llevas ${hechas()} series del Día ${d}. Si cambias de rutina ahora, se borran esas marcas.</p><div class="col"><button class="pri" data-a="cerrar">Seguir como voy</button><button data-a="guardar-fin">Guardar y terminar</button><button data-a="descartar:${d}${v}">Borrar las marcas y cambiar</button></div>`);
    S.cual[d] = v; empezarDia(d); pintarReloj(); ver('entreno');
  },
  descartar: x => { const d = x[0]; if (x[1]) S.cual[d] = x[1]; cerrar(); empezarDia(+d); pintarReloj(); ver('entreno'); },
  grande: () => { $('#reloj').classList.toggle('grande'); },
  reloj: n => { const r = S.reloj; if (!r) return; r.fin = Math.max(Date.now(), r.fin) + n * 1000; r.total = Math.max(r.total, Math.ceil((r.fin - Date.now()) / 1000)); r.avisado = r.fin <= Date.now(); if (r.cardio && r.avisado) return cerrarCardio(r); guardar(); tic(); },
  'reloj-fin': pararReloj, 'cardio-fin': () => S.reloj && cerrarCardio(S.reloj),
  cardio: () => { despertarAudio(); const a = A(), it = act(); if (!a.ini) a.ini = Date.now(); contar(it.sets[a.s].r * 60, info(it.id).n, { cardio: it.u }); pinta(); pantalla(); },
  volver: () => { act().salt = false; siguiente(); pinta(); },
  ocupada: () => { ver('ayuda'); decir('Máquina ocupada'); },
  decir: t => decir(t),
  chat: j => { const b = S.chat.at(-1)?.b?.[+j]; if (b) hacer(b.a); },
  motivar: () => dice(uno(FRASES.inicio)),
  // Acciones que propone la ayuda
  cambiar: v => { const [u, id] = v.split('>'), i = porU(u); if (i < 0) return; const v0 = A().items[i], n = info(v0.id).n; if (v0.sets.some(s => s.ok)) { v0.sets = v0.sets.filter(s => s.ok); A().items.splice(i + 1, 0, item(id)); A().i = i + 1; } else { A().items[i] = item(id); A().i = i; } A().corta = A().corta || v0.sets.some(s => s.ok); siguiente(); S.chat.push({ t: `Cambié ${n} por ${info(id).n}, solo por hoy.`, b: [] }); ver('entreno'); aviso(`Hoy va ${info(id).n}`); },
  despues: u => { cerrar(); const a = A(), i = porU(u), cur = act(); if (i < 0) return; const [x] = a.items.splice(i, 1); a.items.push(x); if (cur === x) { const j = a.items.findIndex(pend); a.i = j < 0 ? 0 : j; siguiente(); } else a.i = a.items.indexOf(cur); ver('entreno'); aviso(`${info(x.id).n} quedó de último`); },
  saltar: u => { cerrar(); const i = porU(u); if (i < 0) return; const x = A().items[i]; x.salt = true; siguiente(); ver('entreno'); aviso('Saltado por hoy', 0, () => { x.salt = false; }); },
  zona: z => { const l = A().items.filter(i => pend(i) && info(i.id).z.includes(z)); l.forEach(i => { i.salt = true; }); const hay = siguiente(); dice(`Salté ${l.length} por hoy. ${hay ? `Sigue ${info(act().id).n}.` : 'No queda nada seguro para hoy: termina el entreno y descansa.'}`); },
  ligera: () => dice(ligera()), tiempo: m => dice(ajustar(+m)),
  bajar: () => { mover(act(), -1); dice(`Bajé un paso lo que falta de ${info(act().id).n}.`); }, subir: () => { mover(act(), 1); dice(`Subí un paso lo que falta de ${info(act().id).n}. ¡Con toda!`); },
  mas: n => { if (S.reloj && !S.reloj.cardio) ACC.reloj(+n); else { despertarAudio(); contar(+n, info(act().id).n); } dice(`Van ${n} segundos más. Respira.`); },
  // Edición
  libre: t => { const k = clave(+t); if (S.libres[k]) delete S.libres[k]; else S.libres[k] = 1; pinta(); aviso(S.libres[k] ? 'Descanso marcado. El ciclo sigue al otro día.' : 'Descanso quitado'); },
  'libre-hoy': () => { const k = clave(Date.now()); S.libres[k] = 1; ver('avances'); aviso('Hoy descansas. El ciclo sigue mañana.'); },
  mes: n => { mesCal = Math.max(-24, Math.min(12, mesCal + +n)); diaCal = 0; pinta(); }, fecha: t => { diaCal = +t; pinta(); },
  nosubir: n => { const s = subiendo[+n]; S.plan[s.q] = s.antes; delete S.subio[s.q]; const u = S.sesiones.at(-1); if (u?.subidas) u.subidas--; $('#su' + n).innerHTML = `<b>${esc(info(s.id).n)}</b><small>Se queda en ${pesos(s.id, s.antes)}.</small>`; guardar(); },
  set: d => { const it = act(); if (+d > 0) { const u = it.sets.at(-1); it.sets.push({ k: u.k, r: u.r, ok: 0 }); } else { if (it.sets.length < 2) return aviso('Tiene que quedar al menos una serie.'); if (it.sets.at(-1).ok) return aviso('Esa serie ya está hecha. Desmárcala primero.'); it.sets.pop(); } S.plan[pk(it.id)] = it.sets.map((s, i) => ({ k: plan(it.id)[i]?.k ?? s.k, r: plan(it.id)[i]?.r ?? s.r })); siguiente(); cerrar(); pinta(); },
  desmarcar: () => { const it = act(), i = it.sets.reduce((m, s, j) => s.ok > (it.sets[m]?.ok || 0) ? j : m, 0); it.sets[i].ok = 0; A().s = i; pararReloj(); cerrar(); pinta(); },
  ed: (i, q) => { i = +i; q = +q; const l = delDia(A().dia).map(e => ({ ...e })); if (!q) l.splice(i, 1); else [l[i], l[i + q]] = [l[i + q], l[i]]; cambiarDia(l); },
  original: () => { const d = A().dia, l = lista(DIAS[d].e); cambiarDia(l); delete S.dias[d]; guardar(); editar(); },
  crear: () => { const n = $('#nn').value.trim(); if (!n) return $('#nn').focus(); const id = 'x' + Date.now().toString(36), t = $('#nt').value, c = Math.max(1, Math.min(10, leer($('#ns').value) || 3)); S.propios[id] = { n, tipo: t, s: Array.from({ length: Math.round(c) }, () => [t === 'cuerpo' ? 0 : null, 10]), d: leer($('#nd').value) || 90, paso: t === 'cuerpo' ? 0 : t === 'mano' ? 2 : 2.5, tope: 10, pri: 2, z: [], alt: [], pal: [llano(n)], tip: '' }; cambiarDia([...delDia(A().dia), { id }]); },
  borrar: t => { const i = S.sesiones.findIndex(s => s.t === +t); if (i < 0) return; const [x] = S.sesiones.splice(i, 1); pinta(); aviso('Entreno borrado', 0, () => S.sesiones.splice(i, 0, x)); },
  bmed: t => { const l = S.perfil.medidas, i = l.findIndex(m => m.t === +t); if (i < 0) return; const [x] = l.splice(i, 1); pinta(); aviso('Medida borrada', 0, () => l.splice(i, 0, x)); },
  probar: () => { despertarAudio(); setTimeout(pito, 80); },
  exportar: () => { const t = JSON.stringify(S); abrir(`<h2>Sacar copia</h2><p>Guarda este archivo en Drive, iCloud o mándatelo por WhatsApp.</p><div class="fila"><button data-a="copiar-copia">Copiar como texto</button>${self === top && !APK ? '<button class="pri" data-a="bajar-copia">Descargar archivo</button>' : ''}</div><textarea id="tcopia" rows="4" readonly aria-label="Copia en texto" style="margin-top:14px;font-size:16px">${esc(t)}</textarea>`); },
  'copiar-copia': async () => { const ok = await copiar($('#tcopia').value); if (ok) { S.copia = Date.now(); cerrar(); pinta(); aviso('Copiada. Pégala en un lugar seguro.'); } else { $('#tcopia').select(); } },
  'bajar-copia': () => { const a = document.createElement('a'), d = new Date(); a.href = URL.createObjectURL(new Blob([$('#tcopia').value], { type: 'application/json' })); a.download = `mi-gym-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); S.copia = Date.now(); cerrar(); pinta(); },
  importar: () => abrir(`<h2>Recuperar copia</h2><p>Una copia de esta app reemplaza lo que hay en este celular. Un historial de GymRun que yo te prepare se suma, sin borrar nada.</p><div class="col"><label>Archivo<input type="file" id="farch" accept=".json,application/json" style="margin-top:5px"></label><label>O pega el texto<textarea id="timp" rows="4" style="margin-top:5px"></textarea></label></div><div class="fila"><button data-a="cerrar">Cancelar</button><button class="pri" data-a="recuperar">Recuperar</button></div>`),
  recuperar: async () => {
    try { const f = $('#farch').files[0]; restaurar(JSON.parse(f ? await f.text() : $('#timp').value)); }
    catch { aviso('Eso no parece una copia de esta app. No cambié nada.'); cerrar(); }
  },
  'nube-guia': guiaNube, 'nube-conectar': conectarNube, 'nube-lista': () => listaNube(), 'nube-traer': traerNube,
  'nube-codigo': async () => { if (await copiar(codigo)) aviso('Código copiado'); else abrir(`<h2>Copia este código</h2><textarea rows="12" readonly aria-label="Código">${esc(codigo)}</textarea><div class="fila"><button data-a="nube-guia">Volver</button></div>`); },
  'nube-ya': async () => { aviso(await subirCopia(true) ? 'Copia guardada en tu Google' : N.error, 5000); },
  'nube-quitar': () => { const antes = N; N = { url: '', equipo: N.equipo, huella: '', fecha: 0, error: '' }; guardaNube(); pinta(); aviso('Google desconectado. Las copias siguen en tu hoja.', 0, () => { N = antes; guardaNube(); }); },
  reiniciar: () => abrir('<h2>¿Borrar todo?</h2><p>Se borran tu historial, pesos, medidas y cambios de rutina en este celular. Saca una copia antes si la quieres guardar.</p><div class="fila"><button class="pri" data-a="cerrar">No, dejarlo</button><button data-a="borrar-todo">Sí, borrar todo</button></div>'),
  'borrar-todo': () => { const antes = S; S = nuevo(); cerrar(); pintarReloj(); pinta(); aviso('Todo borrado', 0, () => { S = antes; }); }
};
function restaurar(d) {
  if (d?.historial === 1) return agregarHistorial(d);
  const serie = s => s && (s.k === null || Number.isFinite(s.k)) && Number.isFinite(s.r);
  if (d?.v !== 1 || !Array.isArray(d.sesiones) || !d.sesiones.every(s => Number.isFinite(s.t) && Number.isFinite(s.dur) && DIAS[s.dia] && Array.isArray(s.ej) && s.ej.every(e => Array.isArray(e.s) && e.s.every(serie))) || (d.perfil?.medidas || []).some(m => !Number.isFinite(m.t)) || Object.values(d.plan || {}).some(p => !p.every(serie))) throw new Error('Esa copia no se pudo leer. No cambié nada.');
  const antes = S; S = completa(d); S.actual = null; S.reloj = null; S.chat = []; S.perfil.meta = Math.min(6, Math.max(2, +S.perfil.meta || 6));
  cerrar(); pintarReloj(); pinta(); aviso('Copia recuperada', 0, () => { S = antes; });
}
// Historial de otra app: se suma a lo que ya hay, sin reemplazar nada.
function agregarHistorial(d) {
  const mal = () => { throw new Error('Ese historial no se pudo leer. No cambié nada.'); };
  const bien = s => Number.isFinite(s.t) && Number.isFinite(s.dur) && DIAS[s.dia] && Array.isArray(s.ej) && s.ej.every(e => typeof e.id === 'string' && typeof e.n === 'string' && Array.isArray(e.s) && e.s.every(q => (q.k === null || Number.isFinite(q.k)) && Number.isFinite(q.r)));
  if (!Array.isArray(d.sesiones) || !d.sesiones.every(bien)) mal();
  const propios = { ...S.propios };
  for (const [id, x] of Object.entries(d.propios || {})) {
    if (!/^gr-[\w-]+$/.test(id) || typeof x?.n !== 'string' || !['peso', 'lado', 'mano', 'cuerpo'].includes(x.tipo)) mal();
    propios[id] = { n: x.n.slice(0, 60), tipo: x.tipo, s: [[null, 10], [null, 10], [null, 10]], d: 90, paso: x.tipo === 'cuerpo' ? 0 : 2.5, tope: 10, pri: 2, z: [], alt: [], pal: [llano(x.n)], tip: '' };
  }
  const ya = new Set(S.sesiones.map(s => s.t)), nuevas = d.sesiones.filter(s => !ya.has(s.t)).map(s => ({ t: s.t, dur: s.dur, dia: +s.dia, ej: s.ej, subidas: 0, de: String(d.de || 'otra app').slice(0, 30) }));
  const antes = { sesiones: S.sesiones, propios: S.propios };
  S.propios = propios; S.sesiones = [...S.sesiones, ...nuevas].sort((a, b) => a.t - b.t);
  cerrar(); pinta(); aviso(nuevas.length ? `Agregué ${nuevas.length} ${nuevas.length === 1 ? 'entreno' : 'entrenos'} a tu historial` : 'Ese historial ya estaba', 0, () => Object.assign(S, antes));
}
function hacer(s) {
  const c = s.indexOf(':'), k = c < 0 ? s : s.slice(0, c), v = c < 0 ? [] : ['paso', 'ed'].includes(k) ? s.slice(c + 1).split(':') : [s.slice(c + 1)];
  if (k === 'cambiar' || k === 'zona' || k === 'ligera' || k === 'tiempo' || k === 'saltar' || k === 'despues') { if (!A()) empezarDia(toca()); }
  ACC[k]?.(...v);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) hacer(b.dataset.a); });
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'preg') { const v = $('#q').value; $('#q').value = ''; decir(v); }
  if (e.target.id === 'fmed') { const kg = leer($('#mkg').value), cm = leer($('#mcm').value); if (!kg && !cm) return aviso('Escribe tu peso o tu cintura.'); S.perfil.medidas.push({ t: Date.now(), kg: kg || 0, cm: cm || 0 }); pinta(); aviso('Guardado. ¡Bien ahí!'); }
});
document.addEventListener('focusin', e => { if (e.target.matches('.num input')) e.target.select(); });
document.addEventListener('change', e => {
  const t = e.target, v = t.value;
  if (t.id === 'k' || t.id === 'r') { const n = leer(v), s = act().sets[A().s]; if (n != null) { if (t.id === 'k') s.k = n; else s.r = Math.max(1, Math.round(n)); } guardar(); setTimeout(() => { if (vista === 'entreno') pinta(); }, 150); }
  if (t.dataset.sube) { const n = +t.dataset.sube, s = subiendo[n], k = leer(v); if (k) { S.plan[s.q][s.i].k = k; S.subio[s.q].a = k; guardar(); } setTimeout(() => { if ($('#nk' + n)) $('#su' + n).innerHTML = filaSube(s, n); }, 150); }
  if (t.id === 'ejg') { ejGraf = v; graficas(); }
  if (t.id === 'dsc') { const n = leer(v); if (n >= 5) { S.descanso[act().id] = Math.round(Math.min(n, 900)); guardar(); aviso('Descanso cambiado'); } }
  if (t.id === 'agr' && v) cambiarDia([...delDia(A().dia), { id: v }]);
  if (t.id === 'pnombre') { S.perfil.nombre = v.trim(); guardar(); $('.top h1').textContent = S.perfil.nombre || 'Tu perfil'; }
  if (t.id === 'paltura') { S.perfil.altura = v; guardar(); }
  if (t.id === 'pmeta') { S.perfil.meta = +v; pinta(); }
  if (t.id.startsWith('aj-')) { S.ajustes[t.id.slice(3)] = t.checked; guardar(); pantalla(); }
});
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (SECC.some(s => s[0] === v) && v !== vista) ver(v); });

/* ---------- Arranque ---------- */
if (A() && !hechas()) empezarDia(toca() === A().dia ? A().dia : toca());
pinta(); pintarReloj(); pantalla();
if (A()?.ini && Date.now() - A().ini > 8 * 3600e3) abrir(`<h2>Dejaste un entreno a medias</h2><p>Día ${A().dia}, del ${fecha(A().ini)}, con ${hechas()} series hechas.</p><div class="col"><button class="pri" data-a="guardar-fin">Guardarlo</button><button data-a="cerrar">Seguirlo ahora</button><button data-a="descartar:${toca()}">Borrarlo</button></div>`);
if (!APK && self === top && 'serviceWorker' in navigator && location.protocol === 'https:') {
  const habia = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => { }); })).catch(() => { });
  // Versión nueva: recarga al abrir, o la próxima vez que salgas de la app. Lo marcado ya está guardado.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!habia) return;
    if (performance.now() < 10000 && !$('#modal').open) location.reload();
    else document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') location.reload(); }, { once: true });
  });
}
subirCopia();
