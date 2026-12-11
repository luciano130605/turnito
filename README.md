# Turnito

Turnos para profesionales chicos (peluquería, kinesiología, profe particular, uñas…).
El profesional elige una **plantilla**, la personaliza y **comparte su link**; el cliente reserva solo y le llega
el **recordatorio por WhatsApp** el día antes. El profesional ve la **agenda del día**.

🌐 https://turnos.lucianodelapena.com · API: [turnito-back](https://github.com/luciano130605/turnito-back)

**Astro 7 · React 19 (islas) · Tailwind 4 · TypeScript estricto** — estilo «Pastel» (lavanda, menta y durazno).

## Correrlo

```bash
npm install
cp .env.example .env   # PUBLIC_API_URL=http://localhost:8080
npm run dev            # http://localhost:4321  (levantá también turnito-back con `npm run dev`)
npm run build          # astro check + build estático
```

## Pantallas

|                                                             | Ruta                                         |
| ----------------------------------------------------------- | -------------------------------------------- |
| Landing                                                     | `/`                                          |
| Crear cuenta / Entrar                                       | `/registro`, `/ingresar`                     |
| Paso 1 · Plantilla (8 rubros)                               | `/panel/plantilla`                           |
| Paso 2 · Nombre, link, color, servicios y precios           | `/panel/personalizar`                        |
| Paso 3 · Horarios y avisos (WhatsApp, seña)                 | `/panel/horarios`                            |
| Listo · Link, QR y compartir                                | `/panel/compartir`                           |
| Agenda del día (estado, cobro, huecos libres, turno manual) | `/panel`                                     |
| Clientes (visitas, ausencias, gasto)                        | `/panel/clientes`                            |
| Mi página                                                   | `/panel/mi-pagina`                           |
| Ajustes · vincular WhatsApp (QR o código), horarios, avisos | `/panel/ajustes`                             |
| Página pública del negocio → reservar                       | `/:slug` (Vercel la reescribe a `/reservar`) |
| Mi turno (confirmar, agendar, cancelar)                     | `/mi-turno?t=…`                              |

Cada negocio usa su color en su página pública (`--brand`); el panel es lavanda.
