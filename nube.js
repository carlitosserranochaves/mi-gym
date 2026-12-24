'use strict';
// Copia automática en la cuenta de Google de quien usa la app, por medio de su propio Apps Script (google/copia.gs).
// El enlace del script es privado: se guarda solo en este celular, aparte del historial y fuera de las copias.
const LLAVE_NUBE = 'migym.nube';
let N = { url: '', equipo: '', huella: '', fecha: 0, error: '' };
try { N = { ...N, ...JSON.parse(localStorage.getItem(LLAVE_NUBE)) }; } catch { }
const guardaNube = () => { try { localStorage.setItem(LLAVE_NUBE, JSON.stringify(N)); } catch { } };
const enlaceBueno = u => /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(u);

// Lo que está a medias (entreno abierto, cronómetro, chat) no se copia.
const paquete = () => JSON.stringify({ ...S, actual: null, reloj: null, chat: [], copia: 0 });
const huella = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + t.length; };
const hayAlgo = () => S.sesiones.length > 0 || S.perfil.medidas.length > 0;
const pendiente = () => !!N.url && hayAlgo() && huella(paquete()) !== N.huella;

async function pedir(url, cuerpo) {
  if (navigator.onLine === false) throw new Error('Sin internet. Se intenta de nuevo solo.');
  const corte = new AbortController(), t = setTimeout(() => corte.abort(), 40000);
  let r;
  try {
    // El texto plano evita la consulta previa del navegador, que Apps Script no responde.
    r = await (await fetch(url, { method: cuerpo ? 'POST' : 'GET', body: cuerpo, redirect: 'follow', credentials: 'omit', cache: 'no-store', signal: corte.signal })).json();
  } catch { throw new Error('Google no respondió. Revisa tu internet y que el acceso del script sea "Cualquier persona".'); }
  finally { clearTimeout(t); }
  if (!r || !r.ok || r.app !== 'mi-gym') throw new Error('El script de Google dio un error: ' + String(r?.error || 'respuesta desconocida').slice(0, 200));
  return r;
}

let copiando = null, ultimoIntento = 0, tNube;
function subirCopia(aunque) {
  if (copiando) return copiando;
  if (!N.url || (!aunque && !pendiente())) return Promise.resolve(true);
  const datos = paquete(), h = huella(datos), url = N.url, d = new Date(); ultimoIntento = Date.now();
  if (!N.equipo) N.equipo = Math.random().toString(36).slice(2, 8);
  copiando = pedir(url, JSON.stringify({ app: 'mi-gym', equipo: N.equipo, dia: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, entrenos: S.sesiones.length, datos }))
    .then(() => { if (N.url === url) { N.huella = h; N.fecha = Date.now(); N.error = ''; } return true; }, e => { if (N.url === url) N.error = e.message; return false; })
    .then(ok => { copiando = null; guardaNube(); pintaNube(); return ok; });
  pintaNube();
  return copiando;
}
// Se llama cada vez que la app guarda algo.
function avisaNube() { if (!N.url) return; clearTimeout(tNube); tNube = setTimeout(() => subirCopia(), 4000); }
addEventListener('online', () => subirCopia());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') subirCopia(); });
setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine !== false && Date.now() - ultimoIntento > 300000) subirCopia(); }, 60000);

