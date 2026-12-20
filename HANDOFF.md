# HANDOFF — Euronet Group E-Learning Platform (Kontekst dla Antigravity na Macu)

Ten plik zawiera kompletny kontekst projektu, decyzji projektowych i konwencji, aby można było płynnie kontynuować pracę w nowej konwersacji Antigravity na innym komputerze (macOS).

---

## 1. Cel projektu i zasady wizualne (ŚCISŁE)

Klikalny prototyp platformy e-learningowej B2B dla **Euronet Group** (szkolenia z IT, Cyberbezpieczeństwa, SZBI / ISO/IEC 27001, NIS2, uKSC oraz Security Awareness).

- **Styl:** bezpośrednie wizualne rozszerzenie strony matki `euronet.net.pl` — spokojny, korporacyjny, redakcyjny i wiarygodny.
- **Tokeny (`design-tokens.css`):** font `Jost`, tła jasne (`#ffffff` / `#f3f6f8`), tekst `#020e18`, korporacyjny granat `#003f63`, akcent miętowy `#3ee0a8` / cyan `#4fc3f7`, obramowania `#e2e8ed`, ciemna stopka `#010a12`.
- **Dark Mode (`[data-theme="dark"]`):** stonowany korporacyjny granat/grafit (`#06131f` / `#0b1c2c`), przełącznik w nawigacji, zapisywany w `localStorage` (`euronet_theme`) z poszanowaniem preferencji systemowych.
- **ZAKAZANE:** zero AI slop, zero gamifikacji (brak XP, streaka, „pokoi”), brak neonowych ramek/glowów, brak „zupy z kolorowych pigułek” (metadane zawsze jako zwykły tekst oddzielony kropką, np. `Podstawowy · 30 min · 6 pytań · v1.0`).
- **Ruch i dostępność:** zachowuj miękkie przejścia między podstronami (`transitionToParsed`) i krokami modułów (`transitionCourseContent`), animacje strony głównej (`#egNet` canvas, `.eg-arcs`, `#egCC`, `.eg-marq`, `.eg-reveal`) oraz wsparcie `prefers-reduced-motion`.
- **Treści i przykłady:** używaj wyłącznie neutralnych, ogólnych lub fikcyjnych nazw (`Firma przykładowa`, `Kontrahent A`, `Dział IT`, `IOD`, `Zespół bezpieczeństwa`, `System wewnętrzny`) — nigdy nazw prawdziwych firm, banków, instytucji ani realnych danych osobowych.

---

## 2. Architektura i uruchamianie (Zero-Build Vanilla SPA)

Brak Reacta/Next.js i brak bundlera — czysty HTML + CSS + klasyczne skrypty IIFE podpinające moduły pod `window.EuronetApp` (dzięki temu projekt działa zarówno przez lokalny serwer HTTP, jak i bezpośrednio z dysku `file://` w wersji samodzielnej).

- **Start lokalnego serwera (macOS / Windows):**
  ```bash
  node server.mjs
  # -> http://127.0.0.1:4173
  ```
- **Przebudowa wersji samodzielnej 1-plikowej (po każdej zmianie JS/CSS):**
  ```bash
  node scripts/build-standalone.mjs
  # -> euronet-learning-demo.html
  ```
- **Zewnętrzne biblioteki ładowane przez CDN (jsDelivr):**
  - `hls.js@1.5.17` (strumienie `.m3u8` / Live w `js/media.js`)
  - `three@0.147.0` + `OrbitControls.js` (scena 3D biurka w `js/desk3d.js`)
- **Ważne przy dodawaniu nowych plików JS:** dopisz skrypt zarówno w `index.html`, jak i w tablicy `jsFiles` w `scripts/build-standalone.mjs`, a następnie uruchom `node scripts/build-standalone.mjs`.

---

## 3. Model danych i konta testowe

- **Warstwa bieżąca:** `js/db.js` (przechowywanie w `localStorage`, automatyczna migracja nowych pól przy starcie, hashowanie haseł `PBKDF2-SHA256` z solą + fallback `SHA-256`).
- **Schemat produkcyjny SQL:** `schema.sql` (gotowy pod PostgreSQL / SQLite: `organizations`, `groups`, `users`, `group_members`, `courses`, `group_courses`, `questions`, `exam_attempts`, `certificates`).
- **Konta testowe (hasło do wszystkich: `demo`):**
  - `USER`: `anna.nowak@albalogistics.pl`
  - `ORG_ADMIN`: `marek.kowalski@albalogistics.pl`
  - `SUPER_ADMIN`: `admin@euronet.net.pl`
