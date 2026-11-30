/**
 * Hoja de solicitudes de demo de www.gestionnarte.com
 *
 * Hoja: «Gestionnarte · Solicitudes de demo» (Drive de aforcade.formacion@aforcade.com).
 *
 * Cómo instalarlo (una sola vez):
 * 1. En la hoja: Extensiones › Apps Script. Borra lo que haya y pega este archivo entero. Guarda.
 * 2. Pon en SECRET_INICIAL la misma clave que está en Vercel como SHEET_SECRET.
 * 3. Elige la función «preparar» en el desplegable y pulsa Ejecutar. Acepta los permisos.
 *    Guarda la clave en las propiedades del script, renombra la primera pestaña a «Solicitudes»,
 *    pone las columnas y el desplegable de estado. Después puedes borrar la clave del código.
 * 4. Implementar › Nueva implementación › Tipo: Aplicación web.
 *      Ejecutar como: Yo.  Quién tiene acceso: Cualquier usuario.
 *    Copia la URL que termina en /exec: es SHEET_WEBHOOK_URL en Vercel.
 */

const PESTANA = 'Solicitudes';
const SECRET_INICIAL = ''; // pega aquí la clave solo para ejecutar preparar()
const COLUMNAS = ['Fecha', 'Estado', 'Campaña', 'Nombre', 'Centro o entidad', 'Cargo', 'Correo', 'Teléfono', 'Tipo de organización',
  'Provincia', 'Sedes o territorios', 'Personas al año', 'Programa que gestiona', 'Equipo técnico', 'Le interesa', 'Cuándo empezar',
  'Cómo nos conoció', 'Mensaje', 'utm_source', 'utm_medium', 'utm_campaign', 'Notas internas'];
const ESTADOS = ['Pendiente', 'Contactado', 'Demo agendada', 'Demo hecha', 'Propuesta enviada', 'Ganado', 'Perdido', 'No encaja'];

function preparar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (SECRET_INICIAL) PropertiesService.getScriptProperties().setProperty('SECRET', SECRET_INICIAL);
  const sh = ss.getSheetByName(PESTANA) || ss.getSheets()[0].setName(PESTANA);
  sh.getRange(1, 1, 1, COLUMNAS.length).setValues([COLUMNAS]).setFontWeight('bold').setBackground('#0F2E4D').setFontColor('#FFFFFF');
  sh.setFrozenRows(1);
  const regla = SpreadsheetApp.newDataValidation().requireValueInList(ESTADOS, true).setAllowInvalid(false).build();
  sh.getRange(2, 2, sh.getMaxRows() - 1, 1).setDataValidation(regla);
  sh.setColumnWidth(1, 150); sh.setColumnWidth(18, 360);
}

// Evita que un texto que empiece por = + - @ se ejecute como fórmula.
function seguro(v) {
  const s = String(v == null ? '' : v).slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents || '{}');
    const secreto = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secreto || d.secret !== secreto) return responder({ ok: false, error: 'no autorizado' });
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sh = ss.getSheetByName(PESTANA) || ss.getSheets()[0];
      sh.appendRow([new Date(), 'Pendiente', seguro(d.campana || 'web'), seguro(d.nombre), seguro(d.centro), seguro(d.cargo), seguro(d.email),
        seguro(d.telefono), seguro(d.tipo), seguro(d.provincia), seguro(d.sedes), seguro(d.volumen), seguro(d.programa), seguro(d.equipo),
        seguro(d.interes), seguro(d.plazo), seguro(d.origen), seguro(d.mensaje), seguro(d.utm_source), seguro(d.utm_medium),
        seguro(d.utm_campaign), '']);
    } finally {
      lock.releaseLock();
    }
    return responder({ ok: true });
  } catch (err) {
    return responder({ ok: false, error: String(err && err.message || err) });
  }
}
