# Japón, Navidad 2026 · app instalable

Guía del viaje como web instalable (PWA) en iPhone y Android, publicada con GitHub Pages.
La guía va cifrada (AES-256-GCM, clave derivada de la contraseña con PBKDF2) en `guide.bin`;
en el repositorio no hay ningún dato del viaje en claro.

- `index.html` – pantalla de contraseña; descifra la guía en el móvil.
- `sw.js` – service worker: guarda la app y los mapas para usarla sin conexión.
- `tiles/` – mosaicos del mapa (© OpenStreetMap, estilo OpenFreeMap).
- `tools/build.py` – regenera `guide.bin`, `index.html` y `sw.js` desde la guía:
  `JAPON_PASS='…' python3 tools/build.py guia.html`