- **Kody dołączania grup (`/dolacz`):** `ALBA-BIURO-2026`, `ALBA-IT-2026`.

---

## 4. Widoki i podział kursów (WAŻNA REGUŁA)

- `/` (`js/views/home.js`) — strona główna (IT i Cyberbezpieczeństwo, SZBI, NIS2, animacje jak na `euronet.net.pl`).
- `/login` i `/dolacz` (`js/views/auth.js`) — logowanie i rejestracja kodem grupy z hasłem + powtórz hasło.
- `/panel` (`js/views/panel.js`) — przypisane kursy i lista certyfikatów z pobieraniem PDF (`js/pdf.js`).
- `/profil` (`js/views/profile.js`) — edycja imienia i nazwiska oraz zmiana hasła.
- `/admin` (`js/views/admin.js`) — `ORG_ADMIN` (raport organizacji + eksport CSV) i `SUPER_ADMIN` (organizacje, grupy, kody, kursy + wideo/Live, pula pytań + import JSON/CSV, pobieranie dowolnego certyfikatu PDF + filtrowanie).
- `/kurs/[slug]` (`js/views/course.js`):
  1. **Główny kurs `podstawy-bezpieczenstwa-informacji-iso27001` (NIE MODYFIKUJ):** pozostaje w czystej formie **opcjonalne wideo/Live (`js/media.js`) → czytanka → egzamin losowany (6 z 12, próg 80%) → certyfikat PDF**.
  2. **Osobny kurs warsztatowy `warsztaty-security-awareness` („Warsztaty praktyczne: Security Awareness”, `course_format: 'WORKSHOP'`, `v1.0`):** przypisany do obu grup przykładowych, składa się z **5 połączonych modułów praktycznych** (+ przycisk `Resetuj postęp warsztatów` na dole paska bocznego):
     - **Moduł 1 (`js/views/phishing.js`):** Symulator phishingu — historia + 4 sygnały → wirtualny klient pocztowy (6 maili: 4 phishing, 2 bezpieczne, podgląd URL na dolnym pasku bez przekierowania) → podsumowanie.
     - **Moduł 2 (`js/views/desk.js` + `js/desk3d.js`):** Audyt stanowiska 3D w Three.js (A.7.7) — 8 obiektów (5 błędów + 3 bezpieczne), `OrbitControls` wyłącznie przy przytrzymanym przycisku myszy/dotyku (bez parallaxu), `Resetuj widok`, zsynchronizowana lista tekstowa + fallback WebGL. Trafienie błędu daje zielone potwierdzenie i animację w 3D; kliknięcie bezpiecznego elementu zeruje próbę i pokazuje ekran błędu; 5. błąd automatycznie miękko przechodzi na ekran Gratulacje z opisem 3 prawidłowych elementów i 3 zasadami A.7.7.
     - **Moduł 3 (`js/views/classification.js`):** Klasyfikacja informacji (A.5.12) — ściąga 3 kategorii (`Jawne`, `Wewnętrzne`, `Poufne`) → sortowanie 8 dokumentów (HTML5 Drag & Drop + klik-przypisanie i przyciski na kartach) → sprawdzenie z 1-zdaniowymi wyjaśnieniami.
     - **Moduł 4 (`js/views/incident.js`):** Historia „Piątek, 14:40” (A.6.8) na makiecie monitora 16:9 z zegarem przesuwającym się `14:40 → 14:48 → 14:55 → 15:00` (Wysłane / pulpit `.locked` z notatnikiem / formularz zgłoszenia / Incydent opanowany), karty odpowiedzi z animowanymi checkboxami, 3 złote zasady (24h NIS2 / 72h RODO) i status modułów.
     - **Moduł 5 (`js/views/passwords.js`):** Laboratorium haseł i MFA (A.5.17) — krótka teoria → 100% lokalny tester siły i czasu złamania (entropia + wzorce/lata, 3 przykłady, Wyczyść, Pokaż/Ukryj) → 3-fazowa animowana historia MFA „Czwartek, 21:14” (wyciek danych → próba logowania → blokada na telefonie MFA) → 2 pytania z animowanymi checkboxami + `Powtórz moduł`.

---

## 5. Git i GitHub

- Repozytorium GitHub: `https://github.com/MMajor3/Euronet-learning` (uwaga: repozytorium jest w formacie **SHA-256**).
- Na Macu wystarczy:
  ```bash
  git clone https://github.com/MMajor3/Euronet-learning.git
  cd Euronet-learning
  node server.mjs
  ```
- W nowej rozmowie w Antigravity na Macu zacznij od: *„Przeczytaj `@HANDOFF.md` i kontynuujemy pracę nad projektem.”*
