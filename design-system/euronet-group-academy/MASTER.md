# Design System: Euronet Group — Platforma Szkoleniowa ISO/IEC 27001 / SZBI

> Oparty 1:1 na zweryfikowanych tokenach pobranych z żywej strony `https://euronet.net.pl` i zapisanych w [design-tokens.css](file:///c:/Users/mateu/Documents/Strony/Elearning/design-tokens.css).

## Kluczowe wartości z żywej strony `https://euronet.net.pl`
- **Font:** `Jost` (`200, 300, 400, 500, 600`, Google Fonts), domyślna grubość `300`, H1 `clamp(36px, 4.5vw, 66px)` / `weight 300` / `line-height 1.04`, H2 `clamp(26px, 2.9vw, 42px)` / `weight 300` / `line-height 1.12`.
- **Paleta:** `--eg-ink: #020e18`, `--eg-navy: #003f63`, `--eg-navy2: #0b5486`, `--eg-mint: #3ee0a8`, `--eg-cyan: #4fc3f7`, `--eg-white: #ffffff`, `--eg-bg: #f3f6f8`, `--eg-line: #e2e8ed`, `--eg-txt: #0f1b24`, `--eg-muted: #64748b`, stopka `#010a12`.
- **Nagłówek (`header.eg-nav`):** `position: fixed`, wysokość `72px` (`62px` po przewinięciu), `background: rgba(2, 14, 24, 0.78)`, `backdrop-filter: blur(18px) saturate(1.4)`, aktywny link podkreślony `inset 0 -1px 0 #3ee0a8`.
- **Przyciski:** `border-radius: 6px`, `padding: 12px 20px` (`9px 16px` w nagłówku); CTA `#3ee0a8` z tekstem `#020e18`, na hover przechodzi w `#ffffff` z cieniem `0 10px 30px -12px rgba(62, 224, 168, 0.6)`.
- **Kontener i rytm:** `min(1160px, 100% - 48px)`, pionowy padding sekcji `clamp(64px, 7.5vw, 110px)`.