const cuando = t => new Date(t).toLocaleString('es', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
function estadoNube() {
  if (copiando) return 'Copiando en Google…';
  if (N.error) return N.error + (N.fecha ? ` Última copia buena: ${cuando(N.fecha)}.` : '');
  if (pendiente()) return 'Hay cambios por copiar. Se copian solos.';
  return N.fecha ? `Al día. Última copia en Google: ${cuando(N.fecha)}.` : 'Se copia al guardar tu primer entreno.';
}
function pintaNube() { const e = document.querySelector('#nube'); if (e) e.textContent = estadoNube(); }
function vNube() {
  if (self !== top) return '';
  return N.url ? `<div style="margin-top:14px"><p class="nota" id="nube" role="status" style="margin:0 0 12px">${esc(estadoNube())}</p><div class="fila"><button data-a="nube-ya">Copiar ahora</button><button data-a="nube-lista">Recuperar de Google</button></div><button class="txt" data-a="nube-quitar">Desconectar Google</button></div>`
    : '<p style="margin:14px 0 12px"><strong>Copia automática:</strong> cada entreno se guarda solo en tu Google Drive. Se conecta una vez.</p><button class="pri" data-a="nube-guia">Conectar con Google</button>';
}

let codigo = '';
async function guiaNube() {
  try { codigo ||= await (await fetch('google/copia.gs')).text(); } catch { return aviso('Necesitas internet para conectar Google.'); }
  abrir(`<h2>Conectar con Google</h2><p>Los pasos 1 a 6 se hacen en un computador, una sola vez.</p>
  <ol class="pasos"><li>Abre <a href="https://sheets.new" target="_blank" rel="noopener">sheets.new</a> con tu cuenta de Google y ponle de nombre Mi gym.</li>
  <li>En el menú toca Extensiones y luego Apps Script.</li>
  <li>Borra lo que haya, pega este código y guarda con el icono del disquete.<br><button data-a="nube-codigo" style="margin-top:8px">Copiar el código</button></li>
  <li>Arriba toca Implementar, Nueva implementación. En el engranaje elige Aplicación web.</li>
  <li>En Ejecutar como deja <strong>Yo</strong>. En Quién tiene acceso elige <strong>Cualquier persona</strong>. Toca Implementar.</li>
  <li>Toca Autorizar acceso y elige tu cuenta. Google avisa que no verificó la app, porque es tuya: toca Configuración avanzada y luego Ir al proyecto.</li>
  <li>Copia el enlace que termina en <strong>/exec</strong>, pásalo a tu celular y pégalo aquí, en la app de tu celular.</li></ol>
  <label>Enlace de Google<input id="nurl" type="url" autocomplete="off" placeholder="https://script.google.com/…/exec" style="margin-top:5px"></label><p class="dim" style="margin-top:8px">No compartas ese enlace: quien lo tenga puede ver y cambiar tus copias.</p><p id="nmal" role="alert" style="margin-top:8px;font-weight:600"></p>
  <div class="fila"><button data-a="cerrar">Cerrar</button><button class="pri" id="ncon" data-a="nube-conectar">Conectar</button></div>`);
}
async function conectarNube() {
  const u = $('#nurl').value.trim(), mal = t => { if ($('#nmal')) $('#nmal').textContent = t; };
  if (!enlaceBueno(u)) return mal('Ese no es el enlace. Empieza por https://script.google.com/ y termina en /exec.');
  mal('Probando la conexión…'); $('#ncon').disabled = true;
  try {
    const { copias } = await pedir(u);
    N = { url: u, equipo: N.equipo, huella: '', fecha: 0, error: '' }; guardaNube();
    if (!hayAlgo() && copias.some(c => c.entrenos)) { pinta(); return listaNube(copias, 'Encontré copias tuyas. Elige una para recuperarla en este celular.'); }
    if (await subirCopia(true)) { cerrar(); pinta(); aviso('¡Conectado! Desde ahora la copia se hace sola.', 6000); }
    else { const e = N.error; N.url = ''; N.error = ''; guardaNube(); pinta(); throw new Error(e); }
  } catch (e) { mal(e.message); if ($('#ncon')) $('#ncon').disabled = false; }
}
async function listaNube(copias, texto) {
  try { copias ||= (await pedir(N.url)).copias; } catch (e) { return aviso(e.message, 6000); }
  abrir(`<h2>Recuperar de Google</h2><p>${texto || 'Elige una copia. Reemplaza lo que hay ahora en este celular.'}</p><div class="col">${copias.map(c => `<button data-a="nube-traer:${+c.id}">${cuando(+c.id)}, ${+c.entrenos} ${+c.entrenos === 1 ? 'entreno' : 'entrenos'}</button>`).join('') || '<p>Todavía no hay copias.</p>'}</div><div class="fila"><button data-a="cerrar">Cerrar</button></div>`);
}
async function traerNube(id) {
  aviso('Recuperando…', 40000);
  try { const r = await pedir(`${N.url}?copia=${id}`); restaurar(JSON.parse(r.datos)); }
  catch (e) { aviso(e.message || 'Esa copia no se pudo leer. No cambié nada.', 6000); }
}
