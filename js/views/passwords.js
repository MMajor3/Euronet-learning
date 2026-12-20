/* ==========================================================================
   Module: Passwords & MFA Lab (ISO/IEC 27001 · A.5.17)
   Stage 1: Short Theory (3 paragraphs) -> Stage 2: 100% Local Password
   Strength & Crack-Time Tester -> Stage 3: 2 Quick Check Questions + Summary
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};
  window.EuronetApp.Views = window.EuronetApp.Views || {};

  const SAMPLE_PASSWORDS = ['Lato2026!', 'Imie1990', 'rower-kubek-okno-las'];

  const COMMON_PATTERNS = [
    '1234',
    '12345',
    '123456',
    'qwerty',
    'asdf',
    'zxcv',
    'lato',
    'zima',
    'wiosna',
    'jesien',
    'haslo',
    'password',
    'admin',
    'imie',
    'janek',
    'ania',
    'polska',
    'firma',
    'biuro',
    'test',
    'serwer',
    'login',
    'welcome',
    'abc123',
  ];

  const QUIZ_QUESTIONS = [
    {
      id: 'q-len',
      kicker: 'Pytanie 1 z 2 · Długość hasła',
      question:
        'Jaka jest dzisiaj zalecana minimalna długość bezpiecznego hasła do konta służbowego (np. według dobrych praktyk ISO 27001 / NIST)?',
      options: [
        {
          id: 'len-6',
          text: '6 znaków, byle była wielka litera',
          isCorrect: false,
          explanation:
            'Hasło o długości 6 znaków współczesny sprzęt łamie w ułamku sekundy, niezależnie od użycia wielkich liter.',
        },
        {
          id: 'len-8',
          text: '8 znaków ze znakiem specjalnym na końcu',
          isCorrect: false,
          explanation:
            '8 znaków ze znakiem specjalnym na końcu to wciąż zbyt krótka kombinacja wobec nowoczesnych ataków siłowych i słownikowych.',
        },
        {
          id: 'len-12',
          text: 'Co najmniej 12–14 znaków (a najlepiej dłuższa fraza z kilku losowych słów)',
          isCorrect: true,
          explanation:
            'Długość hasła (minimum 12–14 znaków lub kilkusłowna fraza) wykładniczo zwiększa liczbę możliwych kombinacji i czas potrzebny na złamanie.',
        },
      ],
    },
    {
      id: 'q-mfa',
      kicker: 'Pytanie 2 z 2 · Uwierzytelnianie wieloskładnikowe (MFA)',
      question:
        'Jakie rozwiązanie najskuteczniej chroni konto, jeśli Twoje hasło mimo wszystko wycieknie w wyniku phishingu lub naruszenia danych w innym serwisie?',
      options: [
        {
          id: 'mfa-theme',
          text: 'Zmiana koloru motywu w przeglądarce',
          isCorrect: false,
          explanation:
            'Wygląd interfejsu w przeglądarce nie wpływa w żaden sposób na bezpieczeństwo procesu uwierzytelniania.',
        },
        {
          id: 'mfa-bang',
          text: 'Dodanie wykrzyknika na końcu starego hasła',
          isCorrect: false,
          explanation:
            'Drobna modyfikacja ujawnionego hasła (jak dopisanie wykrzyknika lub zmiana cyfry) jest błyskawicznie odgadywana przez automatyczne reguły ataku.',
        },
        {
          id: 'mfa-real',
          text: 'Uwierzytelnianie wieloskładnikowe (MFA), np. aplikacja uwierzytelniająca lub klucz sprzętowy',
          isCorrect: true,
          explanation:
            'MFA stanowi drugą linię obrony — nawet mając Twoje hasło, atakujący nie zaloguje się bez drugiego składnika (aplikacji lub klucza sprzętowego).',
        },
      ],
    },
  ];

  function createDefaultState() {
    return {
      step: 'theory', // 'theory' | 'tester' | 'mfa-demo' | 'quiz'
      sampleInput: '',
      showChars: true,
      finalized: false,
      mfaDemo: {
        mode: 'no-mfa', // 'no-mfa' | 'with-mfa'
        phase: 'leaked', // 'leaked' | 'typing' | 'breached' | 'waiting-mfa' | 'blocked' | 'warn-approve'
        hasBlocked: false,
      },
      answers: {
        'q-len': { selectedId: null, solved: false },
        'q-mfa': { selectedId: null, solved: false },
      },
    };
  }

  function normalizeForPatternCheck(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function analyzePassword(raw) {
    const pwd = String(raw || '');
    const len = pwd.length;
    if (len === 0) {
      return {
        empty: true,
        length: 0,
        entropyBits: 0,
        levelLabel: 'Wpisz przykładowe hasło',
        levelClass: 'idle',
        percent: 0,
        crackTime: '—',
        patternHint: null,
        checks: {
          minLength: false,
          noPattern: false,
          varietyOrPassphrase: false,
          uniqueness: true,
        },
      };
    }

    const norm = normalizeForPatternCheck(pwd);
    const hasLower = /[a-z]/.test(pwd);
    const hasUpper = /[A-Z]/.test(pwd);
    const hasDigit = /[0-9]/.test(pwd);
    const hasSymbol = /[^a-zA-Z0-9\s]/.test(pwd);
    const hasPolish = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(pwd);
    const charTypes =
      (hasLower ? 1 : 0) + (hasUpper ? 1 : 0) + (hasDigit ? 1 : 0) + (hasSymbol ? 1 : 0);

    // Detect multi-word passphrase (e.g. rower-kubek-okno-las)
    const words = pwd
      .trim()
      .split(/[\s\-_.,/]+/)
      .filter((w) => w.length >= 3);
    const uniqueWords = new Set(words.map((w) => normalizeForPatternCheck(w)));
    const isPassphrase = uniqueWords.size >= 3 && len >= 14;

    // Detect predictable dictionary words, years, keyboard walks, repeats
    const hasYear = /(19\d{2}|20\d{2})/.test(pwd);
    const hasRepeat = /(.)\1{2,}/.test(pwd);
    const matchedCommon = COMMON_PATTERNS.find((p) => norm.includes(p)) || null;
    const hasCommonPattern = Boolean(hasYear || hasRepeat || matchedCommon);

    // Charset size estimation
    let charset = 0;
    if (hasLower) charset += 26;
    if (hasUpper) charset += 26;
    if (hasDigit) charset += 10;
    if (hasSymbol) charset += 32;
    if (hasPolish) charset += 18;
    if (/\s/.test(pwd)) charset += 1;
    charset = Math.max(charset, 10);

    let entropy = len * Math.log2(charset);

    // Realistic penalty when predictable word + year/symbol structure is used
    if (matchedCommon) entropy -= 20;
    if (hasYear) entropy -= 14;
    if (hasRepeat) entropy -= 8;
    if (len < 10 && !isPassphrase) entropy = Math.min(entropy, 32);

    // Realistic bonus for multi-word random-style passphrases (~12.5 bits per distinct word + separators)
    if (isPassphrase && !hasCommonPattern) {
      const passphraseBits = uniqueWords.size * 13.5 + (hasSymbol || /\s/.test(pwd) ? 4 : 0);
      entropy = Math.max(entropy * 0.72, passphraseBits);
    }

    entropy = Math.max(4, Math.round(entropy));

    let levelLabel = 'Bardzo słabe';
    let levelClass = 'very-weak';
    let percent = 16;
    let crackTime = 'poniżej 1 sekundy';

    if (entropy < 28) {
      levelLabel = 'Bardzo słabe';
      levelClass = 'very-weak';
      percent = 16;
      crackTime = 'poniżej 1 sekundy';
    } else if (entropy < 38) {
      levelLabel = 'Słabe';
      levelClass = 'weak';
      percent = 36;
      crackTime = 'kilka sekund – kilka minut';
    } else if (entropy < 50) {
      levelLabel = 'Średnie';
      levelClass = 'medium';
      percent = 58;
      crackTime = 'około kilku godzin – kilku dni';
    } else if (entropy < 64) {
      levelLabel = 'Silne';
      levelClass = 'strong';
      percent = 82;
      crackTime = 'kilka – kilkadziesiąt lat';
    } else {
      levelLabel = 'Bardzo silne';
      levelClass = 'very-strong';
      percent = 100;
      crackTime = 'setki lat i więcej';
    }

    let patternHint = null;
    if (matchedCommon && hasYear) {
      patternHint = `Wykryto typowy schemat: popularne słowo („${matchedCommon}”) + rok — ataki słownikowe sprawdzają takie kombinacje w pierwszej kolejności.`;
    } else if (matchedCommon) {
      patternHint = `Wykryto popularny wzorzec lub słowo („${matchedCommon}”), które znajduje się na listach używanych w automatycznych atakach.`;
    } else if (hasYear) {
      patternHint = 'Wykryto rok (19xx/20xx) — dopisywanie roku na końcu hasła niemal nie zwiększa jego odporności.';
    } else if (hasRepeat) {
      patternHint = 'Wykryto powtarzające się znaki obok siebie, co obniża nieprzewidywalność hasła.';
    } else if (isPassphrase) {
      patternHint = `Rozpoznano długą frazę złożoną z ${uniqueWords.size} słów (${len} znaków) — znacznie trudniejsza do złamania i łatwiejsza do zapamiętania.`;
    }

    return {
      empty: false,
      length: len,
      entropyBits: entropy,
      levelLabel,
      levelClass,
      percent,
      crackTime,
      patternHint,
      checks: {
        minLength: len >= 12,
        noPattern: !hasCommonPattern,
        varietyOrPassphrase: charTypes >= 3 || isPassphrase,
        uniqueness: true,
      },
    };
  }

  function renderAnalysisHtml(rawValue, escapeHtml) {
    const a = analyzePassword(rawValue);
    const checkMark = (ok) =>
      `<span class="pwd-check__mark ${ok ? 'is-ok' : ''}" aria-hidden="true">${ok ? '✓' : '·'}</span>`;

    return `
      <div id="pwd-analysis-live" class="pwd-analysis">
        <div class="pwd-metrics">
          <div class="pwd-metric">
            <span class="pwd-metric__label">Ocena siły</span>
            <strong class="pwd-metric__val pwd-level--${a.levelClass}">${escapeHtml(a.levelLabel)}</strong>
          </div>
          <div class="pwd-metric">
            <span class="pwd-metric__label">Szacowany czas złamania</span>
            <strong class="pwd-metric__val tabular">${escapeHtml(a.crackTime)}</strong>
          </div>
          <div class="pwd-metric">
            <span class="pwd-metric__label">Długość</span>
            <strong class="pwd-metric__val tabular">${a.length} ${a.length === 1 ? 'znak' : a.length >= 2 && a.length <= 4 ? 'znaki' : 'znaków'}</strong>
          </div>
        </div>

        <div class="pwd-meter" aria-label="Wskaźnik siły przykładowego hasła">
          <div class="pwd-meter__track">
            <div class="pwd-meter__fill pwd-fill--${a.levelClass}" style="width:${a.percent}%;"></div>
          </div>
        </div>

        ${
          a.patternHint
            ? `<p class="pwd-pattern-hint">${escapeHtml(a.patternHint)}</p>`
            : ''
        }

        <ul class="pwd-checklist" aria-label="Warunki bezpiecznego hasła">
          <li class="pwd-check ${!a.empty && a.checks.minLength ? 'is-ok' : ''}">
            ${checkMark(!a.empty && a.checks.minLength)}
            <span>Długość co najmniej 12–14 znaków</span>
          </li>
          <li class="pwd-check ${!a.empty && a.checks.noPattern ? 'is-ok' : ''}">
            ${checkMark(!a.empty && a.checks.noPattern)}
            <span>Brak prostego wzorca słownikowego, sekwencji lub roku (19xx / 20xx)</span>
          </li>
          <li class="pwd-check ${!a.empty && a.checks.varietyOrPassphrase ? 'is-ok' : ''}">
            ${checkMark(!a.empty && a.checks.varietyOrPassphrase)}
            <span>Różne typy znaków albo długa fraza z kilku losowych słów (passphrase)</span>
          </li>
          <li class="pwd-check ${!a.empty ? 'is-ok' : ''}">
            ${checkMark(!a.empty)}
            <span>Unikalność — osobne hasło dla każdego konta (najwygodniej z menedżera haseł)</span>
          </li>
        </ul>
      </div>
    `;
  }

  function renderTheory({ escapeHtml, Icons, course, savedProgress }) {
    return `
      <article class="lesson-article">
        <div class="lesson-meta tabular">
          Moduł 5 z 5 · ISO/IEC 27001 · A.5.17 · Krok 1 z 4 · Wprowadzenie${savedProgress?.completed ? ` · Zaliczono (${savedProgress.score}/${savedProgress.total})` : ''}
        </div>
        <h1 class="lesson-title">Laboratorium haseł i MFA (A.5.17)</h1>
        <p class="lesson-lead">
          Dobre hasło nie musi wyglądać jak nieczytelny ciąg losowych symboli — kluczowa jest jego długość, nieprzewidywalność oraz wsparcie ze strony MFA.
        </p>

        <div class="reading-section" style="margin-bottom:28px;">
          <p>
            Krótkie, pozornie „złożone” hasła w rodzaju <code>Lato2026!</code> spełniają przestarzałe wymogi wielkiej litery, cyfry i znaku specjalnego, ale dla współczesnych narzędzi łamiących hasła są bardzo łatwe do odgadnięcia — opierają się na znanym słowie i roku.
            Znacznie wyższy poziom ochrony dają długie frazy złożone z kilku niepowiązanych ze sobą słów (tzw. <em>passphrase</em>, np. <code>rower-kubek-okno-las-ciepło</code>), które mają wielokrotnie wyższą złożoność matematyczną, a jednocześnie łatwo je zapamiętać.
          </p>
          <p>
            Nawet bardzo silne hasło może jednak wyciec — na przykład w wyniku phishingu lub naruszenia bezpieczeństwa w zewnętrznym serwisie.
            Właśnie wtedy kluczową rolę odgrywa <strong>uwierzytelnianie wieloskładnikowe (MFA)</strong>, czyli druga linia obrony (np. aplikacja uwierzytelniająca w telefonie lub fizyczny klucz sprzętowy), która blokuje zalogowanie się osobie nieuprawnionej mimo znajomości hasła.
          </p>
          <p>
            Równie istotne jest unikanie powtarzania tego samego hasła w różnych usługach. Gdy hasło z prywatnego serwisu wycieknie, atakujący automatycznie sprawdzają je w poczcie firmowej i systemach wewnętrznych.
            Rozwiązaniem tego problemu jest korzystanie z menedżera haseł, który bezpiecznie przechowuje unikalne, długie hasła do każdego konta.
          </p>
        </div>

        <div class="lesson-nav">
          <button type="button" class="eg-btn eg-btn-light-s" data-open-incident="${escapeHtml(course.id)}">
            ${Icons.arrowLeft(15)}
            <span>Wróć do Modułu 4 (Incydenty)</span>
          </button>
          <button type="button" class="eg-btn eg-btn-light-p" data-pwd-step="tester">
            <span>Przejdź do testera haseł</span>
            ${Icons.arrowRight(15)}
          </button>
        </div>
      </article>
    `;
  }

  function renderTester({ escapeHtml, Icons, pwdState }) {
    const val = pwdState.sampleInput || '';
    const show = pwdState.showChars !== false;

    return `
      <article class="lesson-article" style="max-width:760px;">
        <div class="lesson-meta tabular">
          Moduł 5 z 5 · ISO/IEC 27001 · A.5.17 · Krok 2 z 4 · Tester lokalny
        </div>
        <h1 class="lesson-title">Sprawdź siłę przykładowego hasła</h1>

        <div class="inline-alert inline-alert--info" role="note" style="margin-bottom:20px;">
          Wpisz wyłącznie wymyślone, przykładowe hasło — <strong>nie podawaj swoich prawdziwych haseł</strong>. Sprawdzenie odbywa się wyłącznie lokalnie w Twojej przeglądarce i nigdzie nie jest wysyłane.
        </div>

        <div class="pwd-tester-box">
          <label for="pwd-lab-input" class="pwd-label">Przykładowe hasło lub fraza do przetestowania</label>
          <div class="pwd-input-row">
            <input
              id="pwd-lab-input"
              type="${show ? 'text' : 'password'}"
              class="input input--mono"
              value="${escapeHtml(val)}"
              placeholder="np. rower-kubek-okno-las-ciepło"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              data-pwd-input
            />
            <button type="button" class="eg-btn eg-btn-light-s pwd-vis-btn" data-pwd-toggle-vis>
              ${show ? 'Ukryj znaki' : 'Pokaż znaki'}
            </button>
          </div>

          <div class="pwd-samples">
            <span class="pwd-samples__label">Porównaj gotowe przykłady:</span>
            ${SAMPLE_PASSWORDS.map(
              (sample) => `
              <button type="button" class="doc-quick-btn ${val === sample ? 'is-active' : ''}" data-pwd-sample="${escapeHtml(sample)}">
                ${escapeHtml(sample)}
              </button>
            `
            ).join('')}
            <button type="button" class="doc-quick-btn" data-pwd-clear>Wyczyść</button>
          </div>

          ${renderAnalysisHtml(val, escapeHtml)}
        </div>

        <div class="lesson-nav" style="margin-top:26px;">
          <button type="button" class="eg-btn eg-btn-light-s" data-pwd-step="theory">
            ${Icons.arrowLeft(15)}
            <span>Wróć do wprowadzenia</span>
          </button>
          <button type="button" class="eg-btn eg-btn-light-p" data-pwd-step="mfa-demo">
            <span>Zobacz, co się stanie po wycieku hasła (MFA)</span>
            ${Icons.arrowRight(15)}
          </button>
        </div>
      </article>
    `;
  }

  function renderMfaDemo({ escapeHtml, Icons, pwdState }) {
    const demo = pwdState.mfaDemo || { mode: 'no-mfa', phase: 'leaked', hasBlocked: false };
    const isWithMfa = demo.mode === 'with-mfa';
    const phase = demo.phase || 'leaked';
    const testedPwd = (pwdState.sampleInput || '').trim() || 'rower-kubek-okno-las-ciepło';
    const maskedDots = '•'.repeat(Math.min(Math.max(testedPwd.length, 10), 22));

    const beatIdx = phase === 'leaked' ? 1 : phase === 'typing' ? 2 : 3;

    let loginStatusCls = 'is-leaked';
    let loginStatusText = 'Przechwycono Twoje dane z wycieku / fałszywej strony...';
    if (phase === 'typing') {
      loginStatusCls = 'is-typing';
      loginStatusText = 'Atakujący wpisuje wykradzione hasło do systemu firmowego...';
    } else if (!isWithMfa && phase === 'breached') {
      loginStatusCls = 'is-breached';
      loginStatusText = 'Dostęp przyznany — konto przejęte mimo silnego hasła';
    } else if (isWithMfa && phase === 'waiting-mfa') {
      loginStatusCls = 'is-waiting';
      loginStatusText = 'Hasło poprawne — wymagane potwierdzenie MFA na telefonie...';
    } else if (isWithMfa && phase === 'warn-approve') {
      loginStatusCls = 'is-breached';
      loginStatusText = 'Uwaga: zatwierdzenie nieznanej prośby MFA wpuszcza atakującego!';
    } else if (isWithMfa && phase === 'blocked') {
      loginStatusCls = 'is-blocked';
      loginStatusText = 'Logowanie zablokowane — drugi składnik (MFA) odrzucił próbę';
    }

    const lineStateCls =
      phase === 'leaked'
        ? 'is-idle'
        : phase === 'typing'
          ? 'is-sending'
          : !isWithMfa && phase === 'breached'
            ? 'is-breached'
            : isWithMfa && phase === 'blocked'
              ? 'is-blocked'
              : 'is-waiting';

    return `
      <article class="phishing-wide desk-feedback-enter" style="max-width:880px;">
        <div class="lesson-meta tabular">
          Moduł 5 z 5 · ISO/IEC 27001 · A.5.17 · Krok 3 z 4 · Historia: Czwartek, 21:14
        </div>
        <h1 class="lesson-title">Idealne hasło, które i tak wyciekło — dlaczego istnieje MFA</h1>

        <div class="inc-narration" role="region" aria-label="Historia scenariusza MFA">
          <span class="inc-narration__time tabular">
            ${isWithMfa ? 'Czwartek, 21:14 · Ta sama próba — tym razem z MFA' : 'Czwartek, 21:14 · Wieczór w domu (bez MFA)'}
          </span>
          <p class="inc-narration__text">
            ${
              isWithMfa
                ? `Ta sama godzina — 21:14. Atakujący nadal ma Twoje wykradzione hasło (<code>${escapeHtml(testedPwd)}</code>) i próbuje wejść na konto. Tym razem jednak w systemie firmowym działa drugi składnik (MFA). Twój telefon na stoliku właśnie wibruje — to Ty decydujesz, co stanie się dalej.`
                : `Kilka tygodni temu ustawiłeś bardzo silne hasło (<code>${escapeHtml(testedPwd)}</code>), ale wyciekło ono z zewnętrznego serwisu lub przez sprytny phishing. Siedzisz wieczorem w domu na kanapie, a tymczasem z zupełnie obcej sieci ktoś właśnie wpisuje Twoje dane w systemie firmowym...`
            }
          </p>
        </div>

        <div class="mfa-controls">
          <div class="filter-tabs" role="tablist" aria-label="Tryb symulacji logowania">
            <button
              type="button"
              role="tab"
              class="filter-tab"
              aria-selected="${!isWithMfa}"
              data-mfa-mode="no-mfa"
            >
              1. Tylko hasło (bez MFA)
            </button>
            <button
              type="button"
              role="tab"
              class="filter-tab"
              aria-selected="${isWithMfa}"
              data-mfa-mode="with-mfa"
            >
              2. Hasło + MFA (ochrona aktywna)
            </button>
          </div>
          <button type="button" class="eg-btn eg-btn-light-s" style="padding:7px 12px;font-size:13px;" data-mfa-replay>
            ${Icons.refresh(13)}
            <span>Odtwórz animację</span>
          </button>
        </div>

        <div class="mfa-beats tabular" aria-label="Etapy animacji">
          <span class="mfa-beat ${beatIdx === 1 ? 'is-current' : 'is-done'}">1. Wykradzenie danych</span>
          <span class="inc-timeline__sep" aria-hidden="true">→</span>
          <span class="mfa-beat ${beatIdx === 2 ? 'is-current' : beatIdx > 2 ? 'is-done' : ''}">2. Próba logowania (21:14)</span>
          <span class="inc-timeline__sep" aria-hidden="true">→</span>
          <span class="mfa-beat ${beatIdx === 3 ? 'is-current' : ''}">3. ${isWithMfa ? 'Weryfikacja MFA' : 'Przejęcie konta'}</span>
        </div>

        <div class="mfa-stage" aria-live="polite">
          <!-- Left: Attacker's Browser Login -->
          <div class="mfa-card mfa-attacker">
            <div class="mfa-card__bar">
              <span>Okno logowania atakującego</span>
              <span class="tabular" style="opacity:0.75;">Obce urządzenie · 21:14</span>
            </div>
            <div class="mfa-card__body">
              <div class="mfa-leak-banner ${phase === 'leaked' ? 'is-highlight' : ''}">
                <span class="mfa-leak-banner__kicker tabular">Wykradzione dane z wycieku / phishingu</span>
                <div class="mfa-leak-banner__creds tabular">
                  <span>pracownik@firma-przykladowa.example</span>
                  <span>Hasło: <code>${escapeHtml(testedPwd)}</code></span>
                </div>
              </div>

              <div class="mfa-site-title">System wewnętrzny · Firma przykładowa</div>

              <div class="mfa-field">
                <span class="mfa-field__lbl">E-mail służbowy</span>
                <div class="mfa-field__val tabular">${phase === 'leaked' ? '<span style="color:var(--eg-muted);">Kopiowanie adresu...</span>' : 'pracownik@firma-przykladowa.example'}</div>
              </div>

              <div class="mfa-field">
                <span class="mfa-field__lbl">Wykradzione hasło</span>
                <div class="mfa-field__val mfa-typing-wrap tabular">
                  ${
                    phase === 'leaked'
                      ? '<span style="color:var(--eg-muted);letter-spacing:0;">Oczekiwanie na wpisanie...</span>'
                      : `<span class="mfa-typing ${phase === 'typing' ? 'is-animating' : ''}">${maskedDots}</span>`
                  }
                </div>
              </div>

              <div class="mfa-status ${loginStatusCls}">
                <span class="mfa-status__dot" aria-hidden="true"></span>
                <span>${escapeHtml(loginStatusText)}</span>
              </div>
            </div>
          </div>

          <!-- Middle: Animated signal connector -->
          <div class="mfa-connector ${lineStateCls}" aria-hidden="true">
            <div class="mfa-connector__track">
              <span class="mfa-connector__pulse"></span>
            </div>
            <div class="mfa-connector__badge tabular">
              ${
                phase === 'leaked'
                  ? 'Przechwycono hasło'
                  : !isWithMfa && phase === 'breached'
                    ? '✕ Brak 2. składnika'
                    : isWithMfa && phase === 'blocked'
                      ? '✓ MFA zablokowało'
                      : isWithMfa
                        ? 'Weryfikacja MFA'
                        : 'Logowanie...'
              }
            </div>
          </div>

          <!-- Right: User's Smartphone MFA Authenticator -->
          <div class="mfa-phone ${isWithMfa ? 'is-active' : 'is-disabled'} ${phase === 'waiting-mfa' ? 'is-ringing' : ''}">
            <div class="mfa-phone__notch" aria-hidden="true"></div>
            <div class="mfa-phone__head tabular">
              <span>Twój telefon</span>
              <span>MFA</span>
            </div>

            <div class="mfa-phone__screen">
              ${
                !isWithMfa
                  ? `
                  <div class="mfa-phone__idle">
                    <div class="mfa-phone__idle-title">MFA wyłączone</div>
                    <p>Na telefon nie przychodzi żadne powiadomienie — nie wiesz, że ktoś właśnie użył Twojego hasła.</p>
                  </div>
                `
                  : phase === 'leaked' || phase === 'typing'
                    ? `
                    <div class="mfa-phone__idle">
                      <div class="mfa-phone__idle-title">Ochrona MFA aktywna</div>
                      <p>${phase === 'leaked' ? 'Telefon leży na stoliku. Gdy ktoś spróbuje użyć Twojego hasła, aplikacja natychmiast zapyta o potwierdzenie.' : 'Wykryto próbę logowania z obcej sieci — przygotowanie alertu MFA...'}</p>
                    </div>
                  `
                    : phase === 'waiting-mfa' || phase === 'warn-approve'
                      ? `
                      <div class="mfa-push desk-feedback-enter">
                        <div class="mfa-push__kicker tabular">Aplikacja uwierzytelniająca</div>
                        <div class="mfa-push__title">Czy to Ty próbujesz się zalogować?</div>
                        <div class="mfa-push__meta tabular">
                          <div>System wewnętrzny</div>
                          <div>Nieznane urządzenie · Obca sieć</div>
                        </div>
                        <div class="mfa-push__actions">
                          <button type="button" class="eg-btn eg-btn-light-p mfa-push__btn" data-mfa-reject>
                            <span>Odrzuć logowanie (To nie ja)</span>
                          </button>
                          <button type="button" class="eg-btn eg-btn-light-s mfa-push__btn" data-mfa-approve>
                            <span>Zatwierdź</span>
                          </button>
                        </div>
                        ${
                          phase === 'warn-approve'
                            ? `<p class="mfa-push__warn">Nigdy nie zatwierdzaj nieoczekiwanych próśb MFA — to technika „MFA fatigue”. Kliknij <strong>Odrzuć logowanie</strong>.</p>`
                            : ''
                        }
                      </div>
                    `
                      : `
                      <div class="mfa-blocked desk-feedback-enter">
                        <div class="mfa-blocked__icon" aria-hidden="true">${Icons.check(18)}</div>
                        <div class="mfa-blocked__title">Atak zablokowany</div>
                        <p>Odrzuciłeś nieautoryzowane logowanie. Zespół bezpieczeństwa otrzymał alert, a Twoje konto pozostało bezpieczne mimo wycieku hasła.</p>
                      </div>
                    `
              }
            </div>
          </div>
        </div>

        ${
          !isWithMfa && phase === 'breached'
            ? `
            <div class="inline-alert inline-alert--err desk-feedback-enter" role="status" style="margin-top:18px;margin-bottom:0;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
              <div>
                <strong>Wniosek:</strong> samo hasło — nawet długie i silne — nie ochroni konta, gdy wycieknie. Przełącz teraz symulację na <strong>Hasło + MFA</strong> i zatrzymaj atakującego.
              </div>
              <button type="button" class="eg-btn eg-btn-light-p" style="padding:8px 14px;font-size:13.5px;" data-mfa-mode="with-mfa">
                <span>Włącz MFA i zobacz różnicę</span>
                ${Icons.arrowRight(14)}
              </button>
            </div>
          `
            : isWithMfa && phase === 'blocked'
              ? `
              <div class="inline-alert inline-alert--ok desk-feedback-enter" role="status" style="margin-top:18px;margin-bottom:0;">
                <strong>✓ Zapamiętaj z tej historii:</strong> silne hasło to zamek w drzwiach — ale jeśli ktoś skopiuje klucz, <strong>MFA działa jak zasuwa od środka i alarm na Twoim telefonie</strong>. Bez fizycznego dostępu do Twojego urządzenia atakujący zostaje przed drzwiami.
              </div>
            `
              : ''
        }

        <div class="lesson-nav" style="margin-top:26px;">
          <button type="button" class="eg-btn eg-btn-light-s" data-pwd-step="tester">
            ${Icons.arrowLeft(15)}
            <span>Wróć do testera haseł</span>
          </button>
          <button type="button" class="eg-btn eg-btn-light-p" data-pwd-step="quiz">
            <span>Przejdź do krótkiego sprawdzenia</span>
            ${Icons.arrowRight(15)}
          </button>
        </div>
      </article>
    `;
  }

  function renderQuiz({
    escapeHtml,
    routeHref,
    Icons,
    course,
    pwdState,
    savedProgress,
    phishingDone,
    deskDone,
    classDone,
    incDone,
  }) {
    const answers = pwdState.answers || {};
    const allSolved = QUIZ_QUESTIONS.every((q) => Boolean(answers[q.id]?.solved));
    const pwdDone = Boolean(savedProgress && savedProgress.completed) || Boolean(pwdState.finalized);
    const doneCount =
      (phishingDone ? 1 : 0) +
      (deskDone ? 1 : 0) +
      (classDone ? 1 : 0) +
      (incDone ? 1 : 0) +
      (pwdDone ? 1 : 0);

    return `
      <article class="lesson-article" style="max-width:780px;">
        <div class="lesson-meta tabular">
          Moduł 5 z 5 · ISO/IEC 27001 · A.5.17 · Krok 4 z 4 · Krótkie sprawdzenie
        </div>
        <h1 class="lesson-title">Krótkie sprawdzenie: hasła i MFA</h1>
        <p class="lesson-lead">
          Odpowiedz na 2 krótkie pytania, aby utrwalić zasady bezpiecznych haseł i uwierzytelniania wieloskładnikowego.
        </p>

        ${QUIZ_QUESTIONS.map((q) => {
          const st = answers[q.id] || { selectedId: null, solved: false };
          const selectedOpt = q.options.find((o) => o.id === st.selectedId) || null;
          const isSolved = Boolean(st.solved);

          return `
            <section class="inc-step">
              <div class="inc-step__head">
                <div class="lesson-meta tabular" style="margin-bottom:4px;">${escapeHtml(q.kicker)}</div>
                <h2 class="inc-step__title">${escapeHtml(q.question)}</h2>
              </div>

              <div class="inc-choices" role="radiogroup" aria-label="${escapeHtml(q.question)}">
                ${q.options
                  .map((opt, idx) => {
                    const isSelected = st.selectedId === opt.id;
                    let cls = '';
                    if (isSelected && opt.isCorrect) cls = 'is-correct';
                    else if (isSelected && !opt.isCorrect) cls = 'is-wrong';
                    else if (isSolved && opt.isCorrect) cls = 'is-correct';

                    const iconSvg =
                      cls === 'is-correct'
                        ? `<svg class="inc-choice__svg inc-choice__svg--check" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5L6.5 12L13 4.5"/></svg>`
                        : cls === 'is-wrong'
                          ? `<svg class="inc-choice__svg inc-choice__svg--x" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 4L12 12M12 4L4 12"/></svg>`
                          : '';

                    return `
                      <button
                        type="button"
                        role="radio"
                        aria-checked="${isSelected}"
                        class="inc-choice ${cls}"
                        data-pwd-answer="${escapeHtml(q.id)}::${escapeHtml(opt.id)}"
                        ${isSolved ? 'disabled' : ''}
                      >
                        <span class="inc-choice__box" aria-hidden="true">${iconSvg}</span>
                        <span class="inc-choice__letter tabular">${['A.', 'B.', 'C.'][idx]}</span>
                        <span class="inc-choice__text">${escapeHtml(opt.text)}</span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>

              ${
                selectedOpt
                  ? `
                  <div class="inline-alert ${selectedOpt.isCorrect ? 'inline-alert--ok' : 'inline-alert--err'} desk-feedback-enter" role="status" style="margin-top:12px;margin-bottom:0;">
                    <strong>${selectedOpt.isCorrect ? '✓ Poprawna odpowiedź.' : 'Niepoprawna odpowiedź.'}</strong> ${escapeHtml(selectedOpt.explanation)}
                  </div>
                `
                  : ''
              }
            </section>
          `;
        }).join('')}

        ${
          allSolved || pwdDone
            ? `
            <div class="desk-success-card desk-feedback-enter" role="status" style="margin-top:24px;">
              <div class="desk-success-card__head">
                <span class="desk-success-card__icon" aria-hidden="true">${Icons.check(18)}</span>
                <div>
                  <h2 class="desk-success-card__title">
                    ${pwdDone ? (doneCount === 5 ? 'Wszystkie 5 modułów warsztatów ukończone (5/5)' : 'Laboratorium haseł i MFA zaliczone') : 'Świetnie — oba pytania rozwiązane poprawnie'}
                  </h2>
                  <p class="desk-success-card__sub tabular">
                    Długie hasło (min. 12–14 znaków / fraza) + MFA + unikalność w menedżerze haseł · A.5.17
                  </p>
                </div>
              </div>
              <p class="desk-success-card__note">
                ${
                  pwdDone
                    ? doneCount === 5
                      ? 'Cała ścieżka „Warsztaty praktyczne: Security Awareness” została ukończona i zapisana ze statusem Zaliczono w Twoim panelu.'
                      : `Ukończenie Laboratorium haseł i MFA zostało zapisane (${doneCount}/5 modułów ukończonych).`
                    : 'Kliknij przycisk „Zakończ moduł” poniżej, aby zapisać ukończenie Laboratorium haseł i MFA w postępie warsztatów.'
                }
              </p>
            </div>
          `
            : ''
        }

        <div class="lesson-nav" style="margin-top:28px;">
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="eg-btn eg-btn-light-s" data-pwd-step="mfa-demo">
              ${Icons.arrowLeft(15)}
              <span>Wróć do symulacji MFA</span>
            </button>
            <button type="button" class="eg-btn eg-btn-light-s" data-pwd-reset>
              ${Icons.refresh(15)}
              <span>Powtórz moduł</span>
            </button>
          </div>

          <div class="lesson-nav__right">
            ${
              pwdDone
                ? `<a href="${routeHref('/panel')}" class="eg-btn eg-btn-light-p" data-nav="/panel">
                    <span>Wróć do panelu uczestnika</span>
                    ${Icons.arrowRight(15)}
                  </a>`
                : `<button
                    type="button"
                    class="eg-btn eg-btn-light-p"
                    data-pwd-complete="${escapeHtml(course.id)}"
                    ${allSolved ? '' : 'disabled'}
                  >
                    <span>${allSolved ? 'Zakończ moduł' : 'Odpowiedz poprawnie na oba pytania'}</span>
                    ${Icons.arrowRight(15)}
                  </button>`
            }
          </div>
        </div>
      </article>
    `;
  }

  function render(ctx) {
    const step = ctx.pwdState.step || 'theory';
    if (step === 'tester') return renderTester(ctx);
    if (step === 'mfa-demo') return renderMfaDemo(ctx);
    if (step === 'quiz') return renderQuiz(ctx);
    return renderTheory(ctx);
  }

  window.EuronetApp.Views.passwords = {
    SAMPLE_PASSWORDS,
    QUIZ_QUESTIONS,
    createDefaultState,
    analyzePassword,
    renderAnalysisHtml,
    render,
  };
})();
