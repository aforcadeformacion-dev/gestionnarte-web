Web comercial de Gestionnarte (un producto de Talento Global).

Página estática: index.html + img/. Se publica en Vercel automáticamente con cada push a main.

## Formulario de demo

`api/demo.js` (función de Vercel) recibe la solicitud, la guarda en una hoja de Google y avisa por correo.
Basta con que funcione una de las dos cosas para que la persona vea «Solicitud enviada».

Variables de entorno en Vercel:

| Variable | Para qué |
|---|---|
| `SMTP_USER`, `SMTP_PASS` | Cuenta de Google Workspace y contraseña de aplicación con las que se envía el aviso |
| `DEMO_TO` | A quién llega el aviso (si falta, a `SMTP_USER`) |
| `SHEET_WEBHOOK_URL` | URL `/exec` del Apps Script de la hoja |
| `SHEET_SECRET` | La misma contraseña que la propiedad `SECRET` del Apps Script |

La hoja se instala con `docs/apps-script-solicitudes-demo.gs` (instrucciones al principio del archivo).

## Campaña Integrales

Página propia en `/integrales` (`integrales/index.html`) con formulario específico. Envía `campana: "integrales"` a `/api/demo`, que lo guarda en la columna «Campaña» de la hoja «Gestionnarte · Solicitudes de demo». QR en `img/QR_gestionnarte_integrales.png` / `.svg`, apunta a `/integrales?utm_source=qr&utm_medium=impreso&utm_campaign=integrales`.
