/* ==========================================================================
   View: /panel — Participant Dashboard (Assigned Courses + Issued Certificates)
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};
  window.EuronetApp.Views = window.EuronetApp.Views || {};

  function render({ escapeHtml, routeHref, currentUser }) {
    const { DB, Icons, PDF } = window.EuronetApp;

    if (!currentUser) {
      return `
        <main id="main-content" class="nav-offset">
          <section class="page-head">
            <div class="eg-wrap">
              <h1 class="page-head__title">Panel uczestnika wymaga zalogowania</h1>
              <p class="page-head__lead">
                Zaloguj się istniejącym kontem lub dołącz do grupy swojej firmy kodem otrzymanym od administratora.
              </p>
            </div>
          </section>
          <section class="portal-body">
            <div class="eg-wrap" style="display:flex; gap:12px; flex-wrap:wrap;">
              <a href="${routeHref('/login')}" class="eg-btn eg-btn-light-p" data-nav="/login">
                <span>Przejdź do logowania</span>
                ${Icons.arrowRight(15)}
              </a>
              <a href="${routeHref('/dolacz')}" class="eg-btn eg-btn-light-s" data-nav="/dolacz">
                <span>Dołącz kodem grupy</span>
              </a>
            </div>
          </section>
        </main>
      `;
    }

    const org = DB.getOrganization(currentUser.organization_id);
    const groups = DB.getUserGroups(currentUser.id);
    const assignedCourses = DB.getUserAssignedCourses(currentUser.id);
    const certificates = DB.getUserCertificates(currentUser.id);

    const groupNames = groups.map((g) => g.name).join(', ') || (currentUser.role === 'SUPER_ADMIN' ? 'Wszystkie kursy (Operator)' : 'Brak przypisanej grupy');

    const coursesHtml = assignedCourses.length
      ? assignedCourses
          .map(({ course, status, bestScore, attemptsCount, completedModules, totalModules }) => {
            const isWorkshop = course.course_format === 'WORKSHOP';
            const ctaLabel = isWorkshop
              ? status === 'Zaliczono'
                ? 'Otwórz ponownie'
                : status === 'W trakcie'
                  ? 'Kontynuuj warsztaty'
                  : 'Uruchom warsztaty'
              : status === 'Zaliczono'
                ? 'Otwórz materiał / Podejdź ponownie'
                : status === 'W trakcie'
                  ? 'Przejdź do egzaminu'
                  : 'Rozpocznij';

            const statusClass =
              status === 'Zaliczono'
                ? 'status-text--ok'
                : status === 'W trakcie'
                  ? 'status-text--active'
                  : 'status-text--idle';

            const scoreNote = isWorkshop
              ? completedModules > 0
                ? ` · Ukończono ${completedModules} z ${totalModules || 5} modułów`
                : ''
              : bestScore !== null
                ? ` · Najlepszy wynik: ${bestScore}% (${attemptsCount} ${attemptsCount === 1 ? 'podejście' : 'podejścia'})`
                : '';

            const metaLine = isWorkshop
              ? `${escapeHtml(course.level)} · ${course.duration_minutes} min · ${totalModules || 5} modułów praktycznych · ${escapeHtml(course.version)} · ${escapeHtml(course.clause_summary)}`
              : `${escapeHtml(course.level)} · ${course.duration_minutes} min · ${course.questions_to_draw} pytań · Próg ${course.pass_threshold}% · ${escapeHtml(course.version)} · ${escapeHtml(course.clause_summary)}`;

            return `
              <article class="clean-row">
                <div>
                  <div class="clean-row__meta tabular">
                    ${metaLine}
                  </div>
                  <h3 class="clean-row__title">
                    <a href="${routeHref(`/kurs/${course.slug}`)}" data-nav="/kurs/${escapeHtml(course.slug)}">
                      ${escapeHtml(course.title)}
                    </a>
                  </h3>
                  <p class="clean-row__desc">${escapeHtml(course.description)}</p>
                  <div class="clean-row__status tabular">
                    <span class="status-text ${statusClass}">Status: ${escapeHtml(status)}</span>${escapeHtml(scoreNote)}
                  </div>
                </div>

                <div class="clean-row__actions">
                  <a
                    href="${routeHref(`/kurs/${course.slug}`)}"
                    class="eg-btn ${status === 'Zaliczono' ? 'eg-btn-light-s' : 'eg-btn-light-p'}"
                    data-nav="/kurs/${escapeHtml(course.slug)}"
                    ${!isWorkshop && status === 'W trakcie' ? 'data-open-exam="1"' : ''}
                  >
                    <span>${ctaLabel}</span>
                    ${Icons.arrowRight(14)}
                  </a>
                </div>
              </article>
            `;
          })
          .join('')
      : `
        <div class="empty-state">
          <p class="empty-state__title">Brak przypisanych szkoleń</p>
          <p class="empty-state__desc">Poproś administratora swojej firmy o kod grupy lub przypisanie kursów.</p>
          <a href="${routeHref('/dolacz')}" class="eg-btn eg-btn-light-s" data-nav="/dolacz">Dołącz kodem grupy</a>
        </div>
      `;

    const certsHtml = certificates.length
      ? certificates
          .map(
            (cert) => `
          <article class="clean-row">
            <div>
              <div class="clean-row__meta tabular">
                ${escapeHtml(cert.certificate_code)} · Wersja ${escapeHtml(cert.course_version)} · Wydano: ${escapeHtml(PDF.formatDatePl(cert.issued_at))} · Wynik: ${cert.score_percent}%
              </div>
              <h3 class="clean-row__title">${escapeHtml(cert.course ? cert.course.title : 'Szkolenie SZBI')}</h3>
              <p class="clean-row__desc">
                ${escapeHtml(cert.organization ? cert.organization.name : '—')}${cert.group ? ` · Grupa: ${escapeHtml(cert.group.name)}` : ''}
              </p>
            </div>
            <div class="clean-row__actions">
              <button type="button" class="eg-btn eg-btn-light-s" data-download-pdf="${escapeHtml(cert.id)}">
                ${Icons.download(15)}
                <span>Pobierz PDF</span>
              </button>
            </div>
          </article>
        `
          )
          .join('')
      : `
        <div class="empty-state">
          <p class="empty-state__title">Brak wydanych certyfikatów</p>
          <p class="empty-state__desc">Po zdaniu egzaminu certyfikat zostanie wystawiony automatycznie i pojawi się w tej sekcji.</p>
        </div>
      `;

    return `
      <main id="main-content" class="nav-offset">
        <section class="page-head">
          <div class="eg-wrap page-head__split">
            <div>
              <nav class="breadcrumb" aria-label="Ścieżka nawigacji">
                <a href="${routeHref('/')}" data-nav="/">Strona główna</a>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Panel uczestnika</span>
              </nav>
              <h1 class="page-head__title">${escapeHtml(currentUser.full_name)}</h1>
              <p class="page-head__lead tabular">
                ${escapeHtml(org ? org.name : '—')} · Grupa: ${escapeHtml(groupNames)} · ${escapeHtml(currentUser.email)}
              </p>
            </div>

            <div class="page-head__actions">
              ${
                currentUser.role === 'ORG_ADMIN' || currentUser.role === 'SUPER_ADMIN'
                  ? `<a href="${routeHref('/admin')}" class="eg-btn eg-btn-light-p" data-nav="/admin">
                      <span>Panel administracyjny</span>
                      ${Icons.arrowRight(14)}
                    </a>`
                  : ''
              }
              <button type="button" class="eg-btn eg-btn-light-s" data-logout>
                ${Icons.logOut(15)}
                <span>Wyloguj się</span>
              </button>
            </div>
          </div>
        </section>

        <section class="portal-body">
          <div class="eg-wrap">
            <div class="portal-section">
              <div class="portal-section__head">
                <div>
                  <h2 class="portal-h2">Przypisane kursy</h2>
                  <p class="portal-sub">Zapoznaj się z materiałem, a następnie podejdź do egzaminu z losowanej puli pytań.</p>
                </div>
                <span class="portal-count tabular">${assignedCourses.length} ${assignedCourses.length === 1 ? 'kurs' : 'kursy'}</span>
              </div>

              <div class="clean-list">
                ${coursesHtml}
              </div>
            </div>

            <div class="portal-section">
              <div class="portal-section__head">
                <div>
                  <h2 class="portal-h2">Moje certyfikaty</h2>
                  <p class="portal-sub">Pełna historia wydanych zaświadczeń gotowych do pobrania w formacie PDF pod audyt.</p>
                </div>
                <span class="portal-count tabular">${certificates.length} ${certificates.length === 1 ? 'certyfikat' : 'certyfikatów'}</span>
              </div>

              <div class="clean-list">
                ${certsHtml}
              </div>
            </div>
          </div>
        </section>
      </main>
    `;
  }

  window.EuronetApp.Views.panel = { render };
})();
