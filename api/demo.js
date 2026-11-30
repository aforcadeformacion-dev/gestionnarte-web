const nodemailer = require('nodemailer');

const clean = (v, n = 300) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, n);
const cleanText = (v, n = 1500) => String(v ?? '').replace(/\r/g, '').trim().slice(0, n);
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Guarda la solicitud en la hoja de Google (Apps Script desplegado como aplicación web).
async function guardarEnHoja(d) {
  const { SHEET_WEBHOOK_URL, SHEET_SECRET } = process.env;
  if (!SHEET_WEBHOOK_URL || !SHEET_SECRET) { console.error('demo: faltan SHEET_WEBHOOK_URL/SHEET_SECRET'); return false; }
  try {
    const r = await fetch(SHEET_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: SHEET_SECRET, ...d }),
      redirect: 'follow'
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) { console.error('demo: hoja respondió', r.status, j && j.error); return false; }
    return true;
  } catch (e) {
    console.error('demo: hoja fallida', e && e.message);
    return false;
  }
}

async function enviarCorreo(d) {
  const { SMTP_USER, SMTP_PASS, DEMO_TO } = process.env;
  if (!SMTP_USER || !SMTP_PASS) { console.error('demo: faltan SMTP_USER/SMTP_PASS'); return false; }
  const rows = [
    ['Campaña', d.campana], ['Nombre', d.nombre], ['Centro o entidad', d.centro], ['Cargo', d.cargo || '—'], ['Correo', d.email], ['Teléfono', d.telefono || '—'],
    ['Tipo de organización', d.tipo || '—'], ['Provincia', d.provincia || '—'], ['Sedes o territorios', d.sedes || '—'],
    ['Personas al año', d.volumen || '—'], ['Programa que gestiona', d.programa || '—'], ['Equipo técnico', d.equipo || '—'], ['Le interesa', d.interes || '—'], ['Cuándo empezar', d.plazo || '—'],
    ['Cómo nos conoció', d.origen || '—'], ['Mensaje', d.mensaje || '—'], ['Consentimiento de datos', 'Sí']
  ];
  try {
    const t = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: SMTP_USER, pass: SMTP_PASS.replace(/\s+/g, '') } });
    await t.sendMail({
      from: `"Web Gestionnarte" <${SMTP_USER}>`,
      to: DEMO_TO || SMTP_USER,
      replyTo: d.email,
      subject: `Nueva solicitud de demo${d.campana === 'integrales' ? ' (Integrales)' : ''}: ${d.centro}`,
      text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
      html: `<h2 style="font-family:Arial">Nueva solicitud de demo</h2><table cellpadding="6" style="font-family:Arial;border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="border-bottom:1px solid #ddd;vertical-align:top"><b>${k}</b></td><td style="border-bottom:1px solid #ddd;white-space:pre-line">${esc(v)}</td></tr>`).join('')}</table><p style="font-family:Arial;color:#666">Responde a este correo para contestar directamente a la persona. La solicitud también queda guardada en la hoja de solicitudes.</p>`
    });
    return true;
  } catch (e) {
    console.error('demo: envío fallido', e && (e.code || e.responseCode || e.message));
    return false;
  }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  if (b.web) return res.status(200).json({ ok: true });
  const interes = (Array.isArray(b.interes) ? b.interes : [b.interes]).map(x => clean(x, 60)).filter(Boolean).slice(0, 10).join(', ');
  const d = {
    nombre: clean(b.nombre, 120), centro: clean(b.centro, 160), cargo: clean(b.cargo, 120), email: clean(b.email, 160), telefono: clean(b.telefono, 40),
    tipo: clean(b.tipo, 80), provincia: clean(b.provincia, 60), sedes: clean(b.sedes, 30), volumen: clean(b.volumen, 30), interes,
    programa: clean(b.programa, 120), equipo: clean(b.equipo, 30), campana: clean(b.campana, 40) || 'web',
    plazo: clean(b.plazo, 60), origen: clean(b.origen, 60), mensaje: cleanText(b.mensaje),
    utm_source: clean(b.utm_source, 80), utm_medium: clean(b.utm_medium, 80), utm_campaign: clean(b.utm_campaign, 120)
  };
  if (!d.nombre || !d.centro || !/^\S+@\S+\.\S+$/.test(d.email) || !b.consentimiento) return res.status(400).json({ ok: false, error: 'datos' });
  const [hoja, correo] = await Promise.all([guardarEnHoja(d), enviarCorreo(d)]);
  if (!hoja && !correo) return res.status(502).json({ ok: false, error: 'envio' });
  return res.status(200).json({ ok: true });
};
