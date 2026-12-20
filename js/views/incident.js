/* ==========================================================================
   Module 4: Incident Reporting Story Simulator — "Piątek, 14:40" (A.6.8)
   Cohesive 3-act story on a 16:9 simulated workstation monitor with advancing
   system clock: 14:40 (Sent mail) -> 14:48 (.locked desktop) -> 14:55 (Ticket)
   -> 15:00 (Incident contained + 3 Golden Rules + Module completion).
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};
  window.EuronetApp.Views = window.EuronetApp.Views || {};

  const ACTS = {
    'act-1': {
      id: 'act-1',
      num: 1,
      time: '14:40',
      label: 'Akt 1 · 14:40',
      title: 'Pośpiech i pomyłka przy wysyłce',
      narration:
        'Piątek, 14:40. Kończysz tydzień i chcesz jeszcze tylko wysłać plik z danymi osobowymi do działu kadr. W pośpiechu wybierasz pierwszą podpowiedź z autouzupełniania i klikasz Wyślij. Po chwili w folderze Wysłane widzisz, że trafił na zewnętrzny adres.',
      options: [
        {
          id: 'a1-report',
          text: 'Natychmiast zgłaszam pomyłkę do IOD i przełożonego, podając jakie dane i do kogo trafiły.',
          isCorrect: true,
          feedback:
            'Dobra decyzja. IOD od razu przyjął zgłoszenie i uruchomił procedurę kontaktu z odbiorcą. Wracasz do biurka, żeby dokończyć resztę spraw...',
        },
        {
          id: 'a1-wait',
          text: 'Czekam do poniedziałku — może odbiorca nie otworzy załącznika.',
          isCorrect: false,
          feedback:
            'Błędna decyzja — tracisz kluczowy czas z ustawowych terminów (24h wczesne ostrzeżenie NIS2 / 72h zgłoszenie naruszenia RODO) i zwiększasz ryzyko rozpowszechnienia danych. Spróbuj wybrać inne działanie.',
        },
        {
          id: 'a1-delete',
          text: 'Usuwam maila z „Wysłanych”, żeby nie było po nim śladu.',
          isCorrect: false,
          feedback:
            'Błędna decyzja — usunięcie wysłanej wiadomości zaciera dowody zdarzenia i utrudnia IOD ocenę ryzyka, a plik i tak trafił już do odbiorcy. Wybierz bezpieczniejsze działanie.',
        },
      ],
      nextStep: 'act-2',
      nextLabel: 'Dalej (14:48)',
    },

    'act-2': {
      id: 'act-2',
      num: 2,
      time: '14:48',
      label: 'Akt 2 · 14:48',
      title: 'Chwila później na pulpicie',
      narration:
        'Piątek, 14:48. W skrzynce czeka jeszcze jedno pilne potwierdzenie dostawy. Otwierasz załącznik, żeby mieć to z głowy. Po kilku sekundach ikony na pulpicie zaczynają zmieniać nazwy na .locked i wyskakuje okno notatnika z dziwnym komunikatem.',
      options: [
        {
          id: 'a2-restart',
          text: 'Restartuję komputer i uruchamiam skanowanie antywirusowe.',
          isCorrect: false,
          feedback:
            'Błędna decyzja — restart natychmiast kasuje ślady z pamięci RAM potrzebne Zespołowi bezpieczeństwa do analizy ataku, a skanowanie nie powstrzyma szyfrowania udziałów sieciowych. Wybierz inne działanie.',
        },
        {
          id: 'a2-delete',
          text: 'Usuwam podejrzane pliki z pulpitu i wracam do pracy.',
          isCorrect: false,
          feedback:
            'Błędna decyzja — ręczne usuwanie plików z pulpitu nie zatrzymuje procesu szyfrowania w tle ani jego rozprzestrzeniania się po sieci firmowej. Wybierz właściwą reakcję.',
        },
        {
          id: 'a2-disconnect',
          text: 'Odłączam komputer od sieci (nie wyłączając go) i niezwłocznie dzwonię do Działu IT.',
          isCorrect: true,
          feedback:
            'Świetna reakcja. Komputer jest odizolowany od reszty sieci, a Zespół bezpieczeństwa zabezpieczy ślady w pamięci RAM...',
        },
      ],
      nextStep: 'act-3',
      nextLabel: 'Dalej (14:55)',
    },

    'act-3': {
      id: 'act-3',
      num: 3,
      time: '14:55',
      label: 'Akt 3 · 14:55',
      title: 'Zgłoszenie i domknięcie sprawy',
      narration:
        'Piątek, 14:55. Rozmawiasz z Działem IT. Zastanawiasz się, kiedy dokładnie należy formalnie odnotować całe zdarzenie w systemie zgłoszeń — zwłaszcza że zaraz kończysz zmianę, a nie masz jeszcze 100% pewności, co dokładnie się stało.',
      options: [
        {
          id: 'a3-monday',
          text: 'Zgłaszam dopiero w poniedziałek, jak wszystko się wyjaśni.',
          isCorrect: false,
          feedback:
            'Błędna decyzja — odłożenie formalnego zgłoszenia do poniedziałku opóźnia reakcję zespołu i może złamać ustawowe terminy (24h NIS2 / 72h RODO). Wybierz poprawną odpowiedź.',
        },
        {
          id: 'a3-now',
          text: 'Zgłaszam od razu po zauważeniu — bez ukrywania błędu, nawet jeśli nie mam jeszcze pełnego obrazu sytuacji.',
          isCorrect: true,
          feedback:
            'Prawidłowo. Zgłoszenie trafiło od razu do rejestru incydentów — Dział IT i IOD mają pełny czas na działania ochronne i analizę.',
        },
        {
          id: 'a3-only-main',
          text: 'Zgłaszam tylko wtedy, gdy przestanie działać główny system w firmie.',
          isCorrect: false,
          feedback:
            'Błędna decyzja — incydentem bezpieczeństwa jest również zagrożenie na pojedynczym stanowisku lub pomyłkowa wysyłka pliku z danymi. Wybierz właściwe postępowanie.',
        },
      ],
      nextStep: 'finale',
      nextLabel: 'Zakończ historię (15:00)',
    },
  };

  const TIMELINE_STEPS = [
    { id: 'act-1', time: '14:40', short: 'Wysłane' },
    { id: 'act-2', time: '14:48', short: 'Pulpit .locked' },
    { id: 'act-3', time: '14:55', short: 'Zgłoszenie' },
    { id: 'finale', time: '15:00', short: 'Opanowany' },
  ];

  const GOLDEN_RULES = [
    {
      title: 'Zgłaszaj niezwłocznie — nawet bez 100% pewności',
      detail:
        'Każdą podejrzaną sytuację lub pomyłkę zgłoś od razu do Działu IT, Zespołu bezpieczeństwa lub IOD. Pamiętaj o kluczowych terminach ustawowych: 24h na wczesne ostrzeżenie NIS2 oraz 72h na zgłoszenie naruszenia RODO.',
    },
    {
      title: 'Chroń dowody i nie wyłączaj sprzętu',
      detail:
        'Przy podejrzeniu szyfrowania odłącz komputer od sieci (kabel / Wi-Fi), ale nie restartuj go, aby nie skasować śladów w pamięci RAM. Nie usuwaj błędnie wysłanych wiadomości z folderu „Wysłane”.',
    },
    {
      title: 'Nie ukrywaj pomyłek',
      detail:
        'Szybkie przyznanie się do błędu pozwala organizacji ograniczyć szkody do minimum. W dojrzałym SZBI natychmiastowe zgłoszenie pomyłki jest oczekiwaną postawą, a nie powodem do kary.',
    },
  ];

  function createDefaultState() {
    return {
      step: 'act-1', // 'act-1' | 'act-2' | 'act-3' | 'finale'
      finalized: false,
      acts: {
        'act-1': { selectedId: null, solved: false, hadMistake: false },
        'act-2': { selectedId: null, solved: false, hadMistake: false },
        'act-3': { selectedId: null, solved: false, hadMistake: false },
      },
    };
  }

  function computeScore(incState) {
    const acts = incState?.acts || {};
    const keys = ['act-1', 'act-2', 'act-3'];
    const solvedCount = keys.filter((k) => acts[k]?.solved).length;
    const cleanCount = keys.filter((k) => acts[k]?.solved && !acts[k]?.hadMistake).length;
    return { solvedCount, cleanCount, score: solvedCount, total: 3 };
  }

  function renderMonitorScreen(stepId, solved, escapeHtml) {
    if (stepId === 'act-1') {
      return `
        <div class="mon-app mon-mail">
          <div class="mon-app__bar">
            <span class="mon-app__title">Poczta służbowa · Firma przykładowa</span>
            <span class="mon-app__meta tabular">Folder: Wysłane</span>
          </div>
          <div class="mon-mail__body">
            <div class="mon-mail__sidebar">
              <div class="mon-mail__folder">Odebrane (4)</div>
              <div class="mon-mail__folder is-active">Wysłane (1)</div>
              <div class="mon-mail__folder">Robocze</div>
              <div class="mon-mail__folder">Kosz</div>
            </div>
            <div class="mon-mail__pane">
              <div class="mon-mail__notice">Wiadomość została wysłana przed chwilą (14:40)</div>
              <div class="mon-mail__hdr">
                <div><span>Od:</span> pracownik@firma-przykladowa.example</div>
                <div class="mon-mail__hdr--warn">
                  <span>Do:</span> <strong>jan.kowalski@zewnetrzny-kontakt.example</strong>
                  <em>(adres zewnętrzny)</em>
                </div>
                <div><span>Temat:</span> Zestawienie kadrowe — aktualizacja miesięczna</div>
              </div>
              <div class="mon-mail__text">
                Dzień dobry, przesyłam w załączniku zaktualizowaną listę pracowników do rozliczenia. Pozdrawiam.
              </div>
              <div class="mon-mail__att">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
                </svg>
                <span class="tabular">Lista_pracownikow_PESEL.xlsx</span>
                <span class="mon-mail__att-size tabular">184 KB · dane osobowe</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (stepId === 'act-2') {
      const files = [
        'Raport_roczny.xlsx.locked',
        'Umowa_Kontrahent_A.pdf.locked',
        'Notatki_zespol.docx.locked',
        'Harmonogram.pdf.locked',
      ];
      return `
        <div class="mon-desktop">
          <div class="mon-desktop__icons">
            ${files
              .map(
                (f) => `
              <div class="mon-file">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>
                </svg>
                <span class="tabular">${escapeHtml(f)}</span>
              </div>
            `
              )
              .join('')}
          </div>

          <div class="mon-notepad">
            <div class="mon-notepad__bar">
              <span class="tabular">README_DOSTEP.txt — Notatnik</span>
              <span class="mon-notepad__dots">–  □  ×</span>
            </div>
            <div class="mon-notepad__content tabular">
              <div>UWAGA: PLIKI NA TYM STANOWISKU ZOSTAŁY ZASZYFROWANE (.locked)</div>
              <div style="margin-top:8px;">
                Dostęp do dokumentów w katalogach lokalnych i sieciowych został zablokowany.
              </div>
              <div style="margin-top:6px;">
                Aby odzyskać dostęp, postępuj zgodnie z instrukcją w pliku...
              </div>
              ${
                solved
                  ? `<div class="mon-notepad__isolated">✓ Stanowisko odłączone od sieci (Wi-Fi / LAN) · Pamięć RAM zachowana</div>`
                  : ''
              }
            </div>
          </div>
        </div>
      `;
    }

    if (stepId === 'act-3') {
      return `
        <div class="mon-app mon-ticket">
          <div class="mon-app__bar">
            <span class="mon-app__title">System wewnętrzny · Rejestr incydentów (Firma przykładowa)</span>
            <span class="mon-app__meta tabular">${solved ? 'Status: Zarejestrowano' : 'Nowe zgłoszenie'}</span>
          </div>
          <div class="mon-ticket__body">
            <div class="mon-ticket__row">
              <span>Zgłaszający:</span>
              <strong>Stanowisko biurowe · Dział operacyjny</strong>
            </div>
            <div class="mon-ticket__row">
              <span>Zdarzenia:</span>
              <strong>1) Błędna wysyłka pliku PESEL (14:40) · 2) Podejrzenie szyfrowania .locked (14:48)</strong>
            </div>
            <div class="mon-ticket__row">
              <span>Podjęte kroki:</span>
              <strong>Powiadomiono IOD i Dział IT · Stanowisko odizolowane od sieci (bez restartu)</strong>
            </div>
            <div class="mon-ticket__row">
              <span>Odbiorcy alertu:</span>
              <strong>Dział IT · Zespół bezpieczeństwa · IOD</strong>
            </div>
            <div class="mon-ticket__status ${solved ? 'is-ok' : ''}">
              ${
                solved
                  ? '✓ Zgłoszenie nr INC-2026-0148 zapisane o 14:55 — Zespół bezpieczeństwa i IOD przejęli obsługę.'
                  : 'Oczekiwanie na decyzję: kiedy formalnie zapisać zgłoszenie w rejestrze?'
              }
            </div>
          </div>
        </div>
      `;
    }

    // Finale 15:00 screen
    return `
      <div class="mon-finale">
        <div class="mon-finale__clock tabular">15:00</div>
        <div class="mon-finale__title">Incydent opanowany.</div>
        <p class="mon-finale__desc">
          Dzięki szybkiej reakcji szkody zostały ograniczone do minimum.
        </p>
        <div class="mon-finale__checks tabular">
          <span>✓ Sieć firmy przykładowej bezpieczna</span>
          <span>✓ Ślady w pamięci RAM zabezpieczone</span>
          <span>✓ Terminy 24h NIS2 / 72h RODO zachowane</span>
        </div>
      </div>
    `;
  }

  function renderMonitorFrame({ stepId, time, solved, escapeHtml }) {
    const netOffline = (stepId === 'act-2' && solved) || stepId === 'act-3' || stepId === 'finale';
    return `
      <div class="inc-monitor" aria-label="Symulowany monitor stanowiska pracy — godzina ${escapeHtml(time)}">
        <div class="inc-monitor__bezel">
          <div class="inc-monitor__screen">
            <div class="inc-monitor__viewport">
              ${renderMonitorScreen(stepId, solved, escapeHtml)}
            </div>
            <div class="inc-monitor__taskbar tabular">
              <span class="inc-monitor__os">System wewnętrzny · Stanowisko robocze</span>
              <span class="inc-monitor__tray">
                <span class="inc-monitor__net ${netOffline ? 'is-offline' : ''}">
                  ${netOffline ? 'Sieć: odłączona' : 'Sieć: połączona'}
                </span>
                <span class="inc-monitor__clock">Piątek · ${escapeHtml(time)}</span>
              </span>
            </div>
          </div>
        </div>
        <div class="inc-monitor__stand" aria-hidden="true">
          <div class="inc-monitor__neck"></div>
          <div class="inc-monitor__base"></div>
        </div>
      </div>
    `;
  }

  function renderTimeline(currentStep, incState, escapeHtml) {
    return `
      <div class="inc-timeline tabular" aria-label="Oś czasu historii Piątek 14:40">
        ${TIMELINE_STEPS.map((st, idx) => {
          const isCurrent = currentStep === st.id;
          const isDone =
            st.id !== 'finale'
              ? Boolean(incState.acts?.[st.id]?.solved)
              : Boolean(incState.finalized);
          return `
            <div class="inc-timeline__step ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}">
              <span class="inc-timeline__time">${escapeHtml(st.time)}</span>
              <span class="inc-timeline__lbl">${escapeHtml(st.short)}</span>
            </div>
            ${idx < TIMELINE_STEPS.length - 1 ? '<span class="inc-timeline__sep" aria-hidden="true">→</span>' : ''}
          `;
        }).join('')}
      </div>
    `;
  }

  function renderAct(actId, { escapeHtml, Icons, course, incState }) {
    const act = ACTS[actId];
    const actState = incState.acts?.[actId] || { selectedId: null, solved: false, hadMistake: false };
    const selectedOpt = act.options.find((o) => o.id === actState.selectedId) || null;
    const isSolved = Boolean(actState.solved);

    const prevAttr =
      actId === 'act-1'
        ? `data-open-classification="${escapeHtml(course.id)}"`
        : actId === 'act-2'
          ? 'data-inc-step="act-1"'
          : 'data-inc-step="act-2"';
    const prevText =
      actId === 'act-1'
        ? 'Wróć do Modułu 3'
        : actId === 'act-2'
          ? 'Wróć (14:40)'
          : 'Wróć (14:48)';

    return `
      <article class="phishing-wide" style="max-width:860px;">
        <div class="lesson-meta tabular">
          Moduł 4 z 5 · ISO/IEC 27001 · A.6.8 · Piątek, ${escapeHtml(act.time)} · ${escapeHtml(act.title)}
        </div>

        ${renderTimeline(actId, incState, escapeHtml)}

        <div class="inc-narration" role="region" aria-label="Narracja sceny">
          <span class="inc-narration__time tabular">Piątek, ${escapeHtml(act.time)}</span>
          <p class="inc-narration__text">${escapeHtml(act.narration)}</p>
        </div>

        ${renderMonitorFrame({ stepId: actId, time: act.time, solved: isSolved, escapeHtml })}

        <section class="inc-decision" aria-label="Co robisz?">
          <div class="inc-decision__head">
            <h2 class="inc-decision__title">Co robisz?</h2>
            <span class="inc-decision__hint">Kliknij wybraną odpowiedź poniżej</span>
          </div>
          <div class="inc-choices" role="radiogroup" aria-label="Wybierz działanie dla godziny ${escapeHtml(act.time)}">
            ${act.options
              .map((opt, idx) => {
                const isSelected = actState.selectedId === opt.id;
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
                    data-inc-answer="${escapeHtml(actId)}::${escapeHtml(opt.id)}"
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
              <div class="inline-alert ${selectedOpt.isCorrect ? 'inline-alert--ok' : 'inline-alert--err'} desk-feedback-enter" role="status" style="margin-top:14px;margin-bottom:0;">
                ${escapeHtml(selectedOpt.feedback)}
              </div>
            `
              : ''
          }
        </section>

        <div class="lesson-nav" style="margin-top:24px;">
          <button type="button" class="eg-btn eg-btn-light-s" ${prevAttr}>
            ${Icons.arrowLeft(15)}
            <span>${prevText}</span>
          </button>

          <button
            type="button"
            class="eg-btn eg-btn-light-p"
            data-inc-step="${escapeHtml(act.nextStep)}"
            ${isSolved ? '' : 'disabled'}
          >
            <span>${isSolved ? escapeHtml(act.nextLabel) : 'Wybierz poprawną reakcję, aby przejść dalej'}</span>
            ${Icons.arrowRight(15)}
          </button>
        </div>
      </article>
    `;
  }

  function renderFinale({
    escapeHtml,
    routeHref,
    Icons,
    course,
    incState,
    savedProgress,
    phishingDone,
    deskDone,
    classDone,
    pwdDone,
  }) {
    const incDone = Boolean(savedProgress && savedProgress.completed) || Boolean(incState.finalized);
    const modulesStatus = [
      {
        num: '01',
        title: 'Symulator phishingu (klient pocztowy)',
        done: phishingDone,
        attr: `data-open-phishing="${escapeHtml(course.id)}"`,
      },
      {
        num: '02',
        title: 'Znajdź błędy na biurku 3D (A.7.7)',
        done: deskDone,
        attr: `data-open-desk="${escapeHtml(course.id)}"`,
      },
      {
        num: '03',
        title: 'Klasyfikacja informacji (A.5.12)',
        done: classDone,
        attr: `data-open-classification="${escapeHtml(course.id)}"`,
      },
      {
        num: '04',
        title: 'Symulator zgłaszania incydentu — Piątek, 14:40 (A.6.8)',
        done: incDone,
        attr: 'data-inc-step="act-1"',
      },
      {
        num: '05',
        title: 'Laboratorium haseł i MFA (A.5.17)',
        done: pwdDone,
        attr: `data-open-passwords="${escapeHtml(course.id)}"`,
      },
    ];
    const doneCount = modulesStatus.filter((m) => m.done).length;

    return `
      <article class="phishing-wide desk-feedback-enter" style="max-width:860px;">
        <div class="lesson-meta tabular">
          Moduł 4 z 5 · ISO/IEC 27001 · A.6.8 · Piątek, 15:00 · Zakończenie historii
        </div>

        ${renderTimeline('finale', incState, escapeHtml)}

        ${renderMonitorFrame({ stepId: 'finale', time: '15:00', solved: true, escapeHtml })}

        ${
          incDone
            ? `
            <div class="desk-success-card" role="status" style="margin-top:24px;">
              <div class="desk-success-card__head">
                <span class="desk-success-card__icon" aria-hidden="true">${Icons.check(18)}</span>
                <div>
                  <h1 class="desk-success-card__title">
                    ${doneCount === 5 ? 'Wszystkie 5 modułów warsztatów ukończone (5/5)' : 'Moduł 4 (Zgłaszanie incydentów) zaliczony'}
                  </h1>
                  <p class="desk-success-card__sub tabular">
                    Historia „Piątek, 14:40” ukończona · Postęp zapisany w kursie warsztaty-security-awareness
                  </p>
                </div>
              </div>
              <p class="desk-success-card__note">
                ${
                  doneCount === 5
                    ? 'Ukończyłeś całą ścieżkę: Phishing, Biurko 3D, Klasyfikację informacji, Zgłaszanie incydentów oraz Laboratorium haseł i MFA — kurs ma status Zaliczono w Twoim panelu.'
                    : 'Moduł 4 został zapisany jako ukończony. Przejdź do ostatniego modułu: Laboratorium haseł i MFA (A.5.17).'
                }
              </p>
            </div>
          `
            : ''
        }

        <section class="desk-summary-sec">
          <h2 class="portal-h2">3 złote zasady zgłaszania incydentu</h2>
          <p class="portal-sub tabular">
            Kluczowe progi czasowe: natychmiast wewnętrznie · 24h wczesne ostrzeżenie NIS2 · 72h zgłoszenie naruszenia RODO
          </p>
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

        <section class="desk-summary-sec">
          <h2 class="portal-h2">Status modułów warsztatowych (${doneCount}/5)</h2>
          <div class="clean-list" style="margin-top:12px;">
            ${modulesStatus
              .map(
                (m) => `
              <div class="inc-mod-row">
                <div class="inc-mod-row__left">
                  <span class="lesson-rule__num tabular">${m.num}</span>
                  <span class="inc-mod-row__title">${escapeHtml(m.title)}</span>
                </div>
                <div class="inc-mod-row__right">
                  <span class="status-text ${m.done ? 'status-text--ok' : 'status-text--idle'} tabular">
                    ${m.done ? '✓ Zaliczono' : 'Do wykonania'}
                  </span>
                  ${
                    !m.done
                      ? `<button type="button" class="eg-det" ${m.attr}><span>Otwórz</span>${Icons.arrowRight(13)}</button>`
                      : ''
                  }
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </section>

        <div class="lesson-nav" style="margin-top:28px;">
          <button type="button" class="eg-btn eg-btn-light-s" data-inc-reset>
            ${Icons.refresh(15)}
            <span>Przejdź historię od nowa</span>
          </button>

          <div class="lesson-nav__right">
            ${
              incDone
                ? pwdDone
                  ? `<a href="${routeHref('/panel')}" class="eg-btn eg-btn-light-p" data-nav="/panel">
                      <span>Wróć do panelu uczestnika</span>
                      ${Icons.arrowRight(15)}
                    </a>`
                  : `<button type="button" class="eg-btn eg-btn-light-p" data-open-passwords="${escapeHtml(course.id)}">
                      <span>Przejdź do Modułu 5 (Hasła i MFA)</span>
                      ${Icons.arrowRight(15)}
                    </button>`
                : `<button type="button" class="eg-btn eg-btn-light-p" data-inc-complete="${escapeHtml(course.id)}">
                    <span>Zakończ moduł</span>
                    ${Icons.arrowRight(15)}
                  </button>`
            }
          </div>
        </div>
      </article>
    `;
  }

  function render(ctx) {
    const step = ctx.incState.step || 'act-1';
    if (step === 'act-2') return renderAct('act-2', ctx);
    if (step === 'act-3') return renderAct('act-3', ctx);
    if (step === 'finale') return renderFinale(ctx);
    return renderAct('act-1', ctx);
  }

  window.EuronetApp.Views.incident = {
    ACTS,
    GOLDEN_RULES,
    createDefaultState,
    computeScore,
    render,
  };
})();
