/* ==========================================================================
   View: Home (/) — Preserved euronet.net.pl Homepage + Live Motion System
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};
  window.EuronetApp.Views = window.EuronetApp.Views || {};

  const HERO_TRACKS = [
    { label: 'Cyberbezpieczeństwo i podstawy SZBI (ISO/IEC 27001)', meta: 'ISO 27001 · 30 min', href: '/kurs/podstawy-bezpieczenstwa-informacji-iso27001' },
    { label: 'NIS2, uKSC i reagowanie na incydenty IT', meta: 'NIS2 Art. 23 · 25 min', href: '/kurs/nis2-i-reagowanie-na-incydenty' },
    { label: 'Dołącz do grupy firmowej kodem (join code)', meta: 'ALBA-BIURO-2026', href: '/dolacz' },
    { label: 'Panel uczestnika i pobieranie certyfikatów PDF', meta: 'EG/SZBI/2026', href: '/panel' },
    { label: 'Panel administracyjny i eksport raportów CSV', meta: 'ORG / SUPER ADMIN', href: '/admin' },
  ];

  const TOPIC_STRIP = [
    'Cyberbezpieczeństwo',
    'Szkolenia IT dla firm',
    'SZBI · ISO/IEC 27001:2022',
    'NIS2 / uKSC',
    'Security Awareness',
    'Ochrona przed phishingiem',
    'Reagowanie na incydenty 24h',
    'RODO i ochrona danych',
    'Bezpieczeństwo stanowiska i sieci',
    'Certyfikacja audytowa PDF',
  ];

  const ROLE_PATHS = [
    {
      meta: 'Zarząd · NIS2 · SZBI · Ryzyko',
      title: 'Zarząd i kierownictwo',
      description:
        'Praktyczne obowiązki kadry zarządzającej w obszarze cyberbezpieczeństwa, SZBI (ISO/IEC 27001), dyrektywy NIS2 i uKSC — od zarządzania ryzykiem po nadzór nad odpornością IT.',
      href: '/kurs/nis2-i-reagowanie-na-incydenty',
      cta: 'Przejdź do szkolenia NIS2',
    },
    {
      meta: 'Awareness · Phishing · RODO · A.6.3',
      title: 'Pracownicy — Cyberbezpieczeństwo i Awareness',
      description:
        'Codzienna higiena pracy z IT w biurze i pracy zdalnej: rozpoznawanie phishingu, bezpieczne hasła, czyste biurko i ekran, klasyfikacja plików oraz szybkie zgłaszanie incydentów.',
      href: '/kurs/podstawy-bezpieczenstwa-informacji-iso27001',
      cta: 'Otwórz szkolenie podstawowe',
    },
    {
      meta: 'Działy IT · Audyt · Raporty CSV',
      title: 'Zespoły IT, pełnomocnicy i administratorzy',
      description:
        'Wdrażanie zabezpieczeń technicznych, zarządzanie grupami szkoleniowymi przez kody dołączania, bieżący podgląd wyników oraz eksport certyfikatów i raportów CSV pod audyt.',
      href: '/admin',
      cta: 'Otwórz panel administracyjny',
    },
  ];

  const WORKFLOW_STEPS = [
    {
      meta: 'Krok 01 · Kod grupy',
      title: 'Dołączenie zespołów przez join_code',
      description:
        'Administrator tworzy grupy w organizacji (np. Biuro, IT, Zarząd) i przekazuje kod dołączania — pracownik zakłada konto i od razu widzi przypisane szkolenia IT i cyber.',
    },
    {
      meta: 'Krok 02 · Wideo, czytanka i egzamin',
      title: 'Nagranie, materiał praktyczny i test z puli',
      description:
        'Uczestnik ogląda nagranie lub transmisję na żywo, zapoznaje się z zwięzłym materiałem i rozwiązuje losowany zestaw pytań scenariuszowych z przetasowanymi odpowiedziami.',
    },
    {
      meta: 'Krok 03 · Certyfikat PDF i eksport CSV',
      title: 'Automatyczny certyfikat i raport pod audyt',
      description:
        'Po osiągnięciu progu zaliczenia system wydaje imienny certyfikat PDF z unikalnym numerem oraz dopisuje wynik do zbiorczego raportu CSV gotowego na audyt ISO 27001 i NIS2.',
    },
  ];

  const DEPT_STATUS = [
    { dept: 'Zarząd i kierownictwo', scope: 'NIS2 Art. 20 · Zarządzanie ryzykiem IT', pct: 100 },
    { dept: 'Dział IT i Infrastruktura', scope: 'Cyberbezpieczeństwo · Załącznik A · Incydenty', pct: 94 },
    { dept: 'Operacje i Obsługa Klienta', scope: 'Security Awareness · Phishing · SZBI', pct: 82 },
    { dept: 'Finanse i Administracja', scope: 'Ochrona danych · RODO · A.5.12', pct: 76 },
  ];

  function render({ escapeHtml, routeHref, prefersReducedMotion, currentUser }) {
    const { Icons } = window.EuronetApp;
    const reduce = prefersReducedMotion();

    const heroItemsHtml = HERO_TRACKS.map(
      (item, idx) => `
      <button type="button" class="eg-cc__item ${idx === 0 ? 'eg-ok' : ''}" data-nav="${escapeHtml(item.href)}">
        <span class="eg-cc__left">
          <span class="eg-cc__check">${Icons.check(10)}</span>
          <span>${escapeHtml(item.label)}</span>
        </span>
        <span class="eg-cc__right">
          <span class="eg-cc__meta tabular">${escapeHtml(item.meta)}</span>
          <span class="eg-cc__arrow">${Icons.arrowRight(13)}</span>
        </span>
      </button>
    `
    ).join('');

    const marqueeSet = TOPIC_STRIP.map(
      (t) => `<span class="eg-marq-item">${escapeHtml(t)}</span>`
    ).join('');
    const topicStripHtml = reduce ? marqueeSet : `${marqueeSet}${marqueeSet}`;

    const roleColumnsHtml = ROLE_PATHS.map(
      (role) => `
      <article class="eg-col eg-col--interactive eg-reveal">
        <div class="eg-col__meta tabular">${escapeHtml(role.meta)}</div>
        <h3 class="eg-col__title">${escapeHtml(role.title)}</h3>
        <p class="eg-col__desc">${escapeHtml(role.description)}</p>
        <button type="button" class="eg-det" data-nav="${escapeHtml(role.href)}">
          <span>${escapeHtml(role.cta)}</span>
          ${Icons.arrowRight(14)}
        </button>
      </article>
    `
    ).join('');

    const stepsHtml = WORKFLOW_STEPS.map(
      (step) => `
      <article class="eg-col eg-reveal">
        <div class="eg-col__meta tabular">${escapeHtml(step.meta)}</div>
        <h3 class="eg-col__title">${escapeHtml(step.title)}</h3>
        <p class="eg-col__desc">${escapeHtml(step.description)}</p>
      </article>
    `
    ).join('');

    const deptRowsHtml = DEPT_STATUS.map(
      (row) => `
      <div class="dept-row">
        <span class="dept-row__name">${escapeHtml(row.dept)}</span>
        <span class="dept-row__scope tabular">${escapeHtml(row.scope)}</span>
        <div class="dept-row__bar" aria-hidden="true">
          <div class="progress-bar">
            <div class="progress-bar__fill" data-bar-width="${row.pct}" style="width: ${reduce ? row.pct : 0}%"></div>
          </div>
        </div>
        <span class="dept-row__pct tabular">${row.pct}%</span>
      </div>
    `
    ).join('');

    const primaryCtaHref = currentUser ? '/panel' : '/login';
    const primaryCtaLabel = currentUser ? 'Przejdź do panelu uczestnika' : 'Zaloguj się do platformy';

    return `
      <main id="main-content">
        <section class="eg-hero">
          <div class="eg-grid-bg" aria-hidden="true"></div>
          <canvas id="egNet" aria-hidden="true"></canvas>
          <svg class="eg-arcs" viewBox="0 0 820 820" aria-hidden="true">
            <defs>
              <linearGradient id="egArc" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#4FC3F7" stop-opacity="0" />
                <stop offset="50%" stop-color="#4FC3F7" stop-opacity="0.35" />
                <stop offset="100%" stop-color="#3EE0A8" stop-opacity="0.5" />
              </linearGradient>
            </defs>
            <path class="eg-a1" d="M 410 820 A 410 410 0 0 1 820 410" />
            <path d="M 470 820 A 350 350 0 0 1 820 470" />
            <path class="eg-a1" d="M 530 820 A 290 290 0 0 1 820 530" />
            <path d="M 590 820 A 230 230 0 0 1 820 590" />
            <path d="M 650 820 A 170 170 0 0 1 820 650" />
            <path d="M 350 820 A 470 470 0 0 1 820 350" />
            <path class="eg-a1" d="M 250 820 A 570 570 0 0 1 820 250" />
          </svg>

          <div class="eg-wrap eg-hero__grid">
            <div>
              <div class="eg-eyebrow eg-reveal">Euronet Group · Szkolenia IT, Cyberbezpieczeństwo, SZBI i NIS2</div>
              <h1 class="eg-h1 eg-reveal">
                Szkolenia IT i cyberbezpieczeństwa, na których możesz <em class="eg-grad">polegać.</em>
              </h1>
              <p class="eg-lead eg-reveal">
                Praktyczna platforma szkoleniowa dla firm obejmująca IT, cyberbezpieczeństwo,
                SZBI (ISO/IEC 27001), NIS2, uKSC i Security Awareness — z nagraniami wideo,
                losowanymi egzaminami, certyfikatami PDF i raportami CSV pod audyt.
              </p>

              <div class="eg-hero__actions eg-reveal">
                <a href="${routeHref(primaryCtaHref)}" class="eg-btn eg-btn-p" data-nav="${primaryCtaHref}">
                  <span>${primaryCtaLabel}</span>
                  ${Icons.arrowRight(15)}
                </a>
                <a href="${routeHref('/dolacz')}" class="eg-btn eg-btn-g" data-nav="/dolacz">
                  <span>Dołącz kodem grupy</span>
                </a>
              </div>

              <div class="eg-hero__stats tabular eg-reveal">
                <div>
                  <div class="hero-stat__value"><span data-count="27">27</span>+</div>
                  <div class="hero-stat__label">lat w integracji IT</div>
                </div>
                <div>
                  <div class="hero-stat__value"><span data-count="4">4</span></div>
                  <div class="hero-stat__label">obszary: IT, Cyber, SZBI, NIS2</div>
                </div>
                <div>
                  <div class="hero-stat__value"><span data-count="100">100</span>%</div>
                  <div class="hero-stat__label">certyfikatów i raportów pod audyt</div>
                </div>
              </div>
            </div>

            <aside id="egCC" class="eg-cc eg-reveal" aria-label="Szybki wybór obszaru szkoleń">
              <div class="eg-cc__head">
                <div>
                  <div class="eg-cc__kicker">Od czego zaczynamy?</div>
                  <h2 class="eg-cc__title">Wybierz obszar szkoleń IT i cyber</h2>
                </div>
                <a
                  href="${routeHref(primaryCtaHref)}"
                  class="eg-ring"
                  data-nav="${primaryCtaHref}"
                  aria-label="Przejdź dalej"
                >
                  <svg class="eg-ring-svg" viewBox="0 0 48 48" aria-hidden="true">
                    <circle class="eg-ring-track" cx="24" cy="24" r="22" />
                    <circle id="egRing" cx="24" cy="24" r="22" />
                  </svg>
                  ${Icons.arrowRight(15)}
                </a>
              </div>

              <div id="egList" class="eg-cc__list">
                ${heroItemsHtml}
              </div>
              <div class="eg-cc__foot">
                <span>IT · Cyberbezpieczeństwo · SZBI · NIS2</span>
                <span>Certyfikaty PDF</span>
              </div>
            </aside>
          </div>
        </section>

        <div class="eg-marq" aria-label="Zakres tematyczny platformy">
          <div class="eg-marq-t">
            ${topicStripHtml}
          </div>
        </div>

        <section class="eg-sec">
          <div class="eg-wrap">
            <div class="eg-split">
              <div class="eg-reveal">
                <div class="eg-eyebrow eg-eyebrow--light">Ścieżki szkoleniowe</div>
                <h2 class="eg-h2">Twój partner w szkoleniach IT, cyberbezpieczeństwa i SZBI.</h2>
              </div>
              <p class="eg-copy eg-reveal">
                Program szkoleń tworzy <strong>zespół doradców i inżynierów Euronet Group</strong>,
                który od 1999 roku wspiera firmy w infrastrukturze IT, cyberbezpieczeństwie, SZBI (ISO/IEC 27001),
                RODO oraz wymaganiach NIS2 i uKSC. Moduły są przypisywane do grup i kończą się weryfikacją wiedzy.
              </p>
            </div>

            <div class="eg-cols-3">
              ${roleColumnsHtml}
            </div>
          </div>
        </section>

        <section class="eg-sec eg-sec--bg">
          <div class="eg-wrap">
            <div class="eg-split" style="margin-bottom: 36px;">
              <div class="eg-reveal">
                <div class="eg-eyebrow eg-eyebrow--light">Jak działamy</div>
                <h2 class="eg-h2">Prosty proces od przypisania ról do raportu pod audyt.</h2>
              </div>
              <p class="eg-copy eg-reveal">
                Bez rozbudowanych wdrożeń i ręcznego zbierania podpisów w arkuszach.
                Administrator organizacji ma stały wgląd w stopień przeszkolenia każdej grupy i eksportuje raport CSV jednym kliknięciem.
              </p>
            </div>

            <div class="eg-cols-3">
              ${stepsHtml}
            </div>

            <div class="status-panel eg-reveal">
              <div class="status-panel__head">
                <div class="status-panel__title">Przykładowy status przeszkolenia działów (IT, Cyberbezpieczeństwo, SZBI)</div>
                <div class="status-panel__sub tabular">Łącznie: 87% przeszkolonych pracowników · Gotowość pod audyt ISO 27001 i NIS2</div>
              </div>
              <div>
                ${deptRowsHtml}
              </div>
            </div>
          </div>
        </section>
      </main>
    `;
  }

  window.EuronetApp.Views.home = { render };
})();
