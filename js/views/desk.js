/* ==========================================================================
   Practical Clean Desk & Clear Screen Lab (ISO/IEC 27001 · A.7.7)
   Step 1: Intro -> Step 2: Interactive 3D Stylized Desk (Three.js) +
   Synchronized Accessible Text List -> Step 3: Summary with 3 Golden Rules
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};
  window.EuronetApp.Views = window.EuronetApp.Views || {};

  const DESK_ITEMS = [
    {
      id: 'desk-sticky',
      num: 1,
      title: 'Żółta karteczka z hasłem przyklejona do monitora',
      shortHint: 'Karteczka samoprzylepna z hasłem VPN i PIN-em na ramce ekranu',
      isMistake: true,
      clause: 'A.5.17 · A.7.7',
      explanation:
        'Zapisywanie haseł na karteczkach w widocznym miejscu niweczy kontrolę dostępu. Hasła przechowuj wyłącznie w zatwierdzonym firmowym menedżerze haseł.',
    },
    {
      id: 'desk-monitor',
      num: 2,
      title: 'Niezablokowany monitor z otwartą bazą klientów',
      shortHint: 'Widoczna tabela z danymi osobowymi (PESEL, numery kont) bez blokady ekranu',
      isMistake: true,
      clause: 'A.7.7 · Czysty ekran',
      explanation:
        'Pozostawienie otwartej sesji z danymi klientów umożliwia ich podejrzenie, sfotografowanie lub skopiowanie przez osobę przechodzącą obok. Zawsze blokuj ekran (Win + L lub Ctrl + Cmd + Q) przed odejściem.',
    },
    {
      id: 'desk-contract',
      num: 3,
      title: 'Luźny wydruk z danymi osobowymi (PESEL / umowa)',
      shortHint: 'Poufny dokument papierowy leżący na wierzchu blatu po lewej stronie',
      isMistake: true,
      clause: 'A.7.7 · Czyste biurko',
      explanation:
        'Umowy oraz wydruki z numerami PESEL nie mogą pozostawać na blacie podczas nieobecności pracownika. Przed wyjściem schowaj dokumenty do zamykanej szafki lub zniszcz w niszczarce.',
    },
    {
      id: 'desk-usb',
      num: 4,
      title: 'Nieznany pendrive USB leżący obok klawiatury',
      shortHint: 'Nośnik wymienny pozostawiony bez nadzoru na blacie',
      isMistake: true,
      clause: 'A.7.10 · A.7.7',
      explanation:
        'Nieoznakowany nośnik USB pozostawiony na biurku grozi wyciekiem danych po zgubieniu lub kradzieży, a nieznany pendrive może zawierać złośliwy kod (BadUSB). Nośniki służbowe przechowuj w zamkniętej szafce.',
    },
    {
      id: 'desk-folder',
      num: 5,
      title: 'Otwarta teczka z danymi finansowymi bez nadzoru',
      shortHint: 'Rozłożony raport finansowy Q4 z marżami i wynagrodzeniami po prawej stronie',
      isMistake: true,
      clause: 'A.5.12 · A.7.7',
      explanation:
        'Wewnętrzne zestawienia finansowe, marże i płace to informacje poufne firmy. Nawet krótka nieobecność wymaga zamknięcia teczki i schowania jej do zamykanego kontenera.',
    },
    {
      id: 'desk-drawer',
      num: 6,
      title: 'Zamknięta szuflada / kontener na klucz pod biurkiem',
      shortHint: 'Kontener biurkowy zamknięty na zamek z wyjętym kluczem',
      isMistake: false,
      clause: 'A.7.7 · Poprawna praktyka',
      explanation:
        'Kontener pod biurkiem jest zamknięty na zamek, a klucz został zabrany przez pracownika. To właściwe miejsce przechowywania dokumentów i nośników podczas nieobecności.',
    },
    {
      id: 'desk-mug',
      num: 7,
      title: 'Kubek z kawą (odsunięty bezpiecznie od sprzętu)',
      shortHint: 'Kubek na podkładce w lewym narożniku blatu, z dala od klawiatury',
      isMistake: false,
      clause: 'Element neutralny',
      explanation:
        'Kubek ustawiony na podkładce z dala od elektroniki i dokumentacji nie stwarza ryzyka naruszenia poufności ani uszkodzenia sprzętu firmowego.',
    },
    {
      id: 'desk-shredder',
      num: 8,
      title: 'Niszczarka dokumentów stojąca obok biurka',
      shortHint: 'Sprawna niszczarka biurowa przygotowana do bezpiecznego niszczenia wydruków',
      isMistake: false,
      clause: 'A.7.14 · Poprawna praktyka',
      explanation:
        'Obecność niszczarki przy stanowisku wspiera bezpieczne usuwanie niepotrzebnych wydruków z danymi osobowymi zamiast wyrzucania ich w całości do zwykłego kosza.',
    },
  ];

  const TOTAL_MISTAKES = DESK_ITEMS.filter((it) => it.isMistake).length;

  const GOLDEN_RULES = [
    {
      title: 'Zablokuj ekran przed wstaniem od krzesła',
      detail:
        'Użyj skrótu Win + L (Windows) lub Ctrl + Cmd + Q (macOS) za każdym razem, gdy odchodzisz od stanowiska — nawet na 2 minuty po kawę lub do drukarki. Automatyczna blokada po czasie to wyłącznie zabezpieczenie zapasowe.',
    },
    {
      title: 'Schowaj dokumenty, nośniki i notatki do zamykanej szafki',
      detail:
        'Na blacie nie zostawiaj wydruków z danymi osobowymi, otwartych teczek finansowych, nieoznakowanych pendrive’ów ani karteczek z hasłami. Klucz do kontenera zawsze wyjmuj z zamka.',
    },
    {
      title: 'Niszcz niepotrzebne wydruki i nie zostawiaj kartek na drukarce',
      detail:
        'Nieaktualne dokumenty z danymi klientów kieruj bezpośrednio do niszczarki, a wydruki poufne odbieraj natychmiast z podajnika drukarki współdzielonej.',
    },
  ];

  function renderFeedbackHtml(activeItem, escapeHtml) {
    const { Icons } = window.EuronetApp;
    if (!activeItem) {
      return `
        <div id="desk-feedback-box" class="inline-alert inline-alert--info" role="status" style="margin-top:16px;margin-bottom:20px;">
          Rozejrzyj się po biurku 3D (przeciągnij myszką lub palcem) i kliknij obiekt, aby ocenić, czy narusza zasadę czystego biurka i ekranu (A.7.7).
        </div>
      `;
    }
    if (activeItem.isMistake) {
      return `
        <div id="desk-feedback-box" class="inline-alert inline-alert--ok desk-feedback-enter" role="status" style="margin-top:16px;margin-bottom:20px;">
          <div class="desk-feedback-head">
            <span class="desk-feedback-check" aria-hidden="true">${Icons ? Icons.check(14) : '✓'}</span>
            <span>Dobrze — wykryto naruszenie · ${activeItem.num}. ${escapeHtml(activeItem.title)}</span>
            <span class="desk-feedback-clause tabular">${escapeHtml(activeItem.clause)}</span>
          </div>
          <div>${escapeHtml(activeItem.explanation)}</div>
        </div>
      `;
    }
    return `
      <div id="desk-feedback-box" class="inline-alert inline-alert--info desk-feedback-enter" role="status" style="margin-top:16px;margin-bottom:20px;">
        <div class="desk-feedback-head">
          <span>Element bezpieczny · ${activeItem.num}. ${escapeHtml(activeItem.title)}</span>
          <span class="desk-feedback-clause tabular">${escapeHtml(activeItem.clause)}</span>
        </div>
        <div>${escapeHtml(activeItem.explanation)}</div>
      </div>
    `;
  }

  function renderIntro({ escapeHtml, Icons, course }) {
    return `
      <article class="lesson-article">
        <div class="lesson-meta tabular">
          Moduł 2 z 5 · ISO/IEC 27001 · A.7.7 · Krok 1 z 3
        </div>
        <h1 class="lesson-title">Znajdź błędy na biurku (A.7.7 — czyste biurko i ekran)</h1>
        <p class="lesson-lead">
          Większość incydentów fizycznego wycieku danych nie wynika z włamania do budynku, lecz z pośpiechu w trakcie zwykłego dnia pracy.
        </p>

        <div class="reading-section" style="margin-bottom:28px;">
          <p>
            Godzina 11:15. Wychodzisz ze stanowiska w strefie open-space na 15-minutowe spotkanie w salce konferencyjnej.
            W tym samym momencie recepcja prowadzi przez biuro zewnętrznego serwisanta oraz nowego kontrahenta.
          </p>
          <p>
            W kolejnym kroku staniesz przed interaktywnym stanowiskiem 3D. Możesz się po nim rozglądać myszką lub palcem.
            Na biurku i wokół niego znajduje się <strong>8 obiektów</strong> — dokładnie <strong>5 z nich to błędy bezpieczeństwa (A.7.7)</strong>,
            a <strong>3 są elementami bezpiecznymi</strong>.
          </p>
        </div>

        <div class="scenario-callout" style="margin-bottom:28px;">
          <div class="scenario-callout__label">Jak wykonać ćwiczenie</div>
          <p class="scenario-callout__text">
            Przeciągnij widok 3D, aby dokładnie obejrzeć monitor, blat, przestrzeń pod biurkiem i otoczenie, a następnie klikaj wybrane elementy (lub korzystaj z listy tekstowej pod sceną).
          </p>
          <div class="scenario-callout__answer">
            <strong>Zasada ćwiczenia:</strong> Wskaż wyłącznie 5 faktycznych błędów bezpieczeństwa. Kliknięcie bezpiecznego elementu kończy próbę komunikatem błędu i wymaga rozpoczęcia audytu od nowa.
          </div>
        </div>

        <div class="lesson-nav">
          <button type="button" class="eg-btn eg-btn-light-s" data-open-phishing="${escapeHtml(course.id)}">
            ${Icons.arrowLeft(15)}
            <span>Wróć do Modułu 1 (Phishing)</span>
          </button>
          <button type="button" class="eg-btn eg-btn-light-p" data-desk-step="scene">
            <span>Otwórz scenę 3D biurka</span>
            ${Icons.arrowRight(15)}
          </button>
        </div>
      </article>
    `;
  }

  function renderScene({ escapeHtml, Icons, deskState }) {
    const checkedIds = Array.isArray(deskState.checkedIds) ? deskState.checkedIds : [];
    const checkedSet = new Set(checkedIds);
    const activeItem = DESK_ITEMS.find((it) => it.id === deskState.activeItemId) || null;

    const foundMistakes = DESK_ITEMS.filter((it) => it.isMistake && checkedSet.has(it.id)).length;
    const checkedSafe = DESK_ITEMS.filter((it) => !it.isMistake && checkedSet.has(it.id)).length;
    const allMistakesFound = foundMistakes === TOTAL_MISTAKES;
    const progressPct = Math.round((foundMistakes / TOTAL_MISTAKES) * 100);

    return `
      <article class="phishing-wide">
        <div class="lesson-meta tabular">
          Moduł 2 z 5 · ISO/IEC 27001 · A.7.7 · Krok 2 z 3
        </div>
        <div class="phishing-bar">
          <div>
            <h1 class="lesson-title" style="font-size:clamp(22px,2.4vw,28px);margin-bottom:4px;">
              Audyt stanowiska 3D: wskaż 5 błędów na biurku
            </h1>
            <p id="desk-progress-sub" class="phishing-bar__sub tabular">
              Znaleziono ${foundMistakes} z ${TOTAL_MISTAKES} błędów · Uwaga: wskazanie bezpiecznego elementu resetuje próbę
            </p>
          </div>
          <div class="phishing-bar__meter" aria-label="Postęp znajdowania błędów">
            <div class="phishing-bar__track">
              <div id="desk-progress-fill" class="phishing-bar__fill" style="width:${progressPct}%;"></div>
            </div>
            <span id="desk-progress-ratio" class="tabular">${foundMistakes}/${TOTAL_MISTAKES}</span>
          </div>
        </div>

        <div id="desk3d-stage" class="desk3d-stage" aria-label="Interaktywna scena 3D stanowiska pracy">
          <div class="desk3d-hud">
            <span class="desk3d-hud__hint">Przeciągnij myszką lub palcem, aby się rozejrzeć · Kliknij obiekt, aby go ocenić</span>
            <button type="button" class="desk3d-reset-btn" data-desk-reset-camera>
              ${Icons.refresh(13)}
              <span>Resetuj widok</span>
            </button>
          </div>

          <div class="desk3d-canvas-host" data-desk3d-canvas>
            <div class="desk3d-loading">Ładowanie sceny 3D stanowiska...</div>
          </div>

          <div class="desk3d-pins" data-desk3d-pins aria-hidden="true"></div>
          <div class="desk3d-tooltip" data-desk3d-tooltip role="tooltip"></div>

          <div class="desk3d-fallback" data-desk3d-fallback style="display:none;">
            <p class="desk3d-fallback__title">Widok 3D WebGL jest niedostępny w tej przeglądarce lub trybie offline</p>
            <p class="desk3d-fallback__desc">
              Możesz w pełni wykonać ćwiczenie, korzystając z klikalnej listy wszystkich 8 elementów stanowiska umieszczonej bezpośrednio poniżej.
            </p>
          </div>
        </div>

        ${renderFeedbackHtml(activeItem, escapeHtml)}

        <section class="desk-alt-section" aria-label="Lista elementów na biurku (mobile i dostępność)">
          <div class="desk-alt-section__head">
            <h2 class="desk-alt-section__title">Lista elementów na biurku (synchronizowana ze sceną 3D)</h2>
            <p class="desk-alt-section__sub">
              Każdy numer odpowiada znacznikowi w scenie 3D powyżej. Wygodna alternatywa dla telefonu, klawiatury lub urządzeń bez WebGL.
            </p>
          </div>

          <div id="desk-alt-list" class="desk-alt-list">
            ${DESK_ITEMS.map((item) => {
              const checked = checkedSet.has(item.id);
              const isActive = deskState.activeItemId === item.id;
              const statusLabel = checked
                ? item.isMistake
                  ? '✓ Wykryto błąd'
                  : 'Bezpieczny'
                : 'Sprawdź';
              const statusClass = checked
                ? item.isMistake
                  ? 'status-text--ok'
                  : 'status-text--idle'
                : 'status-text--idle';

              return `
                <button
                  type="button"
                  class="desk-alt-row ${isActive ? 'is-active' : ''} ${checked ? (item.isMistake ? 'is-found' : 'is-safe') : ''}"
                  data-desk-item="${escapeHtml(item.id)}"
                  aria-pressed="${checked}"
                >
                  <span class="desk-alt-row__num tabular">0${item.num}</span>
                  <span class="desk-alt-row__body">
                    <span class="desk-alt-row__title">${escapeHtml(item.title)}</span>
                    <span class="desk-alt-row__hint">${escapeHtml(item.shortHint)}</span>
                  </span>
                  <span class="desk-alt-row__status status-text ${statusClass} tabular">${statusLabel}</span>
                </button>
              `;
            }).join('')}
          </div>
        </section>

        <div class="lesson-nav" style="margin-top:24px;">
          <button type="button" class="eg-btn eg-btn-light-s" data-desk-step="intro">
            ${Icons.arrowLeft(15)}
            <span>Wróć do wprowadzenia</span>
          </button>
          <button
            id="desk-finish-btn"
            type="button"
            class="eg-btn eg-btn-light-p"
            data-desk-finish
            ${allMistakesFound ? '' : 'disabled'}
          >
            <span id="desk-finish-label">${allMistakesFound ? 'Przejdź do podsumowania (3 zasady A.7.7)' : `Znajdź pozostałe błędy (${TOTAL_MISTAKES - foundMistakes})`}</span>
            ${Icons.arrowRight(15)}
          </button>
        </div>
      </article>
    `;
  }

  function renderSummary({ escapeHtml, routeHref, Icons, course, deskState, phishingDone, classDone }) {
    const checkedSet = new Set(Array.isArray(deskState.checkedIds) ? deskState.checkedIds : []);
    const foundMistakes = DESK_ITEMS.filter((it) => it.isMistake && checkedSet.has(it.id)).length;
    const safeItems = DESK_ITEMS.filter((it) => !it.isMistake);

    return `
      <article class="lesson-article desk-feedback-enter">
        <div class="lesson-meta tabular">
          Moduł 2 z 5 · ISO/IEC 27001 · A.7.7 · Krok 3 z 3 · Podsumowanie
        </div>

        <div class="desk-success-card" role="status">
          <div class="desk-success-card__head">
            <span class="desk-success-card__icon" aria-hidden="true">${Icons.check(18)}</span>
            <div>
              <h1 class="desk-success-card__title">Gratulacje — audyt stanowiska zaliczony bezbłędnie</h1>
              <p class="desk-success-card__sub tabular">
                Wykryto ${foundMistakes} z ${TOTAL_MISTAKES} błędów bezpieczeństwa bez wskazania bezpiecznych elementów · Postęp został zapisany
              </p>
            </div>
          </div>
          <p class="desk-success-card__note">
            ${
              phishingDone && classDone
                ? 'Moduł 2 (Czyste biurko A.7.7) jest zaliczony. Możesz przejść dalej do pozostałych modułów warsztatowych.'
                : 'Moduł 2 (Czyste biurko A.7.7) został zaliczony. Przejdź do kolejnego modułu: Klasyfikacja informacji (A.5.12).'
            }
          </p>
        </div>

        <section class="desk-summary-sec">
          <h2 class="portal-h2">Elementy prawidłowe na tym stanowisku (nie są zaniedbaniem)</h2>
          <p class="portal-sub">
            W przeciwieństwie do hasła na monitorze, odblokowanego ekranu czy luźnych wydruków z PESEL, te ${safeItems.length} elementy są całkowicie prawidłowe i zgodne z dobrymi praktykami SZBI:
          </p>
          <div class="clean-list">
            ${safeItems
              .map(
                (item) => `
              <div class="review-item">
                <div class="clean-row__meta tabular">
                  <span class="status-text status-text--ok">✓ Prawidłowy element (brak zaniedbania)</span> · Obiekt #${item.num} · ${escapeHtml(item.clause)}
                </div>
                <div class="review-item__q">${escapeHtml(item.title)}</div>
                <p class="review-item__exp">${escapeHtml(item.explanation)}</p>
              </div>
            `
              )
              .join('')}
          </div>
        </section>

        <section class="desk-summary-sec">
          <h2 class="portal-h2">3 zasady przed odejściem od biurka (A.7.7)</h2>
          <ol class="lesson-rules" style="margin-top:16px;">
            ${GOLDEN_RULES.map(
              (rule, idx) => `
              <li class="lesson-rule">
                <span class="lesson-rule__num tabular">0${idx + 1}</span>
                <div>
                  <div class="lesson-rule__title">${escapeHtml(rule.title)}</div>
                  <p class="lesson-rule__text">${escapeHtml(rule.detail)}</p>
                </div>
              </li>
            `
            ).join('')}
          </ol>
        </section>

        <div class="lesson-nav" style="margin-top:28px;">
          <button type="button" class="eg-btn eg-btn-light-s" data-desk-reset>
            ${Icons.refresh(15)}
            <span>Powtórz ćwiczenie</span>
          </button>

          <div class="lesson-nav__right">
            <a href="${routeHref('/panel')}" class="eg-btn eg-btn-light-s" data-nav="/panel">
              <span>Wróć do panelu</span>
            </a>
            <button type="button" class="eg-btn eg-btn-light-p" data-open-classification="${escapeHtml(course.id)}">
              <span>Przejdź do Modułu 3 (Klasyfikacja A.5.12)</span>
              ${Icons.arrowRight(15)}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderFailed({ escapeHtml, Icons, deskState }) {
    const failedItem = DESK_ITEMS.find((it) => it.id === deskState.failedItemId) || null;
    const prevFound = Number(deskState.failedFoundCount) || 0;

    return `
      <article class="lesson-article desk-error-enter">
        <div class="lesson-meta tabular">
          Moduł 2 z 5 · ISO/IEC 27001 · A.7.7 · Próba przerwana
        </div>

        <div class="desk-error-card" role="alert">
          <div class="desk-error-card__head">
            <span class="desk-error-card__icon" aria-hidden="true">${Icons.x(18)}</span>
            <div>
              <h1 class="desk-error-card__title">Pomyłka — ten element na biurku jest bezpieczny</h1>
              <p class="desk-error-card__sub tabular">
                Przed pomyłką znaleziono: ${prevFound} z ${TOTAL_MISTAKES} błędów · Postęp w ćwiczeniu został wyzerowany
              </p>
            </div>
          </div>

          ${
            failedItem
              ? `
              <div class="desk-error-card__detail">
                <div class="desk-error-card__item tabular">
                  Wskazany obiekt: ${failedItem.num}. ${escapeHtml(failedItem.title)} · ${escapeHtml(failedItem.clause)}
                </div>
                <p class="desk-error-card__exp">${escapeHtml(failedItem.explanation)}</p>
              </div>
            `
              : ''
          }

          <p class="desk-error-card__rule">
            Aby zaliczyć audyt czystego biurka i ekranu (A.7.7), wskaż wyłącznie <strong>5 faktycznych naruszeń bezpieczeństwa</strong> — bez oznaczania bezpiecznych elementów stanowiska.
          </p>
        </div>

        <div class="lesson-nav" style="margin-top:24px;">
          <button type="button" class="eg-btn eg-btn-light-s" data-desk-step="intro">
            ${Icons.arrowLeft(15)}
            <span>Wróć do instrukcji</span>
          </button>
          <button type="button" class="eg-btn eg-btn-light-p" data-desk-reset>
            ${Icons.refresh(15)}
            <span>Rozpocznij audyt od nowa</span>
            ${Icons.arrowRight(15)}
          </button>
        </div>
      </article>
    `;
  }

  function render(ctx) {
    const step = ctx.deskState.step || 'intro';
    if (step === 'scene') return renderScene(ctx);
    if (step === 'failed') return renderFailed(ctx);
    if (step === 'summary') return renderSummary(ctx);
    return renderIntro(ctx);
  }

  window.EuronetApp.Views.desk = {
    DESK_ITEMS,
    TOTAL_MISTAKES,
    GOLDEN_RULES,
    renderFeedbackHtml,
    render,
  };
})();
