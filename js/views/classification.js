/* ==========================================================================
   Module 3: Information Classification (ISO/IEC 27001 · A.5.12)
   Step 1: Intro + 3 Category Cheat-Sheet -> Step 2: Interactive Drag & Drop
   + Click-to-Assign (8 Documents -> Jawne / Wewnętrzne / Poufne) ->
   Step 3: Instant Feedback, Explanations & Module Completion
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};
  window.EuronetApp.Views = window.EuronetApp.Views || {};

  const CATEGORIES = [
    {
      id: 'jawne',
      label: 'Jawne (Publiczne)',
      shortLabel: 'Jawne',
      definition: 'Można je swobodnie publikować na zewnątrz.',
    },
    {
      id: 'wewnetrzne',
      label: 'Wewnętrzne',
      shortLabel: 'Wewnętrzne',
      definition: 'Przeznaczone wyłącznie do użytku pracowników organizacji.',
    },
    {
      id: 'poufne',
      label: 'Poufne',
      shortLabel: 'Poufne',
      definition: 'Wrażliwe dane (osobowe, finansowe, bezpieczeństwa, hasła); wyciek grozi szkodą lub karą.',
    },
  ];

  const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

  const CLASSIFICATION_DOCS = [
    {
      id: 'doc-hours',
      title: 'Publiczny harmonogram pracy / godziny otwarcia',
      desc: 'Standardowe godziny obsługi klienta w siedzibie firmy przykładowej.',
      fileExt: 'PDF',
      correctCategory: 'jawne',
      explanation:
        'Godziny otwarcia i obsługi są przeznaczone dla wszystkich interesariuszy oraz klientów, więc stanowią informację jawną.',
    },
    {
      id: 'doc-press',
      title: 'Informacja prasowa opublikowana na stronie WWW',
      desc: 'Oficjalny komunikat o nowym produkcie przygotowany do publikacji w mediach.',
      fileExt: 'DOCX',
      correctCategory: 'jawne',
      explanation:
        'Zatwierdzone materiały prasowe publikowane na stronie WWW są celowo udostępniane publicznie i należą do kategorii jawnej.',
    },
    {
      id: 'doc-office',
      title: 'Wewnętrzna procedura zamawiania artykułów biurowych',
      desc: 'Instrukcja dla zespołów opisująca obieg wniosków administracyjnych w organizacji.',
      fileExt: 'PDF',
      correctCategory: 'wewnetrzne',
      explanation:
        'Wewnętrzne procedury operacyjne nie zawierają danych wrażliwych, ale służą wyłącznie pracownikom organizacji i nie powinny być publikowane na zewnątrz.',
    },
    {
      id: 'doc-policy',
      title: 'Polityka bezpieczeństwa informacji (dokument roboczy dla pracowników)',
      desc: 'Zestaw wewnętrznych zasad i obowiązków w ramach SZBI dla personelu.',
      fileExt: 'DOCX',
      correctCategory: 'wewnetrzne',
      explanation:
        'Robocza polityka bezpieczeństwa kierowana do personelu porządkuje wewnętrzne reguły organizacji — jej właściwa klasa to informacje wewnętrzne.',
    },
    {
      id: 'doc-payroll',
      title: 'Lista płac i numery PESEL pracowników',
      desc: 'Zestawienie miesięcznych wynagrodzeń oraz danych identyfikacyjnych kadry.',
      fileExt: 'XLSX',
      correctCategory: 'poufne',
      explanation:
        'Wynagrodzenia i numery PESEL to chronione dane osobowe i finansowe — ich ujawnienie stanowi poważne naruszenie ochrony danych i grozi karą.',
    },
    {
      id: 'doc-nda',
      title: 'Umowa z kontrahentem zawierająca warunki cenowe i NDA',
      desc: 'Wynegocjowany cennik usług oraz klauzule poufności dla Kontrahenta A.',
      fileExt: 'PDF',
      correctCategory: 'poufne',
      explanation:
        'Warunki cenowe oraz zobowiązania NDA chronią tajemnicę przedsiębiorstwa i relacje handlowe, dlatego wymagają klasyfikacji jako poufne.',
    },
    {
      id: 'doc-keys',
      title: 'Kopie zapasowe haseł i klucze dostępowe do serwerów',
      desc: 'Poświadczenia administracyjne do kluczowych systemów wewnętrznych.',
      fileExt: 'KEY',
      correctCategory: 'poufne',
      explanation:
        'Klucze dostępowe i kopie haseł dają bezpośrednią kontrolę nad infrastrukturą IT — muszą podlegać najwyższej ochronie jako informacje poufne.',
    },
    {
      id: 'doc-vuln',
      title: 'Raport z audytu podatności i listy luk w systemach IT',
      desc: 'Wykaz zidentyfikowanych słabości w aplikacji i systemie wewnętrznym.',
      fileExt: 'PDF',
      correctCategory: 'poufne',
      explanation:
        'Raport z podatności to gotowa instrukcja dla atakującego — zawsze wymaga ochrony jako informacja poufna.',
    },
  ];

  function fileIconSvg(ext) {
    const isKey = ext === 'KEY';
    if (isKey) {
      return `<svg class="doc-card__icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`;
    }
    return `<svg class="doc-card__icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`;
  }

  function renderIntro({ escapeHtml, Icons, course, savedProgress }) {
    return `
      <article class="lesson-article">
        <div class="lesson-meta tabular">
          Moduł 3 z 5 · ISO/IEC 27001 · A.5.12 · Krok 1 z 3${savedProgress?.completed ? ` · Zaliczono (${savedProgress.score}/${savedProgress.total})` : ''}
        </div>
        <h1 class="lesson-title">Klasyfikacja informacji (A.5.12)</h1>
        <p class="lesson-lead">
          Nie każdy dokument w firmie wymaga szyfrowania i zamykania w sejfie, ale nie każdy może też trafić do otwartego katalogu lub załącznika w zwykłym mailu.
        </p>

        <div class="reading-section" style="margin-bottom:26px;">
          <p>
            Klasyfikacja informacji w Systemie Zarządzania Bezpieczeństwem Informacji (SZBI) pozwala każdemu pracownikowi szybko ocenić, jak bezpiecznie obchodzić się z danym plikiem lub dokumentem.
            Dzięki prostemu podziałowi na trzy poziomy wiadomo od razu, co wolno opublikować, co powinno pozostać wewnątrz organizacji, a co wymaga szczególnej ochrony przed nieuprawnionym dostępem.
            Właściwe oznaczanie dokumentów ogranicza ryzyko przypadkowych wycieków oraz ułatwia codzienne decyzje przy udostępnianiu plików.
          </p>
        </div>

        <section class="lesson-section" style="margin-bottom:28px;">
          <h2>Ściąga — 3 kategorie klasyfikacji</h2>
          <ol class="lesson-rules">
            ${CATEGORIES.map(
              (cat, idx) => `
              <li class="lesson-rule">
                <span class="lesson-rule__num tabular">0${idx + 1}</span>
                <div>
                  <div class="lesson-rule__title">${escapeHtml(cat.label)}</div>
                  <p class="lesson-rule__text">${escapeHtml(cat.definition)}</p>
                </div>
              </li>
            `
            ).join('')}
          </ol>
        </section>

        <div class="lesson-nav">
          <button type="button" class="eg-btn eg-btn-light-s" data-open-desk="${escapeHtml(course.id)}">
            ${Icons.arrowLeft(15)}
            <span>Wróć do Modułu 2 (Biurko A.7.7)</span>
          </button>
          <button type="button" class="eg-btn eg-btn-light-p" data-class-step="sort">
            <span>Rozpocznij sortowanie</span>
            ${Icons.arrowRight(15)}
          </button>
        </div>
      </article>
    `;
  }

  function renderDocCard(doc, { assignedCat, selectedDocId, escapeHtml }) {
    const isSelected = selectedDocId === doc.id;
    return `
      <div
        class="doc-card ${isSelected ? 'is-selected' : ''} ${assignedCat ? 'is-placed' : ''}"
        draggable="true"
        data-drag-doc="${escapeHtml(doc.id)}"
        data-class-select="${escapeHtml(doc.id)}"
        role="button"
        tabindex="0"
        aria-pressed="${isSelected}"
        aria-label="${escapeHtml(doc.title)}"
      >
        <div class="doc-card__top">
          ${fileIconSvg(doc.fileExt)}
          <div class="doc-card__info">
            <div class="doc-card__title">${escapeHtml(doc.title)}</div>
            <div class="doc-card__desc">${escapeHtml(doc.desc)}</div>
          </div>
          <span class="doc-card__ext tabular">${escapeHtml(doc.fileExt)}</span>
        </div>

        <div class="doc-card__quick" role="group" aria-label="Szybkie przypisanie kategorii">
          ${CATEGORIES.map(
            (cat) => `
            <button
              type="button"
              class="doc-quick-btn ${assignedCat === cat.id ? 'is-active' : ''}"
              data-class-assign="${escapeHtml(doc.id)}::${escapeHtml(cat.id)}"
              aria-pressed="${assignedCat === cat.id}"
            >
              ${escapeHtml(cat.shortLabel)}
            </button>
          `
          ).join('')}
        </div>
      </div>
    `;
  }

  function renderSort({ escapeHtml, Icons, classState }) {
    const assignments = classState.assignments || {};
    const selectedDocId = classState.selectedDocId || null;
    const total = CLASSIFICATION_DOCS.length;
    const assignedCount = CLASSIFICATION_DOCS.filter((d) => Boolean(assignments[d.id])).length;
    const allAssigned = assignedCount === total;
    const pct = Math.round((assignedCount / total) * 100);

    const unassignedDocs = CLASSIFICATION_DOCS.filter((d) => !assignments[d.id]);
    const selectedDoc = CLASSIFICATION_DOCS.find((d) => d.id === selectedDocId) || null;

    return `
      <article class="phishing-wide">
        <div class="lesson-meta tabular">
          Moduł 3 z 5 · ISO/IEC 27001 · A.5.12 · Krok 2 z 3
        </div>

        <div class="phishing-bar">
          <div>
            <h1 class="lesson-title" style="font-size:clamp(22px,2.4vw,28px);margin-bottom:4px;">
              Przypisz 8 dokumentów do właściwej kategorii
            </h1>
            <p class="phishing-bar__sub tabular">
              Przypisano ${assignedCount} z ${total} dokumentów · Przeciągnij kartę albo użyj kliknięcia (przycisków na karcie lub w kolumnie)
            </p>
          </div>
          <div class="phishing-bar__meter" aria-label="Postęp sortowania dokumentów">
            <div class="phishing-bar__track">
              <div class="phishing-bar__fill" style="width:${pct}%;"></div>
            </div>
            <span class="tabular">${assignedCount}/${total}</span>
          </div>
        </div>

        ${
          selectedDoc
            ? `
            <div class="inline-alert inline-alert--info" role="status" style="margin-bottom:16px;">
              Wybrano dokument: <strong>${escapeHtml(selectedDoc.title)}</strong> — kliknij poniżej wybraną kolumnę (Jawne, Wewnętrzne lub Poufne), aby go przenieść.
            </div>
          `
            : ''
        }

        <section class="class-pool" data-drop-zone="pool" aria-label="Dokumenty do sklasyfikowania">
          <div class="class-pool__head">
            <span class="class-pool__title">Dokumenty do przypisania</span>
            <span class="class-pool__count tabular">${unassignedDocs.length} pozostało</span>
          </div>

          ${
            unassignedDocs.length > 0
              ? `
              <div class="class-pool__grid">
                ${unassignedDocs
                  .map((doc) =>
                    renderDocCard(doc, { assignedCat: null, selectedDocId, escapeHtml })
                  )
                  .join('')}
              </div>
            `
              : `
              <div class="class-pool__empty">
                Wszystkie ${total} dokumentów zostało przypisanych do kategorii. Możesz jeszcze przenieść dowolny plik między kolumnami lub kliknąć <strong>Sprawdź odpowiedzi</strong>.
              </div>
            `
          }
        </section>

        <section class="class-columns" aria-label="Kategorie klasyfikacji informacji">
          ${CATEGORIES.map((cat) => {
            const colDocs = CLASSIFICATION_DOCS.filter((d) => assignments[d.id] === cat.id);
            return `
              <div
                class="class-col ${selectedDocId ? 'is-ready-target' : ''}"
                data-drop-zone="${escapeHtml(cat.id)}"
                role="region"
                aria-label="Kategoria: ${escapeHtml(cat.label)}"
              >
                <div class="class-col__head">
                  <div>
                    <div class="class-col__title">${escapeHtml(cat.label)}</div>
                    <div class="class-col__def">${escapeHtml(cat.definition)}</div>
                  </div>
                  <span class="class-col__count tabular">${colDocs.length}</span>
                </div>

                <div class="class-col__body">
                  ${
                    colDocs.length > 0
                      ? colDocs
                          .map((doc) =>
                            renderDocCard(doc, {
                              assignedCat: cat.id,
                              selectedDocId,
                              escapeHtml,
                            })
                          )
                          .join('')
                      : `<div class="class-col__placeholder">${
                          selectedDocId
                            ? `Kliknij tutaj, aby przypisać do: ${escapeHtml(cat.shortLabel)}`
                            : 'Upuść dokument tutaj'
                        }</div>`
                  }
                </div>
              </div>
            `;
          }).join('')}
        </section>

        <div class="lesson-nav" style="margin-top:24px;">
          <button type="button" class="eg-btn eg-btn-light-s" data-class-step="intro">
            ${Icons.arrowLeft(15)}
            <span>Wróć do ściągi</span>
          </button>
          <button
            type="button"
            class="eg-btn eg-btn-light-p"
            data-class-check
            ${allAssigned ? '' : 'disabled'}
          >
            <span>${allAssigned ? 'Sprawdź odpowiedzi' : `Przypisz pozostałe dokumenty (${total - assignedCount})`}</span>
            ${Icons.arrowRight(15)}
          </button>
        </div>
      </article>
    `;
  }

  function renderResult({ escapeHtml, Icons, course, classState, phishingDone, deskDone, incDone }) {
    const assignments = classState.assignments || {};
    const total = CLASSIFICATION_DOCS.length;
    const evaluated = CLASSIFICATION_DOCS.map((doc) => {
      const chosen = assignments[doc.id] || null;
      const isCorrect = chosen === doc.correctCategory;
      return { doc, chosen, isCorrect };
    });

    const correctCount = evaluated.filter((e) => e.isCorrect).length;
    const wrongCount = total - correctCount;
    const pct = Math.round((correctCount / total) * 100);
    const allModulesDone = Boolean(phishingDone && deskDone && incDone);

    return `
      <article class="lesson-article desk-feedback-enter">
        <div class="lesson-meta tabular">
          Moduł 3 z 5 · ISO/IEC 27001 · A.5.12 · Krok 3 z 3 · Podsumowanie
        </div>

        ${
          wrongCount === 0
            ? `
            <div class="desk-success-card" role="status">
              <div class="desk-success-card__head">
                <span class="desk-success-card__icon" aria-hidden="true">${Icons.check(18)}</span>
                <div>
                  <h1 class="desk-success-card__title">Poprawnie sklasyfikowano ${correctCount} z ${total} dokumentów (${pct}%)</h1>
                  <p class="desk-success-card__sub tabular">
                    Wszystkie pliki trafiły do właściwej kategorii klasyfikacji · Wynik zapisany w postępie warsztatów
                  </p>
                </div>
              </div>
              <p class="desk-success-card__note">
                ${
                  allModulesDone
                    ? 'Wszystkie 4 moduły kursu „Warsztaty praktyczne: Security Awareness” zostały ukończone — kurs ma status Zaliczono w Twoim panelu.'
                    : 'Moduł 3 (Klasyfikacja informacji A.5.12) został ukończony. Kliknij poniżej, aby przejść do ostatniego modułu: Symulatora zgłaszania incydentu.'
                }
              </p>
            </div>
          `
            : `
            <div class="result-summary result-summary--neutral" role="status">
              <div class="result-summary__status tabular">
                Poprawnie sklasyfikowano ${correctCount} z ${total} dokumentów (${pct}%)
              </div>
              <p class="result-summary__score" style="margin-bottom:0;">
                Wskazano ${wrongCount} ${wrongCount === 1 ? 'pomyłkę' : wrongCount < 5 ? 'pomyłki' : 'pomyłek'}. Sprawdź poniżej właściwe kategorie i krótkie wyjaśnienia — możesz poprawić wynik przed zakończeniem modułu.
              </p>
            </div>
          `
        }

        <section class="review-section" style="margin-top:24px;">
          <h2 class="portal-h2">Szczegółowe sprawdzenie (${total} dokumentów)</h2>
          <div class="clean-list">
            ${evaluated
              .map(({ doc, chosen, isCorrect }) => {
                const chosenLabel = chosen && CATEGORY_MAP[chosen] ? CATEGORY_MAP[chosen].shortLabel : 'Brak';
                const correctLabel = CATEGORY_MAP[doc.correctCategory].shortLabel;

                return `
                  <div class="review-item">
                    <div class="clean-row__meta tabular">
                      ${
                        isCorrect
                          ? `<span class="status-text status-text--ok">✓ Poprawnie</span> · Kategoria: ${escapeHtml(correctLabel)} · ${escapeHtml(doc.fileExt)}`
                          : `<span class="status-text status-text--err">Błąd</span> · Wybrano: ${escapeHtml(chosenLabel)} · Prawidłowo: <strong>${escapeHtml(correctLabel)}</strong> · ${escapeHtml(doc.fileExt)}`
                      }
                    </div>
                    <div class="review-item__q">${escapeHtml(doc.title)}</div>
                    ${
                      isCorrect
                        ? `
                        <details class="class-exp-details">
                          <summary>Pokaż krótkie wyjaśnienie</summary>
                          <p class="review-item__exp" style="margin-top:6px;">${escapeHtml(doc.explanation)}</p>
                        </details>
                      `
                        : `<p class="review-item__exp"><strong>Wyjaśnienie:</strong> ${escapeHtml(doc.explanation)}</p>`
                    }
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>

        <div class="lesson-nav" style="margin-top:28px;">
          <button type="button" class="eg-btn eg-btn-light-s" data-class-reset>
            ${Icons.refresh(15)}
            <span>Spróbuj ponownie</span>
          </button>

          <button type="button" class="eg-btn eg-btn-light-p" data-class-complete="${escapeHtml(course.id)}">
            <span>Zakończ moduł / Przejdź do Modułu 4</span>
            ${Icons.arrowRight(15)}
          </button>
        </div>
      </article>
    `;
  }

  function render(ctx) {
    const step = ctx.classState.step || 'intro';
    if (step === 'sort') return renderSort(ctx);
    if (step === 'result') return renderResult(ctx);
    return renderIntro(ctx);
  }

  window.EuronetApp.Views.classification = {
    CATEGORIES,
    CLASSIFICATION_DOCS,
    render,
  };
})();
