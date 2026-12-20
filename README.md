# Euronet Group — Platforma szkoleniowa IT i Cyberbezpieczeństwa

Klikalny prototyp platformy e-learningowej B2B (IT, Cyberbezpieczeństwo, SZBI / ISO/IEC 27001, NIS2, Security Awareness) zbudowany w czystym HTML, CSS i JavaScript (bez bundlera).

## Uruchomienie lokalnie (macOS / Windows / Linux)

Wymagany jest wyłącznie **Node.js** (wersja 18+):

```bash
node server.mjs
```

Następnie otwórz w przeglądarce: `http://127.0.0.1:4173`

## Wersja samodzielna (1 plik HTML)

Możesz także otworzyć bezpośrednio plik `euronet-learning-demo.html` lub przebudować go po zmianach:

```bash
node scripts/build-standalone.mjs
```

## Zawartość projektu

- `index.html`, `design-tokens.css`, `styles/app.css` — główny interfejs (tryb jasny i ciemny Dark Mode)
- `js/db.js`, `schema.sql` — warstwa danych (`localStorage`) zgodna ze schematem SQL (PostgreSQL / SQLite)
- `js/views/` — widoki `/`, `/login`, `/dolacz`, `/panel`, `/profil`, `/admin`, `/kurs/[slug]` oraz 5 modułów warsztatowych (`phishing.js`, `desk.js` + `desk3d.js`, `classification.js`, `incident.js`, `passwords.js`)
- `server.mjs` — lekki lokalny serwer SPA bez zewnętrznych zależności
