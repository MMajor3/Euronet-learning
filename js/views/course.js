/* ==========================================================================
   View: /kurs/[slug] — Part 1: Reading Material ("Czytanka") + Part 2: Pool Exam
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};
  window.EuronetApp.Views = window.EuronetApp.Views || {};

  const OPTION_LETTERS = ['A.', 'B.', 'C.', 'D.'];

  function renderCourseMediaBlock(course, escapeHtml) {
    const { Media } = window.EuronetApp;
    const type = course.media_type || 'NONE';
    if (type === 'NONE') return '';

    const posterAttr = course.media_poster_url
      ? `poster="${escapeHtml(course.media_poster_url)}"`
      : '';
    const title =
      course.media_title ||
      (type === 'LIVE' ? 'Transmisja na żywo z prowadzącym' : 'Wprowadzenie — nagranie ze szkolenia');

    if (type === 'VIDEO') {
      return `
        <section id="course-media" class="course-media" aria-label="Nagranie wideo szkolenia">
          <div class="course-media__head">
            <h2 class="course-media__title">${escapeHtml(title)}</h2>
            <p class="course-media__sub">Obejrzyj nagranie, a następnie przejdź do materiału poniżej.</p>
          </div>
          <div class="course-media__frame">
            <video
              id="course-media-player"
              class="course-media__video"
              controls
              preload="metadata"
              playsinline
              data-media-src="${escapeHtml(course.media_url || '')}"
              data-is-live="0"
              ${posterAttr}
            ></video>
          </div>
          <div id="course-media-error" class="inline-alert inline-alert--err" role="alert" style="display:none;margin-top:12px;margin-bottom:0;"></div>
        </section>
      `;
    }

    // type === 'LIVE'
    const status = course.live_status || 'SCHEDULED';

    if (status === 'SCHEDULED') {
      const startLabel = Media ? Media.formatLiveDatePl(course.live_starts_at) : (course.live_starts_at || '—');
      return `
        <section id="course-media" class="course-media" aria-label="Zaplanowana transmisja na żywo">
          <div class="course-media__placeholder">
            <div class="course-media__kicker tabular">Transmisja na żywo · Zaplanowana · ${escapeHtml(startLabel)}</div>
            <h2 class="course-media__title">${escapeHtml(title)}</h2>
            <p class="course-media__sub">
              Transmisja uruchomi się w tym miejscu o zaplanowanej godzinie. Do czasu startu możesz zapoznać się z materiałem poniżej.
            </p>
          </div>
        </section>
      `;
    }

    if (status === 'LIVE') {
      return `
        <section id="course-media" class="course-media" aria-label="Aktywna transmisja na żywo">
          <div class="course-media__head">
            <div class="course-media__live-line">
              <span class="live-indicator"><span class="live-indicator__dot" aria-hidden="true"></span>Na żywo</span>
              <span class="course-media__meta-sep" aria-hidden="true">·</span>
              <span>Transmisja z serwera Euronet</span>
            </div>
            <h2 class="course-media__title">${escapeHtml(title)}</h2>
          </div>
          <div class="course-media__frame">
            <video
              id="course-media-player"
              class="course-media__video"
              controls
              preload="metadata"
              playsinline
              data-media-src="${escapeHtml(course.media_url || '')}"
              data-is-live="1"
              ${posterAttr}
            ></video>
          </div>
          <div id="course-media-error" class="inline-alert inline-alert--err" role="alert" style="display:none;margin-top:12px;margin-bottom:0;"></div>
        </section>
      `;
    }

    // status === 'ENDED'
    const hasReplay = Boolean(course.media_url);
    return `
      <section id="course-media" class="course-media" aria-label="Zakończona transmisja na żywo">
        <div class="course-media__head">
          <div class="course-media__kicker">
            Transmisja zakończona${hasReplay ? ' · Dostępne nagranie powtórkowe' : ''}
          </div>
          <h2 class="course-media__title">${escapeHtml(title)}</h2>
          <p class="course-media__sub">
            ${
              hasReplay
                ? 'Transmisja na żywo została zakończona. Poniżej możesz odtworzyć powtórkę nagrania, a następnie przejść do materiału i egzaminu.'
                : 'Transmisja na żywo została zakończona. Zapoznaj się z materiałem pisemnym poniżej i przystąp do egzaminu.'
            }
          </p>
        </div>
        ${
          hasReplay
            ? `
            <div class="course-media__frame">
              <video
                id="course-media-player"
                class="course-media__video"
                controls
                preload="metadata"
                playsinline
                data-media-src="${escapeHtml(course.media_url)}"
                data-is-live="0"
                ${posterAttr}
              ></video>
            </div>
            <div id="course-media-error" class="inline-alert inline-alert--err" role="alert" style="display:none;margin-top:12px;margin-bottom:0;"></div>
          `
            : ''
        }
      </section>
    `;
  }

  function render({ escapeHtml, routeHref, currentUser, courseSlug, courseState }) {
    const { DB, Icons, PDF, Views } = window.EuronetApp;
    const course = DB.getCourseBySlug(courseSlug);

    if (!course) {
      return `
        <main id="main-content" class="nav-offset">
          <section class="page-head">
            <div class="eg-wrap">
              <h1 class="page-head__title">Nie znaleziono wskazanego szkolenia</h1>
              <p class="page-head__lead">Sprawdź adres lub wróć do swojego panelu uczestnika.</p>
            </div>
          </section>
          <section class="portal-body">
            <div class="eg-wrap">
              <a href="${routeHref('/panel')}" class="eg-btn eg-btn-light-p" data-nav="/panel">Wróć do panelu</a>
            </div>
          </section>
        </main>
      `;
    }

    const isWorkshop = course.course_format === 'WORKSHOP';
    const poolCount = DB.getCourseQuestions(course.id).length;
    const mode = courseState.mode || (isWorkshop ? 'phishing' : 'read'); // 'read' | 'phishing' | 'desk' | 'exam' | 'result'
    const activeSectionId = courseState.activeSectionId || course.content_json[0]?.id;
    const savedPhishing = DB.getPhishingProgress(currentUser?.id, course.id);
    const phishingDone = Boolean(savedPhishing && savedPhishing.completed);
    const savedDesk = DB.getDeskProgress(currentUser?.id, course.id);
    const deskDone = Boolean(savedDesk && savedDesk.completed);
    const savedClass = DB.getClassificationProgress(currentUser?.id, course.id);
    const classDone = Boolean(savedClass && savedClass.completed);
    const savedInc = DB.getIncidentProgress(currentUser?.id, course.id);
    const incDone = Boolean(savedInc && savedInc.completed);
    const savedPwd = DB.getPasswordsProgress(currentUser?.id, course.id);
    const pwdDone = Boolean(savedPwd && savedPwd.completed);
    const workshopDoneCount =
      (phishingDone ? 1 : 0) +
      (deskDone ? 1 : 0) +
      (classDone ? 1 : 0) +
      (incDone ? 1 : 0) +
      (pwdDone ? 1 : 0);
    const workshopPct = Math.round((workshopDoneCount / 5) * 100);

    // Sidebar (Workshop 5-module path OR Standard Reading + Exam)
    const sidebarModulesHtml = isWorkshop
      ? `
        <div class="sidebar-progress-box">
          <div class="sidebar-progress-box__label tabular">
            <span>Postęp warsztatów</span>
            <span>${workshopDoneCount}/5 (${workshopPct}%)</span>
          </div>
          <div class="progress-bar" role="progressbar" aria-valuenow="${workshopPct}" aria-valuemin="0" aria-valuemax="100" aria-label="Postęp ukończenia warsztatów">
            <div class="progress-bar__fill" style="width:${workshopPct}%;"></div>
          </div>
        </div>

        <div class="module-block">
          <div class="module-block__title">Ścieżka warsztatowa · 5 modułów</div>
          <div class="module-lessons">
            <button
              type="button"
              class="sidebar-lesson-btn ${mode === 'phishing' ? 'is-current' : ''} ${phishingDone ? 'is-done' : ''}"
              data-open-phishing="${escapeHtml(course.id)}"
            >
              <span class="sidebar-sec-num tabular">${phishingDone ? Icons.check(13) : '01'}</span>
              <span>
                Symulator phishingu (klient pocztowy)
                ${phishingDone ? `<span class="sidebar-sub-status tabular">Zaliczono · ${savedPhishing.score}/${savedPhishing.total}</span>` : ''}
              </span>
            </button>

            <button
              type="button"
              class="sidebar-lesson-btn ${mode === 'desk' ? 'is-current' : ''} ${deskDone ? 'is-done' : ''}"
              data-open-desk="${escapeHtml(course.id)}"
            >
              <span class="sidebar-sec-num tabular">${deskDone ? Icons.check(13) : '02'}</span>
              <span>
                Znajdź błędy na biurku 3D (A.7.7)
                ${deskDone ? `<span class="sidebar-sub-status tabular">Zaliczono · ${savedDesk.foundMistakes}/${savedDesk.totalMistakes}</span>` : ''}
              </span>
            </button>

            <button
              type="button"
              class="sidebar-lesson-btn ${mode === 'classification' ? 'is-current' : ''} ${classDone ? 'is-done' : ''}"
              data-open-classification="${escapeHtml(course.id)}"
            >
              <span class="sidebar-sec-num tabular">${classDone ? Icons.check(13) : '03'}</span>
              <span>
                Klasyfikacja informacji (A.5.12)
                ${classDone ? `<span class="sidebar-sub-status tabular">Zaliczono · ${savedClass.score}/${savedClass.total}</span>` : ''}
              </span>
            </button>

            <button
              type="button"
              class="sidebar-lesson-btn ${mode === 'incident' ? 'is-current' : ''} ${incDone ? 'is-done' : ''}"
              data-open-incident="${escapeHtml(course.id)}"
            >
              <span class="sidebar-sec-num tabular">${incDone ? Icons.check(13) : '04'}</span>
              <span>
                Zgłaszanie incydentu (A.6.8)
                ${incDone ? `<span class="sidebar-sub-status tabular">Zaliczono · ${savedInc.score}/${savedInc.total}</span>` : ''}
              </span>
            </button>

            <button
              type="button"
              class="sidebar-lesson-btn ${mode === 'passwords' ? 'is-current' : ''} ${pwdDone ? 'is-done' : ''}"
              data-open-passwords="${escapeHtml(course.id)}"
            >
              <span class="sidebar-sec-num tabular">${pwdDone ? Icons.check(13) : '05'}</span>
              <span>
                Laboratorium haseł i MFA (A.5.17)
                ${pwdDone ? `<span class="sidebar-sub-status tabular">Zaliczono · ${savedPwd.score}/${savedPwd.total}</span>` : ''}
              </span>
            </button>
          </div>
        </div>

        <div class="sidebar-reset-wrap">
          <button type="button" class="sidebar-reset-btn" data-workshop-reset="${escapeHtml(course.id)}">
            ${Icons.refresh(13)}
            <span>Resetuj postęp warsztatów</span>
          </button>
        </div>
      `
      : `
        <div class="module-block">
          <div class="module-block__title">Część 1 · Materiał (czytanka)</div>
          <div class="module-lessons">
            ${
              course.media_type && course.media_type !== 'NONE'
                ? `
                <button
                  type="button"
                  class="sidebar-lesson-btn ${mode === 'read' && activeSectionId === 'course-media' ? 'is-current' : ''}"
                  data-course-section="course-media"
                >
                  <span class="sidebar-sec-num tabular">${course.media_type === 'LIVE' ? 'LIVE' : 'VID'}</span>
                  <span>${course.media_type === 'LIVE' ? 'Transmisja na żywo' : 'Nagranie wideo'}</span>
                </button>
              `
                : ''
            }
            ${course.content_json
              .map(
                (sec, idx) => `
              <button
                type="button"
                class="sidebar-lesson-btn ${mode === 'read' && activeSectionId === sec.id ? 'is-current' : ''}"
                data-course-section="${escapeHtml(sec.id)}"
              >
                <span class="sidebar-sec-num tabular">0${idx + 1}</span>
                <span>${escapeHtml(sec.title)}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="module-block">
          <div class="module-block__title">Część 2 · Egzamin końcowy</div>
          <div class="module-lessons">
            <button
              type="button"
              class="sidebar-lesson-btn ${mode === 'exam' || mode === 'result' ? 'is-current' : ''}"
              data-start-exam="${escapeHtml(course.id)}"
            >
              <span class="sidebar-sec-num tabular">EGZ</span>
              <span>Egzamin (${Math.min(course.questions_to_draw, poolCount)} pytań · próg ${course.pass_threshold}%)</span>
            </button>
          </div>
        </div>
      `;

    const sidebarHtml = `
      <aside id="lesson-sidebar" class="lesson-sidebar ${courseState.sidebarOpen ? 'is-open' : ''}" aria-label="Spis modułów kursu">
        <button type="button" class="sidebar-mobile-close" data-close-sidebar>
          <span>Spis treści</span>
          ${Icons.x(17)}
        </button>

        <a href="${routeHref(currentUser ? '/panel' : '/')}" class="sidebar-back" data-nav="${currentUser ? '/panel' : '/'}">
          ${Icons.arrowLeft(14)}
          <span>${currentUser ? 'Wróć do panelu' : 'Strona główna'}</span>
        </a>

        <div class="sidebar-course-title">${escapeHtml(course.title)}</div>
        <div class="sidebar-course-meta tabular">
          ${escapeHtml(course.level)} · ${course.duration_minutes} min · ${escapeHtml(course.version)}
        </div>

        ${sidebarModulesHtml}
      </aside>
    `;

    // Main content body based on mode
    let mainBodyHtml = '';

    if (mode === 'read') {
      const sectionsHtml = course.content_json
        .map(
          (sec) => `
        <section id="${escapeHtml(sec.id)}" class="reading-section">
          <div class="lesson-meta tabular">${escapeHtml(sec.code)}</div>
          <h2 class="reading-section__title">${escapeHtml(sec.title)}</h2>
          ${sec.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}

          ${
            sec.points && sec.points.length
              ? `
              <ol class="lesson-rules">
                ${sec.points
                  .map(
                    (pt, idx) => `
                  <li class="lesson-rule">
                    <span class="lesson-rule__num tabular">0${idx + 1}</span>
                    <div>
                      <div class="lesson-rule__title">${escapeHtml(pt.label)}</div>
                      <p class="lesson-rule__text">${escapeHtml(pt.detail)}</p>
                    </div>
                  </li>
                `
                  )
                  .join('')}
              </ol>
            `
              : ''
          }

          ${
            sec.scenario
              ? `
              <div class="scenario-callout">
                <div class="scenario-callout__label">${escapeHtml(sec.scenario.title)}</div>
                <p class="scenario-callout__text">${escapeHtml(sec.scenario.text)}</p>
                <div class="scenario-callout__answer">
                  <strong>Zalecane postępowanie:</strong> ${escapeHtml(sec.scenario.action)}
                </div>
              </div>
            `
              : ''
          }
        </section>
      `
        )
        .join('');

      mainBodyHtml = `
        <article class="lesson-article">
          <div class="lesson-meta tabular">
            ${escapeHtml(course.level)} · ${course.duration_minutes} min · ${Math.min(course.questions_to_draw, poolCount)} pytań egzaminacyjnych (losowane z puli ${poolCount}) · Próg ${course.pass_threshold}% · ${escapeHtml(course.version)}
          </div>
          <h1 class="lesson-title">${escapeHtml(course.title)}</h1>
          <p class="lesson-lead">${escapeHtml(course.description)}</p>

          ${
            !currentUser
              ? `
              <div class="inline-alert inline-alert--info">
                Przeglądasz materiał jako gość. Aby zapisać wynik egzaminu i wygenerować imienny certyfikat PDF,
                <a href="${routeHref('/login')}" data-nav="/login" style="text-decoration:underline;font-weight:500;">zaloguj się</a>
                lub <a href="${routeHref('/dolacz')}" data-nav="/dolacz" style="text-decoration:underline;font-weight:500;">dołącz kodem grupy</a>.
              </div>
            `
              : ''
          }

          ${renderCourseMediaBlock(course, escapeHtml)}

          ${sectionsHtml}

          <div class="exam-cta-bar">
            <div>
              <div class="exam-cta-bar__title">Gotowy do weryfikacji wiedzy?</div>
              <p class="exam-cta-bar__sub tabular">
                System wylosuje ${Math.min(course.questions_to_draw, poolCount)} pytań z puli ${poolCount} i wymiesza kolejność odpowiedzi. Próg zaliczenia: ${course.pass_threshold}%.
              </p>
            </div>
            <button type="button" class="eg-btn eg-btn-light-p" data-start-exam="${escapeHtml(course.id)}">
              <span>Przejdź do egzaminu</span>
              ${Icons.arrowRight(15)}
            </button>
          </div>
        </article>
      `;
    } else if (mode === 'phishing' && Views.phishing) {
      mainBodyHtml = Views.phishing.render({
        escapeHtml,
        routeHref,
        Icons,
        currentUser,
        course,
        savedProgress: savedPhishing,
        phishingState: courseState.phishing,
      });
    } else if (mode === 'desk' && Views.desk) {
      mainBodyHtml = Views.desk.render({
        escapeHtml,
        routeHref,
        Icons,
        currentUser,
        course,
        savedProgress: savedDesk,
        deskState: courseState.desk,
        phishingDone,
        classDone,
      });
    } else if (mode === 'classification' && Views.classification) {
      mainBodyHtml = Views.classification.render({
        escapeHtml,
        routeHref,
        Icons,
        currentUser,
        course,
        savedProgress: savedClass,
        classState: courseState.classification,
        phishingDone,
        deskDone,
        incDone,
      });
    } else if (mode === 'incident' && Views.incident) {
      mainBodyHtml = Views.incident.render({
        escapeHtml,
        routeHref,
        Icons,
        currentUser,
        course,
        savedProgress: savedInc,
        incState: courseState.incident,
        phishingDone,
        deskDone,
        classDone,
        pwdDone,
      });
    } else if (mode === 'passwords' && Views.passwords) {
      mainBodyHtml = Views.passwords.render({
        escapeHtml,
        routeHref,
        Icons,
        currentUser,
        course,
        savedProgress: savedPwd,
        pwdState: courseState.passwords,
        phishingDone,
        deskDone,
        classDone,
        incDone,
      });
    } else if (mode === 'exam') {
      const session = courseState.examSession;
      if (!currentUser) {
        mainBodyHtml = `
          <article class="lesson-article">
            <h1 class="lesson-title">Zaloguj się, aby podejść do egzaminu</h1>
            <p class="lesson-lead">
              Wynik egzaminu oraz certyfikat PDF są przypisywane imiennie do Twojego konta i organizacji.
            </p>
            <div style="display:flex; gap:12px; flex-wrap:wrap;">
              <a href="${routeHref('/login')}" class="eg-btn eg-btn-light-p" data-nav="/login">Zaloguj się</a>
              <a href="${routeHref('/dolacz')}" class="eg-btn eg-btn-light-s" data-nav="/dolacz">Dołącz kodem grupy</a>
              <button type="button" class="eg-btn eg-btn-light-s" data-back-to-reading>Wróć do czytanki</button>
            </div>
          </article>
        `;
      } else if (!session || session.questions.length === 0) {
        mainBodyHtml = `
          <article class="lesson-article">
            <h1 class="lesson-title">Brak pytań w puli tego kursu</h1>
            <p class="lesson-lead">Administrator nie dodał jeszcze pytań egzaminacyjnych dla tego szkolenia.</p>
            <button type="button" class="eg-btn eg-btn-light-s" data-back-to-reading>Wróć do czytanki</button>
          </article>
        `;
      } else {
        const answeredCount = Object.keys(session.answers).length;
        const totalCount = session.questions.length;

        mainBodyHtml = `
          <article class="lesson-article">
            <div class="lesson-meta tabular">
              Egzamin końcowy · ${escapeHtml(course.version)} · Wylosowano ${totalCount} z ${poolCount} pytań · Próg zaliczenia: ${course.pass_threshold}% · Odpowiedziano: ${answeredCount}/${totalCount}
            </div>
            <h1 class="lesson-title">${escapeHtml(course.title)} — Egzamin</h1>
            <p class="lesson-lead">
              Wybierz jedną poprawną odpowiedź dla każdego pytania. Kolejność pytań oraz odpowiedzi została wylosowana dla tego podejścia.
            </p>

            ${
              courseState.examError
                ? `<div class="inline-alert inline-alert--err" role="alert">${escapeHtml(courseState.examError)}</div>`
                : ''
            }

            <div class="exam-questions">
              ${session.questions
                .map((q, qIdx) => {
                  const chosen = session.answers[q.question_id];
                  return `
                  <div class="exam-q-block">
                    <div class="exam-q-meta tabular">Pytanie ${qIdx + 1} z ${totalCount} · ${escapeHtml(q.tag)}</div>
                    <div class="quiz-item__q">${escapeHtml(q.question_text)}</div>
                    <div class="quiz-options" role="radiogroup" aria-label="Pytanie ${qIdx + 1}">
                      ${q.options
                        .map(
                          (optText, optIdx) => `
                        <button
                          type="button"
                          role="radio"
                          aria-checked="${chosen === optIdx}"
                          class="quiz-opt ${chosen === optIdx ? 'is-selected' : ''}"
                          data-exam-q="${escapeHtml(q.question_id)}"
                          data-exam-opt="${optIdx}"
                        >
                          <span class="quiz-opt__key">${OPTION_LETTERS[optIdx] || ''}</span>
                          <span>${escapeHtml(optText)}</span>
                        </button>
                      `
                        )
                        .join('')}
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>

            <div class="lesson-nav">
              <button type="button" class="eg-btn eg-btn-light-s" data-back-to-reading>
                ${Icons.arrowLeft(15)}
                <span>Wróć do czytanki</span>
              </button>
              <button type="button" class="eg-btn eg-btn-light-p" data-submit-exam>
                <span>Zakończ i sprawdź egzamin</span>
                ${Icons.arrowRight(15)}
              </button>
            </div>
          </article>
        `;
      }
    } else if (mode === 'result') {
      const res = courseState.lastResult;
      if (!res) {
        mainBodyHtml = `<article class="lesson-article"><button type="button" class="eg-btn eg-btn-light-p" data-back-to-reading>Wróć do kursu</button></article>`;
      } else {
        const wrongAnswers = res.evaluatedAnswers.filter((a) => !a.is_correct);

        mainBodyHtml = `
          <article class="lesson-article">
            <div class="lesson-meta tabular">
              Podsumowanie podejścia · ${escapeHtml(course.title)} (${escapeHtml(course.version)})
            </div>

            <div class="result-summary ${res.passed ? 'result-summary--ok' : 'result-summary--err'}">
              <div class="result-summary__status">
                ${res.passed ? 'Egzamin zaliczony — wystawiono certyfikat' : 'Egzamin niezaliczony — spróbuj ponownie'}
              </div>
              <div class="result-summary__score tabular">
                Wynik: <strong>${res.scorePercent}%</strong> (${res.correctCount} z ${res.total} poprawnych odpowiedzi · wymagany próg: ${course.pass_threshold}%)
              </div>

              ${
                res.passed && res.certificate
                  ? `
                  <div class="result-summary__cert tabular">
                    Numer certyfikatu: <strong>${escapeHtml(res.certificate.certificate_code)}</strong> · Wersja kursu: ${escapeHtml(res.certificate.course_version)} · Data wydania: ${escapeHtml(PDF.formatDatePl(res.certificate.issued_at))}
                  </div>
                `
                  : ''
              }

              <div class="result-summary__actions">
                ${
                  res.passed && res.certificate
                    ? `
                    <button type="button" class="eg-btn eg-btn-light-p" data-download-pdf="${escapeHtml(res.certificate.id)}">
                      ${Icons.download(15)}
                      <span>Pobierz certyfikat PDF</span>
                    </button>
                    <a href="${routeHref('/panel')}" class="eg-btn eg-btn-light-s" data-nav="/panel">
                      <span>Wróć do panelu</span>
                    </a>
                  `
                    : `
                    <button type="button" class="eg-btn eg-btn-light-p" data-retry-exam="${escapeHtml(course.id)}">
                      ${Icons.refresh(15)}
                      <span>Podejdź ponownie (nowy zestaw pytań)</span>
                    </button>
                    <button type="button" class="eg-btn eg-btn-light-s" data-back-to-reading>
                      <span>Wróć do czytanki</span>
                    </button>
                  `
                }
              </div>
            </div>

            ${
              wrongAnswers.length > 0
                ? `
                <section class="review-section">
                  <h2 class="portal-h2">Pytania wymagające powtórzenia (${wrongAnswers.length})</h2>
                  <p class="portal-sub">Poniżej znajdują się pytania, w których wskazano błędną odpowiedź, wraz z krótkim wyjaśnieniem normatywnym.</p>

                  <div class="clean-list">
                    ${wrongAnswers
                      .map(
                        (item) => `
                      <div class="review-item">
                        <div class="clean-row__meta tabular">${escapeHtml(item.tag)}</div>
                        <div class="review-item__q">${escapeHtml(item.question_text)}</div>
                        <div class="review-item__line review-item__line--err">
                          <strong>Twoja odpowiedź:</strong> ${escapeHtml(item.chosen_text || 'Brak odpowiedzi')}
                        </div>
                        <div class="review-item__line review-item__line--ok">
                          <strong>Poprawna odpowiedź:</strong> ${escapeHtml(item.correct_text)}
                        </div>
                        <p class="review-item__exp"><strong>Wyjaśnienie:</strong> ${escapeHtml(item.explanation)}</p>
                      </div>
                    `
                      )
                      .join('')}
                  </div>
                </section>
              `
                : `
                <section class="review-section">
                  <h2 class="portal-h2">Bez błędów</h2>
                  <p class="portal-sub">Wszystkie odpowiedzi w tym podejściu były poprawne. Certyfikat jest dostępny również w sekcji „Moje certyfikaty” w Twoim panelu.</p>
                </section>
              `
            }
          </article>
        `;
      }
    }

    return `
      <div class="nav-offset" style="flex:1; display:flex; flex-direction:column;">
        <div class="mobile-lesson-bar">
          <button
            type="button"
            class="eg-btn eg-btn-light-s"
            aria-expanded="${Boolean(courseState.sidebarOpen)}"
            aria-controls="lesson-sidebar"
            data-toggle-sidebar
          >
            ${Icons.list(15)}
            <span>${isWorkshop ? 'Moduły warsztatowe' : 'Spis sekcji i egzamin'}</span>
          </button>
          <span class="tabular" style="font-size:13.5px;color:var(--eg-muted);">${mode === 'read' ? 'Czytanka' : mode === 'phishing' ? 'Moduł 1: Phishing' : mode === 'desk' ? 'Moduł 2: Biurko A.7.7' : mode === 'classification' ? 'Moduł 3: Klasyfikacja A.5.12' : mode === 'incident' ? 'Moduł 4: Incydenty A.6.8' : mode === 'passwords' ? 'Moduł 5: Hasła i MFA' : 'Egzamin'}</span>
        </div>

        <div class="lesson-shell">
          <div class="sidebar-backdrop ${courseState.sidebarOpen ? 'is-open' : ''}" data-close-sidebar></div>
          ${sidebarHtml}
          <main id="main-content" class="lesson-content">
            ${mainBodyHtml}
          </main>
        </div>
      </div>
    `;
  }

  window.EuronetApp.Views.course = { render };
})();
