import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const cssFiles = [
  'design-tokens.css',
  'styles/app.css',
];

const jsFiles = [
  'js/icons.js',
  'js/db.js',
  'js/pdf.js',
  'js/media.js',
  'js/desk3d.js',
  'js/views/home.js',
  'js/views/auth.js',
  'js/views/panel.js',
  'js/views/profile.js',
  'js/views/phishing.js',
  'js/views/desk.js',
  'js/views/classification.js',
  'js/views/incident.js',
  'js/views/passwords.js',
  'js/views/course.js',
  'js/views/admin.js',
  'js/app.js',
];

const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const combinedCss = cssFiles
  .map((f) => `/* --- ${f} --- */\n${read(f)}`)
  .join('\n\n');

const combinedJs = jsFiles
  .map((f) => `/* --- ${f} --- */\n${read(f).replaceAll('</script>', '<\\/script>')}`)
  .join('\n\n');

const html = `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Euronet Group — Platforma szkoleniowa IT i Cyberbezpieczeństwa (Demo)</title>
  <meta
    name="description"
    content="Samodzielna wersja demonstracyjna platformy szkoleniowej B2B Euronet Group (IT, Cyberbezpieczeństwo, SZBI, ISO/IEC 27001, NIS2)."
  />
  <script>
    (function () {
      try {
        var saved = localStorage.getItem('euronet_theme');
        var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        var theme = saved === 'dark' || saved === 'light' ? saved : (prefersDark ? 'dark' : 'light');
        document.documentElement.setAttribute('data-theme', theme);
      } catch (e) {}
    })();
  </script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css?family=Jost:200,300,400,500,600&display=swap"
    rel="stylesheet"
  />
  <style>
${combinedCss}
  </style>
</head>
<body>
  <a href="#main-content" class="skip-link">Przejdź do treści głównej</a>

  <div id="app" class="app-shell"></div>

  <script src="https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js"></script>
  <script>
${combinedJs}
  </script>
</body>
</html>
`;

const outPath = path.join(root, 'euronet-learning-demo.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Built standalone demo: ${outPath} (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB)`);
