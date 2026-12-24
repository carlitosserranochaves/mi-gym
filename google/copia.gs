/**
 * Copia de seguridad de Mi gym.
 * Va dentro de una hoja de cálculo y solo puede ver y cambiar esa hoja.
 * @OnlyCurrentDoc
 */
const HOJA = 'Copias Mi gym';
const MAXIMO = 30;      // cuántas copias guarda
const TROZO = 45000;    // una celda admite hasta 50.000 caracteres

function doGet(e) {
  return responder(function () {
    const h = hoja(), id = e && e.parameter && e.parameter.copia;
    const n = h.getLastRow() - 1;
    if (!id) {
      const filas = n > 0 ? h.getRange(2, 1, n, 2).getValues() : [];
      return { copias: filas.map(function (f) { return { id: new Date(f[0]).getTime(), entrenos: Number(f[1]) }; }) };
    }
    const filas = n > 0 ? h.getRange(2, 1, n, h.getLastColumn()).getValues() : [];
    const f = filas.find(function (x) { return String(new Date(x[0]).getTime()) === String(id); });
    if (!f) throw new Error('Esa copia ya no está');
    // Cada trozo empieza con una x para que la hoja lo trate siempre como texto.
    return { datos: f.slice(3).filter(String).map(function (t) { return String(t).slice(1); }).join('') };
  });
}

function doPost(e) {
  return responder(function () {
    const p = JSON.parse(e.postData.contents);
    if (p.app !== 'mi-gym' || JSON.parse(p.datos).v !== 1) throw new Error('No es una copia de Mi gym');
    const candado = LockService.getScriptLock();
    candado.waitLock(20000);
    try {
      const h = hoja(), trozos = [], quien = 'x' + p.equipo + ' ' + p.dia;
      for (let i = 0; i < p.datos.length; i += TROZO) trozos.push('x' + p.datos.slice(i, i + TROZO));
      const fila = [new Date(), Number(p.entrenos), quien].concat(trozos);
      const ant = h.getLastRow() > 1 ? h.getRange(2, 1, 1, 3).getValues()[0] : null;
      // El mismo día y el mismo celular actualizan su copia; si trae menos entrenos, se guarda aparte.
      if (ant && ant[2] === quien && Number(ant[1]) <= Number(p.entrenos)) h.getRange(2, 1, 1, h.getMaxColumns()).clearContent();
      else h.insertRowAfter(1);
      if (h.getMaxColumns() < fila.length) h.insertColumnsAfter(h.getMaxColumns(), fila.length - h.getMaxColumns());
      h.getRange(2, 1, 1, fila.length).setValues([fila]);
      const sobran = h.getLastRow() - 1 - MAXIMO;
      if (sobran > 0) h.deleteRows(MAXIMO + 2, sobran);
      SpreadsheetApp.flush();
      return {};
    } finally { candado.releaseLock(); }
  });
}

function hoja() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  let h = libro.getSheetByName(HOJA);
  if (!h) { h = libro.insertSheet(HOJA); h.getRange(1, 1, 1, 4).setValues([['Fecha', 'Entrenos', 'Celular y día', 'Datos (no los cambies)']]); }
  return h;
}

function responder(hacer) {
  let r;
  try { r = hacer(); r.ok = true; r.app = 'mi-gym'; } catch (error) { r = { ok: false, error: String(error && error.message || error) }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
