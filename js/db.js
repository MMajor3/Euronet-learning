/* ==========================================================================
   Euronet Group E-Learning — Relational Store, Seed Data & Business Logic
   Matches schema.sql (9 tables) with localStorage persistence
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};

  const STORAGE_KEY = 'euronet_elearning_db_v2';
  const SESSION_KEY = 'euronet_elearning_session_v1';

  /* ------------------------------------------------------------------------
     Cryptographic Password Hashing (PBKDF2-SHA256 via Web Crypto + Salted SHA-256 fallback)
     Never stores plaintext passwords in localStorage or memory
     ------------------------------------------------------------------------ */

  function bytesToHex(bytes) {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function hexToBytes(hex) {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  function randomSaltHex(len = 16) {
    const bytes = new Uint8Array(len);
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < len; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return bytesToHex(bytes);
  }

  // Compact pure-JS SHA-256 used only for synchronous seed & file:// non-secure fallback
  function sha256HexSync(asciiStr) {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(asciiStr);
    const bitLen = bytes.length * 8;
    const withOne = new Uint8Array(((bytes.length + 9 + 63) >> 6) << 6);
    withOne.set(bytes);
    withOne[bytes.length] = 0x80;
    const view = new DataView(withOne.buffer);
    view.setUint32(withOne.length - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(withOne.length - 4, bitLen >>> 0, false);

    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const W = new Uint32Array(64);
    const rotr = (v, n) => (v >>> n) | (v << (32 - n));

    for (let offset = 0; offset < withOne.length; offset += 64) {
      for (let i = 0; i < 16; i++) W[i] = view.getUint32(offset + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
        const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, '0')).join('');
  }

  function makeSaltedSha256Sync(password, saltHex = randomSaltHex(16)) {
    // 256 rounds of stretched salted SHA-256 for sync seed / non-secure fallback
    let digest = sha256HexSync(`${saltHex}:${password}`);
    for (let i = 0; i < 255; i++) {
      digest = sha256HexSync(`${digest}:${saltHex}:${password}`);
    }
    return `sha256$256$${saltHex}$${digest}`;
  }

  async function hashPassword(password) {
    const saltHex = randomSaltHex(16);
    if (window.crypto && window.crypto.subtle) {
      try {
        const iterations = 100000;
        const keyMaterial = await window.crypto.subtle.importKey(
          'raw',
          new TextEncoder().encode(password),
          { name: 'PBKDF2' },
          false,
          ['deriveBits']
        );
        const bits = await window.crypto.subtle.deriveBits(
          {
            name: 'PBKDF2',
            salt: hexToBytes(saltHex),
            iterations,
            hash: 'SHA-256',
          },
          keyMaterial,
          256
        );
        return `pbkdf2$${iterations}$${saltHex}$${bytesToHex(new Uint8Array(bits))}`;
      } catch {
        // Fallback below
      }
    }
    return makeSaltedSha256Sync(password, saltHex);
  }

  function timingSafeEqualStr(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }

  async function verifyPassword(password, storedHash) {
    if (!storedHash || typeof storedHash !== 'string') return false;
    const parts = storedHash.split('$');
    if (parts.length !== 4) return false;
    const [scheme, iterStr, saltHex, expectedHex] = parts;

    if (scheme === 'pbkdf2' && window.crypto && window.crypto.subtle) {
      try {
        const iterations = Number(iterStr);
        const keyMaterial = await window.crypto.subtle.importKey(
          'raw',
          new TextEncoder().encode(password),
          { name: 'PBKDF2' },
          false,
          ['deriveBits']
        );
        const bits = await window.crypto.subtle.deriveBits(
          {
            name: 'PBKDF2',
            salt: hexToBytes(saltHex),
            iterations,
            hash: 'SHA-256',
          },
          keyMaterial,
          256
        );
        const actualHex = bytesToHex(new Uint8Array(bits));
        return timingSafeEqualStr(actualHex, expectedHex);
      } catch {
        return false;
      }
    }

    if (scheme === 'sha256') {
      const rounds = Number(iterStr) || 256;
      let digest = sha256HexSync(`${saltHex}:${password}`);
      for (let i = 0; i < rounds - 1; i++) {
        digest = sha256HexSync(`${digest}:${saltHex}:${password}`);
      }
      return timingSafeEqualStr(digest, expectedHex);
    }

    return false;
  }

  /* ------------------------------------------------------------------------
     Seed Data (1 org + Euronet internal admin org, 2 client groups, 1 flagship
     ISO 27001 course with 4 reading sections & 12 scenario questions + 1
     secondary course for multi-course assignment & certificate preview)
     ------------------------------------------------------------------------ */

  function createSeedDatabase() {
    return {
      organizations: [
        {
          id: 'org-alba',
          name: 'Alba Logistics Sp. z o.o.',
          created_at: '2026-01-12T08:30:00Z',
        },
        {
          id: 'org-euronet',
          name: 'Euronet Group (Operator)',
          created_at: '2026-01-01T08:00:00Z',
        },
      ],

      groups: [
        {
          id: 'grp-alba-biuro',
          organization_id: 'org-alba',
          name: 'Pracownicy biurowi i operacje',
          join_code: 'ALBA-BIURO-2026',
          created_at: '2026-01-14T09:00:00Z',
        },
        {
          id: 'grp-alba-it',
          organization_id: 'org-alba',
          name: 'Dział IT i Administracja',
          join_code: 'ALBA-IT-2026',
          created_at: '2026-01-14T09:15:00Z',
        },
      ],

      users: [
        {
          id: 'usr-anna',
          organization_id: 'org-alba',
          full_name: 'Anna Nowak',
          email: 'anna.nowak@albalogistics.pl',
          password_hash: makeSaltedSha256Sync('demo', 'a1b2c3d4e5f60718293a4b5c6d7e8f90'),
          role: 'USER',
          created_at: '2026-01-18T10:00:00Z',
        },
        {
          id: 'usr-piotr',
          organization_id: 'org-alba',
          full_name: 'Piotr Zieliński',
          email: 'piotr.zielinski@albalogistics.pl',
          password_hash: makeSaltedSha256Sync('demo', 'b2c3d4e5f60718293a4b5c6d7e8f90a1'),
          role: 'USER',
          created_at: '2026-01-19T11:20:00Z',
        },
        {
          id: 'usr-katarzyna',
          organization_id: 'org-alba',
          full_name: 'Katarzyna Wiśniewska',
          email: 'k.wisniewska@albalogistics.pl',
          password_hash: makeSaltedSha256Sync('demo', 'c3d4e5f60718293a4b5c6d7e8f90a1b2'),
          role: 'USER',
          created_at: '2026-01-21T08:45:00Z',
        },
        {
          id: 'usr-marek',
          organization_id: 'org-alba',
          full_name: 'Marek Kowalski',
          email: 'marek.kowalski@albalogistics.pl',
          password_hash: makeSaltedSha256Sync('demo', 'd4e5f60718293a4b5c6d7e8f90a1b2c3'),
          role: 'ORG_ADMIN',
          created_at: '2026-01-12T08:40:00Z',
        },
        {
          id: 'usr-super',
          organization_id: 'org-euronet',
          full_name: 'Tomasz Wójcik',
          email: 'admin@euronet.net.pl',
          password_hash: makeSaltedSha256Sync('demo', 'e5f60718293a4b5c6d7e8f90a1b2c3d4'),
          role: 'SUPER_ADMIN',
          created_at: '2026-01-01T08:05:00Z',
        },
      ],

      group_members: [
        { group_id: 'grp-alba-biuro', user_id: 'usr-anna', joined_at: '2026-01-18T10:00:00Z' },
        { group_id: 'grp-alba-biuro', user_id: 'usr-piotr', joined_at: '2026-01-19T11:20:00Z' },
        { group_id: 'grp-alba-it', user_id: 'usr-katarzyna', joined_at: '2026-01-21T08:45:00Z' },
        { group_id: 'grp-alba-it', user_id: 'usr-marek', joined_at: '2026-01-12T08:45:00Z' },
      ],

      courses: [
        {
          id: 'crs-iso-27001',
          slug: 'podstawy-bezpieczenstwa-informacji-iso27001',
          title: 'Podstawy Bezpieczeństwa Informacji (ISO/IEC 27001)',
          description:
            'Kluczowe zasady Systemu Zarządzania Bezpieczeństwem Informacji: triada CIA, czyste biurko i ekran, klasyfikacja dokumentów oraz reagowanie na incydenty i phishing.',
          level: 'Podstawowy',
          duration_minutes: 30,
          clause_summary: 'Klauzula 7.3, A.6.3, A.7.7, A.5.12, A.6.8',
          questions_to_draw: 6,
          pass_threshold: 80,
          version: 'v1.0',
          is_active: true,
          media_type: 'VIDEO',
          media_url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
          media_title: 'Wprowadzenie do ISO/IEC 27001 — nagranie ze szkolenia',
          media_poster_url: null,
          live_starts_at: null,
          live_status: 'SCHEDULED',
          content_json: [
            {
              id: 'sec-1',
              code: '01 · Klauzula 4.4 i 7.3',
              title: 'Czym jest SZBI i dlaczego dotyczy każdego pracownika',
              paragraphs: [
                'System Zarządzania Bezpieczeństwem Informacji (SZBI) zgodny z ISO/IEC 27001:2022 to zbiór spójnych zasad, procesów i odpowiedzialności chroniących dane firmy w każdej formie — w systemach IT, chmurze, poczcie elektronicznej oraz na wydrukach papierowych.',
                'Zgodnie z Klauzulą 7.3 normy każdy pracownik i współpracownik powinien znać politykę bezpieczeństwa informacji, rozumieć swój wpływ na skuteczność SZBI oraz konsekwencje naruszenia obowiązujących zasad. Bezpieczeństwo opiera się na trzech filarach (triadzie CIA): poufności (dostęp wyłącznie dla uprawnionych), integralności (ochrona przed nieautoryzowaną zmianą danych) oraz dostępności (stabilny dostęp do systemów w czasie pracy).',
              ],
              points: [
                {
                  label: 'Poufność (Confidentiality)',
                  detail: 'Umowy, cenniki, dane osobowe i dokumentacja sieci są dostępne wyłącznie dla osób posiadających nadane uprawnienia.',
                },
                {
                  label: 'Integralność (Integrity)',
                  detail: 'Dane pozostają dokładne i niezmienione w sposób nieuprawniony — np. numer rachunku bankowego na fakturze.',
                },
                {
                  label: 'Dostępność (Availability)',
                  detail: 'Systemy i dokumenty działają niezawodnie wtedy, kiedy są potrzebne do realizacji procesów firmy.',
                },
              ],
              scenario: {
                title: 'Scenariusz firmowy — poufność przy współpracy z dostawcą',
                text: 'Nowy podwykonawca prosi telefonicznie o szybkie przesłanie wykazu adresów serwerów na prywatną skrzynkę Gmail, „żeby nie czekać na podpisanie umowy NDA”.',
                action: 'Odmów wysyłki do czasu podpisania NDA i skorzystaj wyłącznie z zatwierdzonego służbowego kanału wymiany plików. Pominięcie procedury narusza poufność i stanowi niezgodność podczas audytu SZBI.',
              },
            },
            {
              id: 'sec-2',
              code: '02 · Załącznik A.7.7 i A.6.3',
              title: 'Zasada czystego biurka, czystego ekranu i ochrony dostępów',
              paragraphs: [
                'Zabezpieczenie A.7.7 ogranicza ryzyko nieautoryzowanego wglądu w otwarte sesje komputerowe, wydruki i nośniki wymienne — w biurze, podczas pracy zdalnej oraz w delegacji. Automatyczne wygaszanie ekranu po bezczynności stanowi wyłącznie warstwę awaryjną i nie zastępuje ręcznego blokowania stanowiska.',
                'Równie istotna jest ochrona indywidualnych poświadczeń (A.5.15, A.5.17): konta i hasła są imienne, nie wolno ich udostępniać współpracownikom, zapisywać na karteczkach przy monitorze ani wielokrotnie używać tych samych haseł w serwisach prywatnych i służbowych.',
              ],
              points: [
                {
                  label: 'Blokada ekranu przy każdym odejściu',
                  detail: 'Stosuj skrót Win + L (Windows) lub Ctrl + Cmd + Q (macOS) za każdym razem, gdy odchodzisz od stanowiska — nawet na minutę.',
                },
                {
                  label: 'Wydruki i dokumentacja papierowa',
                  detail: 'Odbieraj dokumenty od razu ze współdzielonej drukarki (wydruk podążający na PIN/kartę), a zbędne wydruki z danymi niszcz w niszczarce.',
                },
                {
                  label: 'Indywidualna rozliczalność dostępów',
                  detail: 'Nigdy nie loguj się na konto kolegi z zespołu ani nie podawaj własnego hasła i kodów MFA — również działowi IT.',
                },
              ],
              scenario: {
                title: 'Scenariusz firmowy — wydruk na wspólnej drukarce',
                text: 'Wracasz z przerwy i zauważasz na drukarce biurowej wydruk zestawienia wynagrodzeń. W korytarzu przebywa w tym czasie zewnętrzny serwisant klimatyzacji.',
                action: 'Zabezpiecz wydruk (odwróć tekstem do dołu bez przeglądania treści), przekaż właścicielowi lub działowi HR, a zdarzenie zgłoś jako incydent naruszenia zasady czystego biurka (A.7.7).',
              },
            },
            {
              id: 'sec-3',
              code: '03 · Załącznik A.5.12 i A.5.13',
              title: 'Klasyfikacja informacji i bezpieczne przesyłanie plików',
              paragraphs: [
                'Właściwa klasyfikacja dokumentów (A.5.12) i ich oznaczanie (A.5.13) sprawia, że każdy odbiorca od razu wie, w jaki sposób przechowywać, przesyłać i archiwizować dany plik. Za nadanie klasy odpowiada autor lub właściciel dokumentu już na etapie jego tworzenia.',
                'W typowym SZBI stosuje się cztery poziomy: Publiczne, Wewnętrzne (poziom domyślny dla materiałów bez oznaczenia), Poufne (umowy, dane osobowe, cenniki indywidualne, dokumentacja techniczna) oraz Ściśle poufne (klucze kryptograficzne, raporty z testów penetracyjnych, dokumenty strategiczne).',
              ],
              points: [
                {
                  label: 'Domyślna klasa: Wewnętrzne',
                  detail: 'Jeśli dokument nie został wyraźnie zatwierdzony jako „Publiczne”, nie wolno go publikować ani wysyłać poza firmę bez podstawy biznesowej.',
                },
                {
                  label: 'Przesyłanie plików poufnych na zewnątrz',
                  detail: 'Stosuj szyfrowany link z datą wygaśnięcia albo zaszyfrowane archiwum, przekazując hasło osobnym kanałem komunikacji (np. SMS).',
                },
                {
                  label: 'Zakaz prywatnych chmur i nośników',
                  detail: 'Nie kopiuj dokumentów służbowych na prywatne dyski w chmurze ani nieszyfrowane pendrive’y.',
                },
              ],
              scenario: {
                title: 'Scenariusz firmowy — wysyłka umowy do klienta',
                text: 'Klient prosi o szybkie przesłanie projektu umowy z załącznikiem zawierającym dane osobowe oraz konfigurację sieci jako zwykły załącznik PDF.',
                action: 'Oznacz plik jako „Poufne”, zaszyfruj archiwum (lub użyj zatwierdzonego portalu wymiany plików) i przekaż hasło osobnym kanałem (SMS lub telefonicznie).',
              },
            },
            {
              id: 'sec-4',
              code: '04 · Załącznik A.6.8, A.5.24 i NIS2',
              title: 'Phishing, socjotechnika i zgłaszanie incydentów w 3 krokach',
              paragraphs: [
                'Incydentem bezpieczeństwa jest nie tylko włamanie czy ransomware, lecz każde zdarzenie naruszające poufność, integralność lub dostępność informacji — w tym omyłkowa wysyłka e-maila do niewłaściwego odbiorcy, utrata służbowego telefonu czy podanie hasła na fałszywej stronie logowania.',
                'Czas reakcji ma znaczenie prawne i operacyjne: naruszenie danych osobowych może wymagać zgłoszenia do UODO w ciągu 72 godzin, a incydent poważny w ramach dyrektywy NIS2 / uKSC wymaga przekazania wczesnego ostrzeżenia do CSIRT już w ciągu 24 godzin. W organizacji obowiązuje kultura zgłaszania bez obwiniania.',
              ],
              points: [
                {
                  label: 'Krok 1 — Zabezpiecz i nie zacieraj śladów',
                  detail: 'Przy podejrzeniu złośliwego oprogramowania odłącz komputer od sieci (Wi-Fi/LAN), ale nie usuwaj podejrzanych maili ani logów.',
                },
                {
                  label: 'Krok 2 — Zgłoś incydent w ciągu 15 minut',
                  detail: 'Powiadom Service Desk lub zespół bezpieczeństwa IT oficjalnym kanałem, podając czas zdarzenia i zakres potencjalnie dotkniętych danych.',
                },
                {
                  label: 'Krok 3 — Komunikację zewnętrzną prowadzi zespół incydentowy',
                  detail: 'Nie informuj samodzielnie klientów, mediów ani organów nadzorczych — ocenę notyfikacji RODO i NIS2 prowadzi Pełnomocnik SZBI / IOD i zarząd.',
                },
              ],
              scenario: {
                title: 'Scenariusz firmowy — podanie hasła na fałszywej stronie',
                text: 'W pośpiechu wpisałeś dane logowania Microsoft 365 na stronie z maila o „wygasającej skrzynce”. Po chwili zauważyłeś podejrzaną domenę w pasku adresu.',
                action: 'Nie ukrywaj zdarzenia. Natychmiast zgłoś incydent do działu IT/Security, aby unieważnić aktywną sesję, zresetować hasło i zweryfikować logowania z nieznanych lokalizacji.',
              },
            },
          ],
        },
        {
          id: 'crs-nis2-awareness',
          slug: 'nis2-i-reagowanie-na-incydenty',
          title: 'NIS2, uKSC i reagowanie na incydenty w organizacji',
          description:
            'Praktyczne wprowadzenie do obowiązków wynikających z dyrektywy NIS2 i nowelizacji uKSC: klasyfikacja incydentów poważnych, terminy 24h / 72h oraz rola kadry zarządzającej.',
          level: 'Wdrożeniowy',
          duration_minutes: 25,
          clause_summary: 'NIS2 Art. 20–23, A.5.24, A.5.26',
          questions_to_draw: 4,
          pass_threshold: 75,
          version: 'v1.0',
          is_active: true,
          media_type: 'LIVE',
          media_url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
          media_title: 'Transmisja na żywo z prowadzącym: Wdrożenie NIS2 i raportowanie 24h',
          media_poster_url: null,
          live_starts_at: '2026-12-22T10:00',
          live_status: 'SCHEDULED',
          content_json: [
            {
              id: 'nis-1',
              code: '01 · NIS2 Art. 20',
              title: 'Odpowiedzialność organów zarządzających i zakres uKSC',
              paragraphs: [
                'Dyrektywa NIS2 wzmacnia wymagania w zakresie cyberbezpieczeństwa podmiotów kluczowych i ważnych. Organy zarządzające zatwierdzają środki zarządzania ryzykiem, nadzorują ich wdrażanie oraz przechodzą regularne szkolenia z zakresu cyberbezpieczeństwa.',
              ],
              points: [
                {
                  label: 'Nadzór zarządu',
                  detail: 'Kierownictwo odpowiada za przydzielenie zasobów i regularny przegląd skuteczności środków bezpieczeństwa.',
                },
                {
                  label: 'Bezpieczeństwo łańcucha dostaw',
                  detail: 'Organizacja ocenia ryzyko kluczowych dostawców IT i wprowadza wymagania bezpieczeństwa do umów.',
                },
              ],
              scenario: {
                title: 'Scenariusz firmowy — zmiana dostawcy usług chmurowych',
                text: 'Dział biznesowy chce uruchomić nową aplikację SaaS przetwarzającą dane produkcyjne bez wcześniejszej oceny ryzyka dostawcy.',
                action: 'Włącz zespół bezpieczeństwa i Pełnomocnika SZBI przed podpisaniem umowy, aby zweryfikować zgodność dostawcy z wymaganiami ISO 27001 i NIS2.',
              },
            },
            {
              id: 'nis-2',
              code: '02 · NIS2 Art. 23',
              title: 'Ścieżka raportowania incydentów poważnych (24h / 72h / 30 dni)',
              paragraphs: [
                'W przypadku incydentu poważnego podmiot objęty regulacją ma obowiązek przekazania wczesnego ostrzeżenia do właściwego CSIRT w ciągu 24 godzin, pełniejszego zgłoszenia incydentu w ciągu 72 godzin oraz raportu końcowego w terminie do jednego miesiąca.',
              ],
              points: [
                { label: 'Do 24 godzin', detail: 'Wczesne ostrzeżenie do CSIRT ze wskazaniem, czy incydent ma charakter bezprawny lub transgraniczny.' },
                { label: 'Do 72 godzin', detail: 'Aktualizacja zgłoszenia wraz ze wstępną oceną dotkliwości i wskaźnikami kompromitacji (IoC).' },
                { label: 'Do 1 miesiąca', detail: 'Raport końcowy z analizą przyczyny źródłowej i wdrożonymi środkami naprawczymi.' },
              ],
              scenario: {
                title: 'Scenariusz firmowy — przestoje kluczowego systemu',
                text: 'W piątek wieczorem dochodzi do niedostępności systemu ERP po podejrzanym zaszyfrowaniu części udziałów sieciowych.',
                action: 'Natychmiast uruchom procedurę incydentową, zaizoluj dotknięte hosty i powiadom koordynatora incydentów, aby nie przekroczyć 24-godzinnego terminu wczesnego ostrzeżenia.',
              },
            },
          ],
        },
        {
          id: 'crs-security-awareness-labs',
          slug: 'warsztaty-security-awareness',
          title: 'Warsztaty praktyczne: Security Awareness',
          description:
            'Zestaw krótkich, interaktywnych ćwiczeń z codziennego bezpieczeństwa informacji w organizacji — bez suchych definicji.',
          course_format: 'WORKSHOP',
          level: 'Praktyczny',
          duration_minutes: 50,
          clause_summary: 'A.6.3 · A.7.7 · A.5.12 · A.6.8 · A.5.17 · 5 warsztatów praktycznych',
          questions_to_draw: 0,
          pass_threshold: 100,
          version: 'v1.0',
          is_active: true,
          media_type: 'NONE',
          media_url: null,
          media_title: null,
          media_poster_url: null,
          live_starts_at: null,
          live_status: 'SCHEDULED',
          content_json: [],
        },
      ],

      group_courses: [
        { group_id: 'grp-alba-biuro', course_id: 'crs-iso-27001', assigned_at: '2026-01-15T09:00:00Z' },
        { group_id: 'grp-alba-biuro', course_id: 'crs-security-awareness-labs', assigned_at: '2026-01-15T09:30:00Z' },
        { group_id: 'grp-alba-biuro', course_id: 'crs-nis2-awareness', assigned_at: '2026-01-16T09:00:00Z' },
        { group_id: 'grp-alba-it', course_id: 'crs-iso-27001', assigned_at: '2026-01-15T09:00:00Z' },
        { group_id: 'grp-alba-it', course_id: 'crs-security-awareness-labs', assigned_at: '2026-01-15T09:30:00Z' },
        { group_id: 'grp-alba-it', course_id: 'crs-nis2-awareness', assigned_at: '2026-01-15T09:00:00Z' },
      ],

      // 12 scenario questions for ISO 27001 flagship course + 5 for NIS2 course
      questions: [
        {
          id: 'q-iso-01',
          course_id: 'crs-iso-27001',
          question_text: 'Nieuprawniona osoba zmieniła numer rachunku bankowego na fakturze PDF przechowywanej na udziale sieciowym. Który filar triady CIA został bezpośrednio naruszony?',
          options_json: [
            'Integralność — dane zostały zmodyfikowane bez autoryzacji.',
            'Wyłącznie dostępność, ponieważ odbiorca musi poprawić plik.',
            'Żaden, jeżeli połączenie z serwerem było szyfrowane.',
            'Wyłącznie rozliczalność zewnętrznego dostawcy poczty.',
          ],
          correct_index: 0,
          explanation: 'Integralność (Integrity) chroni dokładność i kompletność informacji przed nieautoryzowaną zmianą.',
          tag: 'Klauzula 4.4',
        },
        {
          id: 'q-iso-02',
          course_id: 'crs-iso-27001',
          question_text: 'Odchodzisz od biurka na 3 minuty po kawę, a Twój komputer ma włączoną automatyczną blokadę ekranu po 5 minutach. Jak powinieneś postąpić zgodnie z A.7.7?',
          options_json: [
            'Zostawić komputer otwarty, bo 3 minuty to zbyt krótko na incydent.',
            'Zablokować ekran ręcznie przed odejściem (Win + L lub Ctrl + Cmd + Q).',
            'Zminimalizować tylko program pocztowy i zostawić aktywną sesję.',
            'Wyłączyć sam monitor przyciskiem zasilania bez blokowania systemu.',
          ],
          correct_index: 1,
          explanation: 'Zabezpieczenie A.7.7 wymaga ręcznego blokowania sesji przy każdym opuszczeniu stanowiska; automatyczny wygaszacz to jedynie mechanizm zapasowy.',
          tag: 'A.7.7',
        },
        {
          id: 'q-iso-03',
          course_id: 'crs-iso-27001',
          question_text: 'Na współdzielonej drukarce biurowej zauważasz pozostawiony wydruk z danymi osobowymi klientów, a po korytarzu porusza się zewnętrzny serwisant. Co robisz w pierwszej kolejności?',
          options_json: [
            'Zostawiasz kartki na miejscu, aby właściciel sam je odebrał.',
            'Robisz zdjęcie wydruku prywatnym telefonem i wysyłasz na czat działu.',
            'Zabezpieczasz wydruk tekstem do dołu, przekazujesz właścicielowi lub do szafki i zgłaszasz naruszenie czystego biurka.',
            'Wyrzucasz wydruk w całości do zwykłego kosza na makulaturę.',
          ],
          correct_index: 2,
          explanation: 'Niezwłoczne zabezpieczenie dokumentu i zgłoszenie naruszenia zasady czystego biurka (A.7.7) zapobiega wyciekowi danych osobowych.',
          tag: 'A.7.7',
        },
        {
          id: 'q-iso-04',
          course_id: 'crs-iso-27001',
          question_text: 'Co należy zrobić z niepotrzebnym roboczym wydrukiem zawierającym indywidualną wycenę i dane kontaktowe klienta?',
          options_json: [
            'Wykorzystać niezadrukowaną stronę jako brudnopis na spotkaniu.',
            'Zniszczyć w niszczarce lub umieścić w zamykanym pojemniku na dokumenty poufne.',
            'Przedrzeć na pół i wrzucić do otwartego kosza obok biurka.',
            'Zabrać do domu i wyrzucić do przydomowego pojemnika na papier.',
          ],
          correct_index: 1,
          explanation: 'Dokumenty zawierające informacje wewnętrzne lub poufne wymagają trwałego zniszczenia uniemożliwiającego odtworzenie treści.',
          tag: 'A.7.7',
        },
        {
          id: 'q-iso-05',
          course_id: 'crs-iso-27001',
          question_text: 'Współpracownik z Twojego działu jest na urlopie, a klient pilnie potrzebuje pliku z jego konta. Ktoś proponuje zadzwonić po hasło kolegi. Jak reagujesz?',
          options_json: [
            'Logujesz się jednorazowo na konto kolegi i natychmiast się wylogowujesz.',
            'Odmawiasz użycia cudzego hasła i występujesz do przełożonego lub IT o autoryzowany dostęp tymczasowy.',
            'Prosisz kolegę o wysłanie hasła SMS-em, żeby nie zapisywać go w mailu.',
            'Zmieniasz jego hasło po zalogowaniu, aby zachować bezpieczeństwo.',
          ],
          correct_index: 1,
          explanation: 'Zgodnie z A.5.15 i A.5.17 poświadczenia są ściśle indywidualne. Korzystanie z cudzego konta łamie zasadę rozliczalności.',
          tag: 'A.5.15',
        },
        {
          id: 'q-iso-06',
          course_id: 'crs-iso-27001',
          question_text: 'Otrzymujesz dokument firmowy bez jawnej etykiety klasyfikacji. Jaką klasę należy przyjąć domyślnie zgodnie z dobrymi praktykami A.5.12?',
          options_json: [
            'Publiczne — dopóki właściciel nie wskaże ograniczeń.',
            'Wewnętrzne — dokumentu nie wolno swobodnie udostępniać poza firmę.',
            'Brak klasy — dokumenty robocze nie podlegają SZBI.',
            'Publiczne, o ile plik jest w formacie PDF.',
          ],
          correct_index: 1,
          explanation: 'Dokumenty nieoznaczone jako publiczne traktuje się domyślnie co najmniej jako Wewnętrzne, aby uniknąć przypadkowego ujawnienia.',
          tag: 'A.5.12',
        },
        {
          id: 'q-iso-07',
          course_id: 'crs-iso-27001',
          question_text: 'Musisz przesłać zewnętrznemu kontrahentowi plik „Poufne” z umową i danymi kontaktowymi. Który sposób przekazania jest właściwy?',
          options_json: [
            'Wysłanie niezaszyfrowanego załącznika z prywatnej skrzynki e-mail.',
            'Umieszczenie pliku w publicznym folderze chmurowym z linkiem bez hasła.',
            'Szyfrowany link z datą wygaśnięcia lub zaszyfrowane archiwum z hasłem przekazanym osobnym kanałem (np. SMS).',
            'Wysłanie archiwum ZIP i podanie hasła w tej samej wiadomości e-mail.',
          ],
          correct_index: 2,
          explanation: 'Przekazanie hasła osobnym kanałem (out-of-band) lub użycie szyfrowanego portalu z wygasaniem chroni dane poufne w razie przechwycenia poczty.',
          tag: 'A.5.13',
        },
        {
          id: 'q-iso-08',
          course_id: 'crs-iso-27001',
          question_text: 'Omyłkowo wysłałeś arkusz Excel z danymi klientów do innego kontrahenta. Odbiorca odpisał, że usunął wiadomość. Czy nadal musisz zgłosić to zdarzenie?',
          options_json: [
            'Nie — skoro odbiorca potwierdził usunięcie, incydent przestał istnieć.',
            'Tak — doszło do nieautoryzowanego ujawnienia danych i zdarzenie wymaga zgłoszenia zgodnie z A.6.8.',
            'Tylko wtedy, gdy plik zawierał więcej niż 500 wierszy danych.',
            'Dopiero na koniec kwartału podczas przeglądu zarządzania.',
          ],
          correct_index: 1,
          explanation: 'Każde przypadkowe ujawnienie danych osobie nieuprawnionej jest incydentem bezpieczeństwa i wymaga oceny m.in. pod kątem 72-godzinnego terminu RODO.',
          tag: 'A.6.8',
        },
        {
          id: 'q-iso-09',
          course_id: 'crs-iso-27001',
          question_text: 'W pośpiechu wpisałeś służbowe hasło na fałszywej stronie logowania z maila phishingowego. Co należy zrobić natychmiast?',
          options_json: [
            'Usunąć podejrzanego maila z kosza i nikomu o tym nie mówić.',
            'Poczekać do jutra, aby sprawdzić, czy na koncie pojawi się nietypowa aktywność.',
            'Niezwłocznie zgłosić incydent do IT/Security, zmienić hasło i unieważnić aktywne sesje.',
            'Wyłącznie wyczyścić historię przeglądarki na laptopie.',
          ],
          correct_index: 2,
          explanation: 'Szybkie zgłoszenie umożliwia zespołowi IT unieważnienie przejętych tokenów sesji i zatrzymanie ataku zanim dojdzie do wycieku danych.',
          tag: 'A.6.8',
        },
        {
          id: 'q-iso-10',
          course_id: 'crs-iso-27001',
          question_text: 'Podejrzewasz infekcję złośliwym oprogramowaniem (ransomware) na służbowym laptopie. Jakie działanie podejmujesz w pierwszym kroku?',
          options_json: [
            'Odłączasz komputer od sieci (Wi-Fi / kabel) bez zacierania śladów i natychmiast dzwonisz na linię incydentową IT.',
            'Kopiujesz ważne pliki na prywatny pendrive, aby uratować swoją pracę.',
            'Kasujesz podejrzane załączniki i wielokrotnie restartujesz system.',
            'Wysyłasz informację o ataku bezpośrednio do wszystkich klientów z własnej skrzynki.',
          ],
          correct_index: 0,
          explanation: 'Odizolowanie urządzenia od sieci blokuje rozprzestrzenianie szyfrowania na zasoby firmowe, a zachowanie śladów wspiera analizę powłamaniową (A.5.28).',
          tag: 'A.5.24',
        },
        {
          id: 'q-iso-11',
          course_id: 'crs-iso-27001',
          question_text: 'Kto w organizacji odpowiada za ewentualne powiadomienie klientów, UODO lub CSIRT po wystąpieniu poważnego incydentu?',
          options_json: [
            'Pracownik, który jako pierwszy zauważył nieprawidłowość.',
            'Wyznaczony zespół ds. incydentów we współpracy z Pełnomocnikiem SZBI / IOD i zarządem.',
            'Dowolny pracownik działu obsługi klienta po otrzymaniu pytania telefonicznego.',
            'Organizacja nie ma obowiązku nikogo informować o incydentach.',
          ],
          correct_index: 1,
          explanation: 'Komunikacja zewnętrzna i notyfikacje prawne (RODO 72h, NIS2 24h) są prowadzone wyłącznie przez uprawniony zespół po analizie skali zdarzenia.',
          tag: 'A.5.24',
        },
        {
          id: 'q-iso-12',
          course_id: 'crs-iso-27001',
          question_text: 'Czego wymaga Klauzula 7.3 (Świadomość) normy ISO/IEC 27001:2022 od osób wykonujących pracę pod nadzorem organizacji?',
          options_json: [
            'Samodzielnej konfiguracji firewalli i systemów kopii zapasowych.',
            'Znajomości polityki bezpieczeństwa, własnego wkładu w skuteczność SZBI oraz konsekwencji nieprzestrzegania wymagań.',
            'Publikowania procedur wewnętrznych na publicznej stronie WWW firmy.',
            'Posiadania imiennego certyfikatu audytora wiodącego przez każdego pracownika.',
          ],
          correct_index: 1,
          explanation: 'Klauzula 7.3 wskazuje wprost trzy elementy świadomości: politykę bezpieczeństwa, własny wkład pracownika i skutki naruszeń SZBI.',
          tag: 'Klauzula 7.3',
        },

        // Questions for secondary NIS2 course
        {
          id: 'q-nis-01',
          course_id: 'crs-nis2-awareness',
          question_text: 'W jakim terminie podmiot objęty dyrektywą NIS2 musi przekazać wczesne ostrzeżenie o incydencie poważnym do właściwego CSIRT?',
          options_json: [
            'W ciągu 24 godzin od powzięcia wiedzy o incydencie poważnym.',
            'W ciągu 14 dni roboczych od zakończenia analizy.',
            'Wyłącznie w raporcie rocznym na koniec roku kalendarzowego.',
            'W ciągu 7 dni kalendarzowych.',
          ],
          correct_index: 0,
          explanation: 'Art. 23 dyrektywy NIS2 ustanawia 24-godzinny termin na przekazanie wczesnego ostrzeżenia do CSIRT.',
          tag: 'NIS2 Art. 23',
        },
        {
          id: 'q-nis-02',
          course_id: 'crs-nis2-awareness',
          question_text: 'Jaki jest termin na przekazanie pełniejszego zgłoszenia incydentu (wraz ze wstępną oceną dotkliwości) zgodnie z NIS2?',
          options_json: [
            'Do 12 godzin.',
            'Do 72 godzin od powzięcia wiedzy o incydencie poważnym.',
            'Do 30 dni od wykrycia.',
            'Nie ma dodatkowego zgłoszenia po wczesnym ostrzeżeniu.',
          ],
          correct_index: 1,
          explanation: 'Drugim etapem raportowania w NIS2 jest zgłoszenie incydentu w ciągu 72 godzin od jego wykrycia.',
          tag: 'NIS2 Art. 23',
        },
        {
          id: 'q-nis-03',
          course_id: 'crs-nis2-awareness',
          question_text: 'Jaką rolę pełni organ zarządzający (zarząd) zgodnie z art. 20 dyrektywy NIS2?',
          options_json: [
            'Może całkowicie scedować odpowiedzialność na zewnętrznego dostawcę IT.',
            'Zatwierdza środki zarządzania ryzykiem, nadzoruje ich wdrażanie oraz uczestniczy w szkoleniach z cyberbezpieczeństwa.',
            'Zajmuje się wyłącznie podpisywaniem faktur za licencje antywirusowe.',
            'Nie podlega żadnym obowiązkom szkoleniowym.',
          ],
          correct_index: 1,
          explanation: 'Art. 20 NIS2 nakłada na organy zarządzające bezpośredni obowiązek nadzoru nad środkami ryzyka i regularnych szkoleń.',
          tag: 'NIS2 Art. 20',
        },
        {
          id: 'q-nis-04',
          course_id: 'crs-nis2-awareness',
          question_text: 'W jakim maksymalnym terminie należy złożyć raport końcowy po zgłoszeniu incydentu poważnego w ramach NIS2?',
          options_json: [
            'W ciągu 48 godzin.',
            'Nie później niż 1 miesiąc od przekazania zgłoszenia incydentu.',
            'W ciągu 6 miesięcy.',
            'Raport końcowy jest dobrowolny.',
          ],
          correct_index: 1,
          explanation: 'Raport końcowy z analizą przyczyny źródłowej i działaniami naprawczymi składa się do 1 miesiąca od zgłoszenia incydentu.',
          tag: 'NIS2 Art. 23',
        },
        {
          id: 'q-nis-05',
          course_id: 'crs-nis2-awareness',
          question_text: 'Dział operacyjny chce wdrożyć nową chmurową aplikację SaaS z danymi firmy bez oceny dostawcy. Jakie działanie jest zgodne z NIS2 i ISO 27001?',
          options_json: [
            'Przeprowadzenie wcześniejszej oceny ryzyka łańcucha dostaw i zapisanie wymogów bezpieczeństwa w umowie.',
            'Uruchomienie aplikacji od razu i przeprowadzenie oceny po roku.',
            'Założenie konta na prywatną kartę służbową bez informowania IT.',
            'Zrezygnowanie z umowy powierzenia przetwarzania danych.',
          ],
          correct_index: 0,
          explanation: 'Bezpieczeństwo łańcucha dostaw (NIS2 Art. 21 oraz ISO A.5.19–A.5.22) wymaga weryfikacji dostawcy przed przekazaniem danych.',
          tag: 'NIS2 Art. 21',
        },
      ],

      exam_attempts: [
        {
          id: 'att-seed-1',
          user_id: 'usr-piotr',
          group_id: 'grp-alba-biuro',
          course_id: 'crs-iso-27001',
          score_percent: 100,
          passed: true,
          answers_json: [],
          started_at: '2026-02-04T09:10:00Z',
          submitted_at: '2026-02-04T09:24:00Z',
        },
        {
          id: 'att-seed-2',
          user_id: 'usr-anna',
          group_id: 'grp-alba-biuro',
          course_id: 'crs-nis2-awareness',
          score_percent: 100,
          passed: true,
          answers_json: [],
          started_at: '2026-02-10T11:00:00Z',
          submitted_at: '2026-02-10T11:14:00Z',
        },
        {
          id: 'att-seed-3',
          user_id: 'usr-katarzyna',
          group_id: 'grp-alba-it',
          course_id: 'crs-iso-27001',
          score_percent: 83,
          passed: true,
          answers_json: [],
          started_at: '2026-02-12T13:20:00Z',
          submitted_at: '2026-02-12T13:33:00Z',
        },
      ],

      certificates: [
        {
          id: 'cert-seed-1',
          user_id: 'usr-piotr',
          organization_id: 'org-alba',
          group_id: 'grp-alba-biuro',
          course_id: 'crs-iso-27001',
          course_version: 'v1.0',
          score_percent: 100,
          certificate_code: 'EG/SZBI/2026/0001',
          issued_at: '2026-02-04T09:24:00Z',
        },
        {
          id: 'cert-seed-2',
          user_id: 'usr-anna',
          organization_id: 'org-alba',
          group_id: 'grp-alba-biuro',
          course_id: 'crs-nis2-awareness',
          course_version: 'v1.0',
          score_percent: 100,
          certificate_code: 'EG/SZBI/2026/0002',
          issued_at: '2026-02-10T11:14:00Z',
        },
        {
          id: 'cert-seed-3',
          user_id: 'usr-katarzyna',
          organization_id: 'org-alba',
          group_id: 'grp-alba-it',
          course_id: 'crs-iso-27001',
          course_version: 'v1.0',
          score_percent: 83,
          certificate_code: 'EG/SZBI/2026/0003',
          issued_at: '2026-02-12T13:33:00Z',
        },
      ],

      // Track users who opened reading material (for "W trakcie" status)
      reading_progress: {},

      // Track practical lab progress per user & course
      phishing_progress: {},
      desk_progress: {},
      classification_progress: {},
      incident_progress: {},
      passwords_progress: {},
    };
  }

  /* ------------------------------------------------------------------------
     Persistence Helpers
     ------------------------------------------------------------------------ */

  function normalizeCourseMedia(course) {
    if (!course) return course;
    if (!course.course_format) {
      course.course_format = course.slug === 'warsztaty-security-awareness' ? 'WORKSHOP' : 'STANDARD';
    }
    if (!course.media_type) course.media_type = 'NONE';
    if (course.media_url === undefined) course.media_url = null;
    if (course.media_title === undefined) course.media_title = null;
    if (course.media_poster_url === undefined) course.media_poster_url = null;
    if (course.live_starts_at === undefined) course.live_starts_at = null;
    if (!course.live_status) course.live_status = 'SCHEDULED';
    return course;
  }

  function loadDb() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.organizations) && Array.isArray(parsed.courses)) {
          let migrated = false;
          parsed.reading_progress = parsed.reading_progress || {};
          parsed.phishing_progress = parsed.phishing_progress || {};
          parsed.desk_progress = parsed.desk_progress || {};
          parsed.classification_progress = parsed.classification_progress || {};
          parsed.incident_progress = parsed.incident_progress || {};
          parsed.passwords_progress = parsed.passwords_progress || {};
          parsed.courses.forEach(normalizeCourseMedia);

          // Auto-seed or upgrade the standalone Security Awareness Workshop course in existing localStorage state
          const existingWorkshop = parsed.courses.find((c) => c.slug === 'warsztaty-security-awareness');
          if (!existingWorkshop) {
            const seed = createSeedDatabase();
            const workshopCourse = seed.courses.find((c) => c.slug === 'warsztaty-security-awareness');
            if (workshopCourse) {
              parsed.courses.push(workshopCourse);
              ['grp-alba-biuro', 'grp-alba-it'].forEach((gid) => {
                if (
                  parsed.groups.some((g) => g.id === gid) &&
                  !parsed.group_courses.some((gc) => gc.group_id === gid && gc.course_id === workshopCourse.id)
                ) {
                  parsed.group_courses.push({
                    group_id: gid,
                    course_id: workshopCourse.id,
                    assigned_at: '2026-01-15T09:30:00Z',
                  });
                }
              });
              migrated = true;
            }
          } else if (existingWorkshop.clause_summary !== 'A.6.3 · A.7.7 · A.5.12 · A.6.8 · A.5.17 · 5 warsztatów praktycznych') {
            existingWorkshop.duration_minutes = 50;
            existingWorkshop.clause_summary = 'A.6.3 · A.7.7 · A.5.12 · A.6.8 · A.5.17 · 5 warsztatów praktycznych';
            migrated = true;
          }

          if (migrated) {
            try {
              window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
            } catch {
              // Ignore storage quota errors
            }
          }
          return parsed;
        }
      }
    } catch {
      // Fallback to in-memory seed
    }
    const seed = createSeedDatabase();
    saveDb(seed);
    return seed;
  }

  let db = null;
  db = loadDb();

  function saveDb(nextDb = db) {
    db = nextDb;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }

  function resetDb() {
    const fresh = createSeedDatabase();
    saveDb(fresh);
    setCurrentUserId(null);
    return fresh;
  }

  function getCurrentUserId() {
    try {
      return window.localStorage.getItem(SESSION_KEY) || null;
    } catch {
      return null;
    }
  }

  function setCurrentUserId(userId) {
    try {
      if (userId) window.localStorage.setItem(SESSION_KEY, userId);
      else window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /* ------------------------------------------------------------------------
     Queries & Domain Actions
     ------------------------------------------------------------------------ */

  const DB = {
    getAll: () => db,
    reset: resetDb,

    getCurrentUser() {
      const id = getCurrentUserId();
      if (!id) return null;
      return db.users.find((u) => u.id === id) || null;
    },

    getOrganization(orgId) {
      return db.organizations.find((o) => o.id === orgId) || null;
    },

    getGroup(groupId) {
      return db.groups.find((g) => g.id === groupId) || null;
    },

    getUserGroups(userId) {
      const ids = db.group_members.filter((m) => m.user_id === userId).map((m) => m.group_id);
      return db.groups.filter((g) => ids.includes(g.id));
    },

    getCourseBySlug(slug) {
      return db.courses.find((c) => c.slug === slug) || null;
    },

    getCourseById(id) {
      return db.courses.find((c) => c.id === id) || null;
    },

    getCourseQuestions(courseId) {
      return db.questions.filter((q) => q.course_id === courseId);
    },

    async login(email, password) {
      const cleanEmail = String(email || '').trim().toLowerCase();
      const rawPassword = String(password || '');
      const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!user) {
        return { ok: false, error: 'Nieprawidłowy adres e-mail lub hasło.' };
      }
      if (!rawPassword) {
        return { ok: false, error: 'Wpisz hasło (dla kont testowych hasło to: demo).' };
      }
      const valid = await verifyPassword(rawPassword, user.password_hash);
      if (!valid) {
        return { ok: false, error: 'Nieprawidłowy adres e-mail lub hasło.' };
      }
      setCurrentUserId(user.id);
      return { ok: true, user };
    },

    loginAsUserId(userId) {
      const user = db.users.find((u) => u.id === userId);
      if (!user) return { ok: false, error: 'Nie znaleziono konta.' };
      setCurrentUserId(user.id);
      return { ok: true, user };
    },

    logout() {
      setCurrentUserId(null);
    },

    async joinByCode({ fullName, email, joinCode, password, passwordConfirm }) {
      const cleanName = String(fullName || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cleanCode = String(joinCode || '').trim().toUpperCase();
      const rawPass = String(password || '');
      const rawConfirm = String(passwordConfirm || '');

      if (cleanName.length < 3) {
        return { ok: false, error: 'Podaj imię i nazwisko (minimum 3 znaki).' };
      }
      if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
        return { ok: false, error: 'Podaj poprawny służbowy adres e-mail.' };
      }
      if (rawPass.length < 8) {
        return { ok: false, error: 'Hasło musi mieć co najmniej 8 znaków.' };
      }
      if (rawPass !== rawConfirm) {
        return { ok: false, error: 'Wpisane hasła nie są identyczne.' };
      }

      const group = db.groups.find((g) => g.join_code.toUpperCase() === cleanCode);
      if (!group) {
        return {
          ok: false,
          error: 'Nieprawidłowy kod grupy. Sprawdź kod u administratora (np. ALBA-BIURO-2026 lub ALBA-IT-2026).',
        };
      }

      const existing = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (existing) {
        return {
          ok: false,
          error: 'Konto z tym adresem e-mail już istnieje. Zaloguj się na stronie /login.',
        };
      }

      const now = new Date().toISOString();
      const passwordHash = await hashPassword(rawPass);

      const user = {
        id: uid('usr'),
        organization_id: group.organization_id,
        full_name: cleanName,
        email: cleanEmail,
        password_hash: passwordHash,
        role: 'USER',
        created_at: now,
      };
      db.users.push(user);

      db.group_members.push({
        group_id: group.id,
        user_id: user.id,
        joined_at: now,
      });

      saveDb();
      setCurrentUserId(user.id);
      return { ok: true, user, group };
    },

    updateProfile({ userId, fullName }) {
      const cleanName = String(fullName || '').trim();
      if (cleanName.length < 3) {
        return { ok: false, error: 'Imię i nazwisko musi mieć co najmniej 3 znaki.' };
      }
      const user = db.users.find((u) => u.id === userId);
      if (!user) return { ok: false, error: 'Nie znaleziono użytkownika.' };
      user.full_name = cleanName;
      saveDb();
      return { ok: true, user };
    },

    async changePassword({ userId, currentPassword, newPassword, confirmPassword }) {
      const user = db.users.find((u) => u.id === userId);
      if (!user) return { ok: false, error: 'Nie znaleziono użytkownika.' };

      const cur = String(currentPassword || '');
      const next = String(newPassword || '');
      const conf = String(confirmPassword || '');

      if (!cur) {
        return { ok: false, error: 'Wpisz obecne hasło.' };
      }
      const matchesCurrent = await verifyPassword(cur, user.password_hash);
      if (!matchesCurrent) {
        return { ok: false, error: 'Obecne hasło jest nieprawidłowe.' };
      }
      if (next.length < 8) {
        return { ok: false, error: 'Nowe hasło musi mieć co najmniej 8 znaków.' };
      }
      if (next !== conf) {
        return { ok: false, error: 'Nowe hasło i jego powtórzenie nie są zgodne.' };
      }

      user.password_hash = await hashPassword(next);
      saveDb();
      return { ok: true };
    },

    markCourseStarted(userId, courseId) {
      if (!userId || !courseId) return;
      const key = `${userId}::${courseId}`;
      if (!db.reading_progress[key]) {
        db.reading_progress[key] = new Date().toISOString();
        saveDb();
      }
    },

    getPhishingProgress(userId, courseId) {
      const key = `${userId || 'guest'}::${courseId}`;
      return (db.phishing_progress && db.phishing_progress[key]) || null;
    },

    savePhishingProgress(userId, courseId, payload) {
      const key = `${userId || 'guest'}::${courseId}`;
      db.phishing_progress = db.phishing_progress || {};
      db.phishing_progress[key] = {
        ...payload,
        updated_at: new Date().toISOString(),
      };
      saveDb();
      return db.phishing_progress[key];
    },

    resetPhishingProgress(userId, courseId) {
      const key = `${userId || 'guest'}::${courseId}`;
      if (db.phishing_progress && db.phishing_progress[key]) {
        delete db.phishing_progress[key];
        saveDb();
      }
    },

    getDeskProgress(userId, courseId) {
      const key = `${userId || 'guest'}::${courseId}`;
      return (db.desk_progress && db.desk_progress[key]) || null;
    },

    saveDeskProgress(userId, courseId, payload) {
      const key = `${userId || 'guest'}::${courseId}`;
      db.desk_progress = db.desk_progress || {};
      db.desk_progress[key] = {
        ...payload,
        updated_at: new Date().toISOString(),
      };
      saveDb();
      return db.desk_progress[key];
    },

    resetDeskProgress(userId, courseId) {
      const key = `${userId || 'guest'}::${courseId}`;
      if (db.desk_progress && db.desk_progress[key]) {
        delete db.desk_progress[key];
        saveDb();
      }
    },

    getClassificationProgress(userId, courseId) {
      const key = `${userId || 'guest'}::${courseId}`;
      return (db.classification_progress && db.classification_progress[key]) || null;
    },

    saveClassificationProgress(userId, courseId, payload) {
      const key = `${userId || 'guest'}::${courseId}`;
      db.classification_progress = db.classification_progress || {};
      db.classification_progress[key] = {
        ...payload,
        updated_at: new Date().toISOString(),
      };
      saveDb();
      return db.classification_progress[key];
    },

    resetClassificationProgress(userId, courseId) {
      const key = `${userId || 'guest'}::${courseId}`;
      if (db.classification_progress && db.classification_progress[key]) {
        delete db.classification_progress[key];
        saveDb();
      }
    },

    getIncidentProgress(userId, courseId) {
      const key = `${userId || 'guest'}::${courseId}`;
      return (db.incident_progress && db.incident_progress[key]) || null;
    },

    saveIncidentProgress(userId, courseId, payload) {
      const key = `${userId || 'guest'}::${courseId}`;
      db.incident_progress = db.incident_progress || {};
      db.incident_progress[key] = {
        ...payload,
        updated_at: new Date().toISOString(),
      };
      saveDb();
      return db.incident_progress[key];
    },

    resetIncidentProgress(userId, courseId) {
      const key = `${userId || 'guest'}::${courseId}`;
      if (db.incident_progress && db.incident_progress[key]) {
        delete db.incident_progress[key];
        saveDb();
      }
    },

    getPasswordsProgress(userId, courseId) {
      const key = `${userId || 'guest'}::${courseId}`;
      return (db.passwords_progress && db.passwords_progress[key]) || null;
    },

    savePasswordsProgress(userId, courseId, payload) {
      const key = `${userId || 'guest'}::${courseId}`;
      db.passwords_progress = db.passwords_progress || {};
      db.passwords_progress[key] = {
        ...payload,
        updated_at: new Date().toISOString(),
      };
      saveDb();
      return db.passwords_progress[key];
    },

    resetPasswordsProgress(userId, courseId) {
      const key = `${userId || 'guest'}::${courseId}`;
      if (db.passwords_progress && db.passwords_progress[key]) {
        delete db.passwords_progress[key];
        saveDb();
      }
    },

    getUserAssignedCourses(userId) {
      const user = db.users.find((u) => u.id === userId);
      if (!user) return [];

      const memberGroupIds = db.group_members
        .filter((m) => m.user_id === userId)
        .map((m) => m.group_id);

      let courseEntries = [];
      if (user.role === 'SUPER_ADMIN') {
        courseEntries = db.courses
          .filter((c) => c.is_active)
          .map((course) => ({ course, group: null }));
      } else {
        const seen = new Set();
        db.group_courses
          .filter((gc) => memberGroupIds.includes(gc.group_id))
          .forEach((gc) => {
            if (seen.has(gc.course_id)) return;
            const course = db.courses.find((c) => c.id === gc.course_id && c.is_active);
            const group = db.groups.find((g) => g.id === gc.group_id) || null;
            if (course) {
              seen.add(gc.course_id);
              courseEntries.push({ course, group });
            }
          });
      }

      return courseEntries.map(({ course, group }) => {
        if (course.course_format === 'WORKSHOP') {
          const phish = this.getPhishingProgress(userId, course.id);
          const desk = this.getDeskProgress(userId, course.id);
          const cls = this.getClassificationProgress(userId, course.id);
          const inc = this.getIncidentProgress(userId, course.id);
          const pwd = this.getPasswordsProgress(userId, course.id);
          const phishDone = Boolean(phish && phish.completed);
          const deskDone = Boolean(desk && desk.completed);
          const clsDone = Boolean(cls && cls.completed);
          const incDone = Boolean(inc && inc.completed);
          const pwdDone = Boolean(pwd && pwd.completed);
          const completedModules =
            (phishDone ? 1 : 0) +
            (deskDone ? 1 : 0) +
            (clsDone ? 1 : 0) +
            (incDone ? 1 : 0) +
            (pwdDone ? 1 : 0);
          const hasAnyActivity =
            Boolean(db.reading_progress[`${userId}::${course.id}`]) ||
            Boolean(phish && Object.keys(phish.decisions || {}).length > 0) ||
            Boolean(desk && Array.isArray(desk.checkedIds) && desk.checkedIds.length > 0) ||
            Boolean(cls && Object.keys(cls.assignments || {}).length > 0) ||
            Boolean(inc && (inc.completed || inc.score !== undefined)) ||
            Boolean(pwd && (pwd.completed || pwd.score !== undefined));

          let status = 'Nie rozpoczęto';
          if (completedModules === 5) {
            status = 'Zaliczono';
          } else if (completedModules > 0 || hasAnyActivity) {
            status = 'W trakcie';
          }

          let bestScore = null;
          if (completedModules === 5) {
            const pTotal = phish.total || 6;
            const dTotal = desk.totalMistakes || 5;
            const cTotal = cls.total || 8;
            const iTotal = inc.total || 3;
            const pwTotal = pwd.total || 2;
            bestScore = Math.round(
              (((phish.score || 0) +
                (desk.foundMistakes || 0) +
                (cls.score || 0) +
                (inc.score || 0) +
                (pwd.score || 0)) /
                (pTotal + dTotal + cTotal + iTotal + pwTotal)) *
                100
            );
          }

          return {
            course,
            group,
            status,
            attemptsCount: completedModules,
            completedModules,
            totalModules: 5,
            bestScore,
            latestAttempt: null,
            certificate: null,
          };
        }

        const attempts = db.exam_attempts
          .filter((a) => a.user_id === userId && a.course_id === course.id)
          .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));

        const cert = db.certificates
          .filter((c) => c.user_id === userId && c.course_id === course.id)
          .sort((a, b) => b.issued_at.localeCompare(a.issued_at))[0] || null;

        const startedReading = Boolean(db.reading_progress[`${userId}::${course.id}`]);

        let status = 'Nie rozpoczęto';
        if (cert || attempts.some((a) => a.passed)) {
          status = 'Zaliczono';
        } else if (attempts.length > 0 || startedReading) {
          status = 'W trakcie';
        }

        const bestScore = attempts.length
          ? Math.max(...attempts.map((a) => a.score_percent))
          : null;

        return {
          course,
          group,
          status,
          attemptsCount: attempts.length,
          bestScore,
          latestAttempt: attempts[0] || null,
          certificate: cert,
        };
      });
    },

    getUserCertificates(userId) {
      return db.certificates
        .filter((c) => c.user_id === userId)
        .sort((a, b) => b.issued_at.localeCompare(a.issued_at))
        .map((cert) => ({
          ...cert,
          user: db.users.find((u) => u.id === cert.user_id) || null,
          organization: db.organizations.find((o) => o.id === cert.organization_id) || null,
          group: db.groups.find((g) => g.id === cert.group_id) || null,
          course: db.courses.find((c) => c.id === cert.course_id) || null,
        }));
    },

    getCertificateById(certId) {
      const cert = db.certificates.find((c) => c.id === certId);
      if (!cert) return null;
      return {
        ...cert,
        user: db.users.find((u) => u.id === cert.user_id) || null,
        organization: db.organizations.find((o) => o.id === cert.organization_id) || null,
        group: db.groups.find((g) => g.id === cert.group_id) || null,
        course: db.courses.find((c) => c.id === cert.course_id) || null,
      };
    },

    /* ----------------------------------------------------------------------
       Exam Pool Draw & Submission
       ---------------------------------------------------------------------- */

    drawExam(courseId) {
      const course = db.courses.find((c) => c.id === courseId);
      if (!course) return null;

      const pool = db.questions.filter((q) => q.course_id === courseId);
      const count = Math.min(course.questions_to_draw, pool.length);
      const picked = shuffle(pool).slice(0, count);

      // Shuffle 4 options for every drawn question while preserving correct mapping
      const preparedQuestions = picked.map((q) => {
        const indexedOptions = q.options_json.map((text, origIdx) => ({
          text,
          isCorrect: origIdx === q.correct_index,
        }));
        const shuffledOptions = shuffle(indexedOptions);
        const correctShuffledIndex = shuffledOptions.findIndex((o) => o.isCorrect);

        return {
          question_id: q.id,
          question_text: q.question_text,
          options: shuffledOptions.map((o) => o.text),
          correct_shuffled_index: correctShuffledIndex,
          explanation: q.explanation,
          tag: q.tag,
        };
      });

      return {
        courseId: course.id,
        startedAt: new Date().toISOString(),
        questions: preparedQuestions,
        answers: {}, // { [question_id]: selectedShuffledIndex }
      };
    },

    nextCertificateCode() {
      const year = new Date().getFullYear();
      const prefix = `EG/SZBI/${year}/`;
      const existingNums = db.certificates
        .map((c) => c.certificate_code)
        .filter((code) => code.startsWith(prefix))
        .map((code) => Number(code.slice(prefix.length)))
        .filter((n) => Number.isFinite(n));
      const next = (existingNums.length ? Math.max(...existingNums) : 0) + 1;
      return `${prefix}${String(next).padStart(4, '0')}`;
    },

    submitExamAttempt({ userId, courseId, examSession }) {
      const user = db.users.find((u) => u.id === userId);
      const course = db.courses.find((c) => c.id === courseId);
      if (!user || !course || !examSession) return null;

      const userGroups = this.getUserGroups(userId);
      const matchingGroup =
        userGroups.find((g) =>
          db.group_courses.some((gc) => gc.group_id === g.id && gc.course_id === courseId)
        ) || userGroups[0] || null;

      let correctCount = 0;
      const evaluatedAnswers = examSession.questions.map((q) => {
        const chosenIdx = examSession.answers[q.question_id];
        const isCorrect = chosenIdx === q.correct_shuffled_index;
        if (isCorrect) correctCount += 1;
        return {
          question_id: q.question_id,
          question_text: q.question_text,
          tag: q.tag,
          chosen_text: chosenIdx !== undefined ? q.options[chosenIdx] : null,
          correct_text: q.options[q.correct_shuffled_index],
          is_correct: isCorrect,
          explanation: q.explanation,
        };
      });

      const total = examSession.questions.length || 1;
      const scorePercent = Math.round((correctCount / total) * 100);
      const passed = scorePercent >= course.pass_threshold;
      const submittedAt = new Date().toISOString();

      const attempt = {
        id: uid('att'),
        user_id: user.id,
        group_id: matchingGroup ? matchingGroup.id : null,
        course_id: course.id,
        score_percent: scorePercent,
        passed,
        answers_json: evaluatedAnswers,
        started_at: examSession.startedAt,
        submitted_at: submittedAt,
      };
      db.exam_attempts.push(attempt);

      let issuedCertificate = null;
      if (passed) {
        issuedCertificate = {
          id: uid('cert'),
          user_id: user.id,
          organization_id: user.organization_id,
          group_id: matchingGroup ? matchingGroup.id : null,
          course_id: course.id,
          course_version: course.version,
          score_percent: scorePercent,
          certificate_code: this.nextCertificateCode(),
          issued_at: submittedAt,
        };
        db.certificates.push(issuedCertificate);
      }

      saveDb();

      return {
        attempt,
        correctCount,
        total,
        scorePercent,
        passed,
        evaluatedAnswers,
        certificate: issuedCertificate ? this.getCertificateById(issuedCertificate.id) : null,
      };
    },

    /* ----------------------------------------------------------------------
       Admin Reports, Organization/Group CRUD & Question Pool Management
       ---------------------------------------------------------------------- */

    getAuditReportRows({ organizationId = 'ALL', groupId = 'ALL', query = '' } = {}) {
      const q = String(query || '').trim().toLowerCase();

      const targetUsers = db.users.filter((u) => {
        if (u.role === 'SUPER_ADMIN') return false;
        if (organizationId !== 'ALL' && u.organization_id !== organizationId) return false;
        if (groupId !== 'ALL') {
          return db.group_members.some((m) => m.group_id === groupId && m.user_id === u.id);
        }
        return true;
      });

      const rows = [];
      targetUsers.forEach((user) => {
        const org = db.organizations.find((o) => o.id === user.organization_id);
        const groups = this.getUserGroups(user.id);
        const assigned = this.getUserAssignedCourses(user.id);

        if (assigned.length === 0) {
          rows.push({
            user_name: user.full_name,
            email: user.email,
            role: user.role,
            organization: org ? org.name : '—',
            group_name: groups.map((g) => g.name).join(', ') || 'Brak grupy',
            course_title: 'Brak przypisanych kursów',
            course_version: '—',
            status: '—',
            score_percent: null,
            certificate_id: null,
            certificate_code: '—',
            issued_at: null,
          });
          return;
        }

        assigned.forEach((item) => {
          if (groupId !== 'ALL' && item.group && item.group.id !== groupId) return;
          rows.push({
            user_name: user.full_name,
            email: user.email,
            role: user.role,
            organization: org ? org.name : '—',
            group_name: item.group ? item.group.name : groups.map((g) => g.name).join(', ') || '—',
            course_title: item.course.title,
            course_version: item.certificate ? item.certificate.course_version : item.course.version,
            status: item.status,
            score_percent: item.certificate ? item.certificate.score_percent : item.bestScore,
            certificate_id: item.certificate ? item.certificate.id : null,
            certificate_code: item.certificate ? item.certificate.certificate_code : '—',
            issued_at: item.certificate ? item.certificate.issued_at : null,
          });
        });
      });

      if (!q) return rows;
      return rows.filter((r) => {
        const hay = [
          r.user_name,
          r.email,
          r.organization,
          r.group_name,
          r.course_title,
          r.certificate_code,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
    },

    buildAuditCsv(rows) {
      const headers = [
        'Organizacja',
        'Grupa',
        'Imie i nazwisko',
        'Email',
        'Szkolenie',
        'Wersja',
        'Status',
        'Wynik %',
        'Numer certyfikatu',
        'Data wydania',
      ];

      const esc = (v) => {
        const str = v === null || v === undefined ? '' : String(v);
        return `"${str.replaceAll('"', '""')}"`;
      };

      const lines = [
        headers.map(esc).join(';'),
        ...rows.map((r) =>
          [
            r.organization,
            r.group_name,
            r.user_name,
            r.email,
            r.course_title,
            r.course_version,
            r.status,
            r.score_percent !== null ? `${r.score_percent}%` : '',
            r.certificate_code === '—' ? '' : r.certificate_code,
            r.issued_at ? r.issued_at.slice(0, 10) : '',
          ]
            .map(esc)
            .join(';')
        ),
      ];

      // UTF-8 BOM so Microsoft Excel in Poland opens Polish diacritics cleanly
      return `\uFEFF${lines.join('\r\n')}`;
    },

    createOrganization(name) {
      const clean = String(name || '').trim();
      if (clean.length < 2) return { ok: false, error: 'Podaj nazwę organizacji (min. 2 znaki).' };
      const org = {
        id: uid('org'),
        name: clean,
        created_at: new Date().toISOString(),
      };
      db.organizations.push(org);
      saveDb();
      return { ok: true, organization: org };
    },

    generateJoinCode(orgName, groupName) {
      const normalize = (s) =>
        String(s || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^A-Za-z0-9]/g, '')
          .toUpperCase();
      const p1 = normalize(orgName).slice(0, 4) || 'ORG';
      const p2 = normalize(groupName).slice(0, 4) || 'GRP';
      const rand = Math.floor(100 + Math.random() * 900);
      return `${p1}-${p2}-${rand}`;
    },

    createGroup({ organizationId, name, joinCode }) {
      const cleanName = String(name || '').trim();
      const org = db.organizations.find((o) => o.id === organizationId);
      if (!org) return { ok: false, error: 'Wybierz poprawną organizację.' };
      if (cleanName.length < 2) return { ok: false, error: 'Podaj nazwę grupy.' };

      const code = (String(joinCode || '').trim() || this.generateJoinCode(org.name, cleanName)).toUpperCase();
      if (db.groups.some((g) => g.join_code.toUpperCase() === code)) {
        return { ok: false, error: `Kod grupy „${code}” już istnieje. Wybierz inny.` };
      }

      const group = {
        id: uid('grp'),
        organization_id: org.id,
        name: cleanName,
        join_code: code,
        created_at: new Date().toISOString(),
      };
      db.groups.push(group);

      // Assign flagship ISO 27001 course by default so new groups are ready immediately
      const defaultCourse = db.courses[0];
      if (defaultCourse) {
        db.group_courses.push({
          group_id: group.id,
          course_id: defaultCourse.id,
          assigned_at: group.created_at,
        });
      }

      saveDb();
      return { ok: true, group };
    },

    toggleGroupCourse(groupId, courseId) {
      const idx = db.group_courses.findIndex(
        (gc) => gc.group_id === groupId && gc.course_id === courseId
      );
      if (idx >= 0) {
        db.group_courses.splice(idx, 1);
      } else {
        db.group_courses.push({
          group_id: groupId,
          course_id: courseId,
          assigned_at: new Date().toISOString(),
        });
      }
      saveDb();
    },

    updateCourseMedia({
      courseId,
      media_type,
      media_url,
      media_title,
      media_poster_url,
      live_starts_at,
      live_status,
    }) {
      const course = db.courses.find((c) => c.id === courseId);
      if (!course) return { ok: false, error: 'Nie znaleziono wybranego kursu.' };

      const type = ['NONE', 'VIDEO', 'LIVE'].includes(media_type) ? media_type : 'NONE';
      const url = String(media_url || '').trim() || null;
      const title = String(media_title || '').trim() || null;
      const poster = String(media_poster_url || '').trim() || null;
      const startsAt = String(live_starts_at || '').trim() || null;
      const status = ['SCHEDULED', 'LIVE', 'ENDED'].includes(live_status)
        ? live_status
        : 'SCHEDULED';

      if (type === 'VIDEO' && !url) {
        return {
          ok: false,
          error: 'Dla typu „Film na własnym serwerze” podaj bezpośredni adres URL pliku MP4 lub strumienia HLS (.m3u8).',
        };
      }
      if (type === 'LIVE' && status === 'LIVE' && !url) {
        return {
          ok: false,
          error: 'Aby uruchomić transmisję (status „Na żywo”), podaj adres strumienia HLS (.m3u8).',
        };
      }

      course.media_type = type;
      course.media_url = type === 'NONE' ? null : url;
      course.media_title = type === 'NONE' ? null : title;
      course.media_poster_url = type === 'NONE' ? null : poster;
      course.live_starts_at = type === 'LIVE' ? startsAt : null;
      course.live_status = type === 'LIVE' ? status : 'SCHEDULED';

      saveDb();
      return { ok: true, course };
    },

    createCourse({
      title,
      slug,
      description,
      level,
      duration_minutes,
      clause_summary,
      questions_to_draw,
      pass_threshold,
      version,
      media_type,
      media_url,
      media_title,
      media_poster_url,
      live_starts_at,
      live_status,
    }) {
      const cleanTitle = String(title || '').trim();
      if (cleanTitle.length < 4) {
        return { ok: false, error: 'Podaj tytuł kursu (minimum 4 znaki).' };
      }

      const slugify = (s) =>
        String(s || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');

      const cleanSlug = slugify(slug || cleanTitle);
      if (!cleanSlug) return { ok: false, error: 'Nie udało się wygenerować poprawnego adresu (slug).' };
      if (db.courses.some((c) => c.slug === cleanSlug)) {
        return { ok: false, error: `Kurs o adresie „${cleanSlug}” już istnieje.` };
      }

      const type = ['NONE', 'VIDEO', 'LIVE'].includes(media_type) ? media_type : 'NONE';
      const url = String(media_url || '').trim() || null;
      const status = ['SCHEDULED', 'LIVE', 'ENDED'].includes(live_status) ? live_status : 'SCHEDULED';

      if (type === 'VIDEO' && !url) {
        return { ok: false, error: 'Podaj adres media_url dla wideo.' };
      }
      if (type === 'LIVE' && status === 'LIVE' && !url) {
        return { ok: false, error: 'Podaj adres strumienia HLS (.m3u8) dla aktywnej transmisji.' };
      }

      const course = {
        id: uid('crs'),
        slug: cleanSlug,
        title: cleanTitle,
        description: String(description || '').trim() || 'Szkolenie z zakresu bezpieczeństwa informacji i zgodności.',
        level: String(level || 'Podstawowy').trim(),
        duration_minutes: Math.max(5, Number(duration_minutes) || 25),
        clause_summary: String(clause_summary || 'ISO/IEC 27001:2022').trim(),
        questions_to_draw: Math.max(1, Number(questions_to_draw) || 5),
        pass_threshold: Math.min(100, Math.max(50, Number(pass_threshold) || 80)),
        version: String(version || 'v1.0').trim(),
        is_active: true,
        media_type: type,
        media_url: type === 'NONE' ? null : url,
        media_title: type === 'NONE' ? null : String(media_title || '').trim() || null,
        media_poster_url: type === 'NONE' ? null : String(media_poster_url || '').trim() || null,
        live_starts_at: type === 'LIVE' ? String(live_starts_at || '').trim() || null : null,
        live_status: type === 'LIVE' ? status : 'SCHEDULED',
        content_json: [
          {
            id: 'sec-1',
            code: '01 · Wprowadzenie',
            title: 'Zakres i cel szkolenia',
            paragraphs: [
              String(description || '').trim() ||
                'Materiał wprowadzający przygotowany przez zespół Euronet Group. Po zapoznaniu się z treścią przejdź do egzaminu poniżej.',
            ],
            points: [],
            scenario: null,
          },
        ],
      };

      db.courses.push(course);
      saveDb();
      return { ok: true, course };
    },

    isCourseAssignedToGroup(groupId, courseId) {
      return db.group_courses.some((gc) => gc.group_id === groupId && gc.course_id === courseId);
    },

    addQuestion({ courseId, questionText, options, correctIndex, explanation, tag }) {
      const text = String(questionText || '').trim();
      const opts = (options || []).map((o) => String(o || '').trim());
      const cIdx = Number(correctIndex);
      const exp = String(explanation || '').trim();
      const cleanTag = String(tag || 'ISO 27001').trim();

      if (text.length < 8) return { ok: false, error: 'Treść pytania jest zbyt krótka.' };
      if (opts.length !== 4 || opts.some((o) => !o)) {
        return { ok: false, error: 'Uzupełnij wszystkie 4 odpowiedzi.' };
      }
      if (!Number.isInteger(cIdx) || cIdx < 0 || cIdx > 3) {
        return { ok: false, error: 'Poprawna odpowiedź musi mieć indeks od 0 do 3.' };
      }
      if (exp.length < 5) return { ok: false, error: 'Dodaj krótkie wyjaśnienie poprawnej odpowiedzi.' };

      const question = {
        id: uid('q'),
        course_id: courseId,
        question_text: text,
        options_json: opts,
        correct_index: cIdx,
        explanation: exp,
        tag: cleanTag,
      };
      db.questions.push(question);
      saveDb();
      return { ok: true, question };
    },

    deleteQuestion(questionId) {
      db.questions = db.questions.filter((q) => q.id !== questionId);
      saveDb();
    },

    parseBulkQuestions(rawText) {
      const text = String(rawText || '').trim();
      if (!text) return { valid: [], errors: ['Wklej dane w formacie JSON lub CSV.'] };

      const valid = [];
      const errors = [];

      const validateItem = (item, rowLabel) => {
        const qText = String(item.question_text || '').trim();
        const opts = Array.isArray(item.options_json)
          ? item.options_json.map((o) => String(o || '').trim())
          : [item.option_a, item.option_b, item.option_c, item.option_d].map((o) => String(o || '').trim());
        const cIdx = Number(item.correct_index);
        const exp = String(item.explanation || '').trim();
        const tag = String(item.tag || 'ISO 27001').trim();

        const rowIssues = [];
        if (qText.length < 8) rowIssues.push('za krótkie pytanie');
        if (opts.length !== 4 || opts.some((o) => !o)) rowIssues.push('wymagane 4 opcje odpowiedzi');
        if (!Number.isInteger(cIdx) || cIdx < 0 || cIdx > 3) rowIssues.push('correct_index poza zakresem 0–3');
        if (exp.length < 5) rowIssues.push('brak wyjaśnienia');

        if (rowIssues.length) {
          errors.push(`${rowLabel}: ${rowIssues.join(', ')}.`);
        } else {
          valid.push({
            question_text: qText,
            options_json: opts,
            correct_index: cIdx,
            explanation: exp,
            tag,
          });
        }
      };

      // JSON detection
      if (text.startsWith('[') || text.startsWith('{')) {
        try {
          const parsed = JSON.parse(text);
          const list = Array.isArray(parsed) ? parsed : [parsed];
          list.forEach((item, idx) => validateItem(item, `Pozycja JSON #${idx + 1}`));
          return { valid, errors };
        } catch (err) {
          return { valid: [], errors: [`Błąd składni JSON: ${err.message}`] };
        }
      }

      // CSV parser (supports ; or , delimiter and quoted fields)
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        return {
          valid: [],
          errors: ['CSV wymaga wiersza nagłówków oraz co najmniej jednego wiersza z pytaniem.'],
        };
      }

      const delimiter = lines[0].includes(';') ? ';' : ',';
      const splitCsvLine = (line) => {
        const cols = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
              cur += '"';
              i += 1;
            } else {
              inQuotes = !inQuotes;
            }
          } else if (ch === delimiter && !inQuotes) {
            cols.push(cur.trim());
            cur = '';
          } else {
            cur += ch;
          }
        }
        cols.push(cur.trim());
        return cols;
      };

      const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
      const colIndex = (name, fallback) => {
        const idx = header.indexOf(name);
        return idx >= 0 ? idx : fallback;
      };

      for (let i = 1; i < lines.length; i++) {
        const cols = splitCsvLine(lines[i]);
        validateItem(
          {
            question_text: cols[colIndex('question_text', 0)],
            option_a: cols[colIndex('option_a', 1)],
            option_b: cols[colIndex('option_b', 2)],
            option_c: cols[colIndex('option_c', 3)],
            option_d: cols[colIndex('option_d', 4)],
            correct_index: cols[colIndex('correct_index', 5)],
            explanation: cols[colIndex('explanation', 6)],
            tag: cols[colIndex('tag', 7)] || 'ISO 27001',
          },
          `Wiersz CSV #${i + 1}`
        );
      }

      return { valid, errors };
    },

    commitBulkQuestions(courseId, validItems) {
      validItems.forEach((item) => {
        db.questions.push({
          id: uid('q'),
          course_id: courseId,
          question_text: item.question_text,
          options_json: item.options_json,
          correct_index: item.correct_index,
          explanation: item.explanation,
          tag: item.tag,
        });
      });
      saveDb();
      return validItems.length;
    },
  };

  window.EuronetApp.DB = DB;
})();
