# Design System: Klauzula — Platforma E-Learningowa B2B ISO/IEC 27001 & SZBI

> Source of truth wygenerowany i doprecyzowany zgodnie z wytycznymi `ui-ux-pro-max` (Minimalism & Swiss Style, Variance 3/10, Motion 2/10, Density 5/10).

## 1. Kierunek wizualny
- **Charakter:** redakcyjny, spokojny, biznesowo-prawny (zaufanie, audytowalność, brak wizualnego szumu).
- **Inspiracje:** Vanta, Drata, Stripe Docs, Linear (jasny motyw).
- **Anty-wzorce (zakazane):** ciemne „hakerskie” tła, neony, dekoracyjne gradienty, ciężkie cienie, emotikony jako ikony UI, generyczny „AI look”.

## 2. Paleta kolorów (WCAG AA/AAA)

| Rola | Token CSS | Hex | Zastosowanie / Kontrast |
|---|---|---|---|
| Canvas (tło główne) | `--bg-canvas` | `#F8F8F6` | Ciepła, redakcyjna biel tła strony |
| Surface (karty) | `--bg-surface` | `#FFFFFF` | Karty szkoleń, panel kursu, workspace |
| Surface Subtle | `--bg-subtle` | `#F1F1ED` | Pasek boczny, tła tagów ISO, stany nieaktywne |
| Surface Hover | `--bg-hover` | `#EAEAE4` | Delikatny stan hover dla elementów neutralnych |
| Tekst główny | `--text-primary` | `#181A1F` | Nagłówki, tytuły, kontrast **17.4:1** na `#FFFFFF` |
| Tekst podstawowy | `--text-secondary` | `#4B5260` | Akapity, opisy, kontrast **7.8:1** na `#FFFFFF` |
| Tekst pomocniczy | `--text-muted` | `#626A78` | Metadane, etykiety, kontrast **5.4:1** na `#FFFFFF` |
| Akcent główny | `--accent` | `#1E3A5F` | Głęboki łupkowy granat (CTA, aktywne filtry, focus); kontrast z `#FFFFFF` **11.5:1** |
| Akcent hover | `--accent-hover` | `#152B47` | Stan hover dla głównych przycisków |
| Akcent active | `--accent-active` | `#0F2036` | Stan wciśnięcia (pressed) |
| Akcent tło (tint) | `--accent-subtle` | `#EDF2F7` | Aktywna lekcja, zaznaczony filtr, badge roli |
| Akcent obramowanie | `--accent-border` | `#C2D1E2` | Obramowanie wyróżnionych boksów i aktywnych kart |
| Obramowanie domyślne | `--border-default` | `#E3E4DF` | Hairline 1px zamiast ciężkich cieni |
| Obramowanie mocniejsze | `--border-strong` | `#C7CBD1` | Inputy, hover kart |
| Sukces (ukończone) | `--status-success` | `#166534` | Tekst/ikony ukończenia na `--status-success-bg` (`#ECFDF3`) |
| Ostrzeżenie (w toku) | `--status-warning` | `#92400E` | Tekst/status w toku na `--status-warning-bg` (`#FEF9EC`) |
| Błąd (quiz) | `--status-error` | `#991B1B` | Błędna odpowiedź na `--status-error-bg` (`#FEF2F2`) |

## 3. Typografia
- **Interfejs i treść (`--font-sans`):** `Plus Jakarta Sans` (Google Fonts, `latin-ext`, wagi `400, 500, 600, 700`) + fallback `Inter, system-ui, sans-serif`.
- **Numery norm i zabezpieczeń (`--font-mono`):** `IBM Plex Mono` (`400, 500`) — używany **wyłącznie** dla identyfikatorów normatywnych (`ISO/IEC 27001:2022`, `A.5.15`, `A.6.3`, `Klauzula 7.2`, `NIS2`).
- **Skala typograficzna:**
  - H1 Hero: `clamp(2rem, 3.6vw, 2.875rem)` / `line-height: 1.14` / `letter-spacing: -0.028em` / `weight: 600`
  - H2 Sekcja: `clamp(1.5rem, 2.4vw, 1.875rem)` / `line-height: 1.22` / `letter-spacing: -0.02em` / `weight: 600`
  - H3 Karta / Lekcja: `1.125rem` (`18px`) / `line-height: 1.35` / `weight: 600`
  - Body: `0.9375rem`–`1rem` (`15–16px`) / `line-height: 1.65`
  - Meta / Label: `0.8125rem` (`13px`) / `line-height: 1.45`
  - Mono Tag: `0.75rem` (`12px`) / `line-height: 1.2` / `font-weight: 500`
- **Liczby:** `font-variant-numeric: tabular-nums` w paskach postępu, tabelach działów i licznikach.

## 4. Spacing i siatka (rytm 4/8px)
- Skala: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80px`.
- Maksymalna szerokość kontenera: `1200px` (gutter `24px` desktop, `16px` mobile).
- Szerokość tekstu w lekcji: `max-width: 720px` (optymalna miara czytelności 65–72 znaków).
- Workspace kursu: lewy panel `300px` (na desktopie sticky, na mobile zwijany drawer) + obszar lekcji `1fr`.

## 5. Promienie zaokrągleń i elewacja
- `--radius-xs: 4px` — tagi monospace (klauzule i zabezpieczenia Załącznika A)
- `--radius-sm: 6px` — przyciski, pola formularzy, chipy filtrów
- `--radius-md: 10px` — karty szkoleń, opcje quizu, boksy „Co zrobić w tej sytuacji?”
- `--radius-lg: 12px` — karta postępu zespołu w Hero, okna dialogowe
- Elewacja oparta na obramowaniach `1px solid var(--border-default)` i subtelnym cieniu `--shadow-sm: 0 1px 2px rgba(24, 26, 31, 0.04)`.

## 6. Dostępność i interakcje
- Widoczny focus ring: `outline: 2px solid var(--accent); outline-offset: 2px;`
- `scroll-padding-top: 84px` (focus nigdy nie jest przysłonięty przez sticky header).
- Wszystkie ikony wektorowe SVG (spójna grubość linii `1.5px`), z `aria-hidden="true"` przy tekście.
- Obsługa `prefers-reduced-motion: reduce`.
