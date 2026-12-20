/* ==========================================================================
   View: /admin — ORG_ADMIN (Org Report + CSV) & SUPER_ADMIN (Orgs/Groups/Pool)
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};
  window.EuronetApp.Views = window.EuronetApp.Views || {};

  function renderAuditTableRows(rows, { isSuper, escapeHtml, Icons, PDF }) {
    if (!rows.length) {
      return `<tr><td colspan="${isSuper ? 7 : 6}" style="padding:28px 0;color:var(--eg-muted);">Brak rekordów dla wybranego filtra.</td></tr>`;
    }

    return rows
      .map(
        (r) => `
      <tr>
        <td>
          <div class="audit-table__main">${escapeHtml(r.user_name)}</div>
          <div class="audit-table__sub">${escapeHtml(r.email)}${isSuper ? ` · ${escapeHtml(r.organization)}` : ''}</div>
        </td>
        <td>${escapeHtml(r.group_name)}</td>
        <td>
          <div class="audit-table__main">${escapeHtml(r.course_title)}</div>
          <div class="audit-table__sub tabular">${escapeHtml(r.course_version)}</div>
        </td>
        <td>
          <span class="status-text ${r.status === 'Zaliczono' ? 'status-text--ok' : r.status === 'W trakcie' ? 'status-text--active' : 'status-text--idle'}">
            ${escapeHtml(r.status)}
          </span>
        </td>
        <td class="tabular">${r.score_percent !== null ? `${r.score_percent}%` : '—'}</td>
        <td class="tabular">
          <div>${escapeHtml(r.certificate_code)}</div>
          ${r.issued_at ? `<div class="audit-table__sub">${escapeHtml(PDF.formatDatePl(r.issued_at))}</div>` : ''}
        </td>
        ${
          isSuper
            ? `<td>
                ${
                  r.certificate_id
                    ? `<button type="button" class="eg-btn eg-btn-light-s" style="padding:7px 12px;font-size:13px;" data-download-pdf="${escapeHtml(r.certificate_id)}">
                        ${Icons.download(14)}
                        <span>Pobierz PDF</span>
                      </button>`
                    : `<span style="color:var(--eg-muted);font-size:13px;">—</span>`
                }
              </td>`
            : ''
        }
      </tr>
    `
      )
      .join('');
  }

  function render({ escapeHtml, routeHref, currentUser, adminState }) {
    const { DB, Icons, PDF } = window.EuronetApp;
    const db = DB.getAll();

    if (!currentUser || (currentUser.role !== 'ORG_ADMIN' && currentUser.role !== 'SUPER_ADMIN')) {
      return `
        <main id="main-content" class="nav-offset">
          <section class="page-head">
            <div class="eg-wrap">
              <h1 class="page-head__title">Dostęp wyłącznie dla administratorów</h1>
              <p class="page-head__lead">
                Zaloguj się jako Administrator organizacji (ORG_ADMIN) lub Operator Euronet Group (SUPER_ADMIN), aby zarządzać grupami, pulą pytań i eksportować raporty audytowe CSV.
              </p>
            </div>
          </section>
          <section class="portal-body">
            <div class="eg-wrap" style="display:flex; gap:12px; flex-wrap:wrap;">
              <button type="button" class="eg-btn eg-btn-light-p" data-quick-login="usr-marek">
                <span>Zaloguj jako ORG_ADMIN (Alba Logistics)</span>
              </button>
              <button type="button" class="eg-btn eg-btn-light-s" data-quick-login="usr-super">
                <span>Zaloguj jako SUPER_ADMIN (Euronet Group)</span>
              </button>
              <a href="${routeHref('/login')}" class="eg-btn eg-btn-light-s" data-nav="/login">Strona logowania</a>
            </div>
          </section>
        </main>
      `;
    }

    const isSuper = currentUser.role === 'SUPER_ADMIN';
    const userOrg = DB.getOrganization(currentUser.organization_id);

    // Tabs for SUPER_ADMIN vs single view for ORG_ADMIN
    const activeTab = isSuper ? adminState.tab || 'orgs' : 'reports';

    const tabsHtml = isSuper
      ? `
        <div class="catalog-bar" style="margin-bottom: 28px;">
          <div class="filter-tabs" role="tablist" aria-label="Sekcje panelu administratora">
            <button type="button" role="tab" class="filter-tab" aria-selected="${activeTab === 'orgs'}" data-admin-tab="orgs">
              Organizacje i grupy
            </button>
            <button type="button" role="tab" class="filter-tab" aria-selected="${activeTab === 'courses'}" data-admin-tab="courses">
              Kursy i wideo / Live
            </button>
            <button type="button" role="tab" class="filter-tab" aria-selected="${activeTab === 'questions'}" data-admin-tab="questions">
              Pula pytań i import JSON/CSV
            </button>
            <button type="button" role="tab" class="filter-tab" aria-selected="${activeTab === 'reports'}" data-admin-tab="reports">
              Raporty zaliczeń i certyfikaty PDF
            </button>
          </div>
        </div>
      `
      : '';

    let contentHtml = '';

    /* ----------------------------------------------------------------------
       TAB 1: Reports + CSV Export (ORG_ADMIN scoped to own org; SUPER_ADMIN all)
       ---------------------------------------------------------------------- */
    if (activeTab === 'reports') {
      const scopedOrgId = isSuper ? adminState.reportOrgId || 'ALL' : currentUser.organization_id;
      const availableGroups = db.groups.filter((g) =>
        scopedOrgId === 'ALL' ? true : g.organization_id === scopedOrgId
      );
      const selectedGroupId = availableGroups.some((g) => g.id === adminState.reportGroupId)
        ? adminState.reportGroupId
        : 'ALL';

      const rows = DB.getAuditReportRows({
        organizationId: scopedOrgId,
        groupId: selectedGroupId,
        query: adminState.reportQuery || '',
      });

      const passedCount = rows.filter((r) => r.status === 'Zaliczono').length;

      contentHtml = `
        <div class="portal-section">
          <div class="portal-section__head">
            <div>
              <h2 class="portal-h2">
                ${isSuper ? 'Raporty zaliczeń i certyfikaty PDF' : `Raport zaliczeń · ${escapeHtml(userOrg ? userOrg.name : '')}`}
              </h2>
              <p id="admin-report-count" class="portal-sub tabular">
                Wyświetlono ${rows.length} rekordów · Zaliczono: ${passedCount} · Gotowe do eksportu pod audyt ISO/IEC 27001
              </p>
            </div>
            <button type="button" class="eg-btn eg-btn-light-p" data-export-csv>
              ${Icons.download(15)}
              <span>Eksportuj CSV</span>
            </button>
          </div>

          <div class="admin-filters">
            <div style="display:flex; gap:14px; flex-wrap:wrap; align-items:center; width:100%; margin-bottom:10px;">
              ${
                isSuper
                  ? `
                  <div class="field field--inline" style="margin:0;">
                    <label for="report-org-select">Organizacja</label>
                    <select id="report-org-select" class="input" style="width:auto;min-width:210px;" data-report-org>
                      <option value="ALL" ${scopedOrgId === 'ALL' ? 'selected' : ''}>Wszystkie organizacje</option>
                      ${db.organizations
                        .filter((o) => o.id !== 'org-euronet')
                        .map(
                          (o) =>
                            `<option value="${escapeHtml(o.id)}" ${scopedOrgId === o.id ? 'selected' : ''}>${escapeHtml(o.name)}</option>`
                        )
                        .join('')}
                    </select>
                  </div>
                `
                  : ''
              }

              <div class="search-wrap" style="padding-bottom:0; margin-left:auto;">
                <label for="admin-report-search" class="sr-only">Szukaj po nazwisku, e-mailu lub numerze certyfikatu</label>
                <span class="search-icon">${Icons.search(15)}</span>
                <input
                  id="admin-report-search"
                  type="search"
                  class="search-input"
                  value="${escapeHtml(adminState.reportQuery || '')}"
                  placeholder="Szukaj po nazwisku, e-mailu lub EG/..."
                  autocomplete="off"
                />
              </div>
            </div>

            <div class="filter-tabs" role="tablist" aria-label="Filtruj raport według grupy">
              <button type="button" role="tab" class="filter-tab" aria-selected="${selectedGroupId === 'ALL'}" data-report-group="ALL">
                Wszystkie grupy
              </button>
              ${availableGroups
                .map(
                  (g) => `
                <button type="button" role="tab" class="filter-tab" aria-selected="${selectedGroupId === g.id}" data-report-group="${escapeHtml(g.id)}">
                  ${escapeHtml(g.name)}
                </button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="table-scroll">
            <table class="audit-table">
              <thead>
                <tr>
                  <th>Uczestnik</th>
                  <th>Grupa</th>
                  <th>Szkolenie</th>
                  <th>Status</th>
                  <th>Wynik</th>
                  <th>Certyfikat</th>
                  ${isSuper ? '<th>PDF</th>' : ''}
                </tr>
              </thead>
              <tbody id="admin-report-tbody">
                ${renderAuditTableRows(rows, { isSuper, escapeHtml, Icons, PDF })}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    /* ----------------------------------------------------------------------
       TAB 2 (SUPER_ADMIN): Organizations, Groups, Join Codes & Course Assignment
       ---------------------------------------------------------------------- */
    if (activeTab === 'orgs' && isSuper) {
      const clientOrgs = db.organizations.filter((o) => o.id !== 'org-euronet');

      contentHtml = `
        <div class="admin-two-col">
          <div class="admin-box">
            <h2 class="portal-h2">Nowa organizacja</h2>
            <p class="portal-sub">Dodaj firmę klienta, aby utworzyć w niej grupy szkoleniowe.</p>
            <form id="create-org-form" class="form-stack">
              <div class="field">
                <label for="org-name-input">Nazwa organizacji</label>
                <input id="org-name-input" name="name" type="text" class="input" required placeholder="np. NordTech Sp. z o.o." />
              </div>
              <div>
                <button type="submit" class="eg-btn eg-btn-light-p">
                  ${Icons.plus(15)}
                  <span>Dodaj organizację</span>
                </button>
              </div>
            </form>
          </div>

          <div class="admin-box">
            <h2 class="portal-h2">Nowa grupa i kod dołączania</h2>
            <p class="portal-sub">Pozostaw pole kodu puste, aby wygenerować unikalny join_code automatycznie.</p>
            <form id="create-group-form" class="form-stack">
              <div class="field">
                <label for="group-org-select">Organizacja</label>
                <select id="group-org-select" name="organization_id" class="input" required>
                  ${clientOrgs
                    .map((o) => `<option value="${escapeHtml(o.id)}">${escapeHtml(o.name)}</option>`)
                    .join('')}
                </select>
              </div>
              <div class="field-row">
                <div class="field">
                  <label for="group-name-input">Nazwa grupy</label>
                  <input id="group-name-input" name="name" type="text" class="input" required placeholder="np. Zarząd i Finanse" />
                </div>
                <div class="field">
                  <label for="group-code-input">Kod grupy (opcjonalnie)</label>
                  <input id="group-code-input" name="join_code" type="text" class="input tabular" placeholder="Auto (np. NORD-ZARZ-482)" />
                </div>
              </div>
              <div>
                <button type="submit" class="eg-btn eg-btn-light-p">
                  ${Icons.plus(15)}
                  <span>Utwórz grupę</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        <div class="portal-section" style="margin-top: 40px;">
          <h2 class="portal-h2">Organizacje, grupy i przypisane kursy</h2>
          <p class="portal-sub">Skopiuj kod dołączania dla pracowników lub włącz/wyłącz przypisanie konkretnych szkoleń w grupie.</p>

          <div class="clean-list">
            ${clientOrgs
              .map((org) => {
                const orgGroups = db.groups.filter((g) => g.organization_id === org.id);
                const orgUsersCount = db.users.filter((u) => u.organization_id === org.id).length;

                return `
                  <div class="org-block">
                    <div class="org-block__head">
                      <div>
                        <h3 class="org-block__title">${escapeHtml(org.name)}</h3>
                        <div class="clean-row__meta tabular">${orgGroups.length} grupy · ${orgUsersCount} użytkowników · Utworzono ${escapeHtml(org.created_at.slice(0, 10))}</div>
                      </div>
                    </div>

                    ${
                      orgGroups.length
                        ? orgGroups
                            .map((grp) => {
                              const membersCount = db.group_members.filter((m) => m.group_id === grp.id).length;
                              const copied = adminState.copiedCode === grp.join_code;

                              return `
                                <div class="group-row">
                                  <div>
                                    <div class="group-row__title">${escapeHtml(grp.name)}</div>
                                    <div class="clean-row__meta tabular">
                                      Kod dołączania: <strong>${escapeHtml(grp.join_code)}</strong> · Uczestników: ${membersCount}
                                    </div>
                                    <div class="group-courses-checks">
                                      ${db.courses
                                        .map((c) => {
                                          const checked = DB.isCourseAssignedToGroup(grp.id, c.id);
                                          return `
                                            <label class="inline-check">
                                              <input
                                                type="checkbox"
                                                ${checked ? 'checked' : ''}
                                                data-toggle-group-course="${escapeHtml(grp.id)}"
                                                data-course-id="${escapeHtml(c.id)}"
                                              />
                                              <span>${escapeHtml(c.title)} (${escapeHtml(c.version)})</span>
                                            </label>
                                          `;
                                        })
                                        .join('')}
                                    </div>
                                  </div>

                                  <div class="clean-row__actions">
                                    <button type="button" class="eg-btn eg-btn-light-s" data-copy-code="${escapeHtml(grp.join_code)}">
                                      ${copied ? Icons.check(14) : Icons.copy(14)}
                                      <span>${copied ? 'Skopiowano kod' : 'Kopiuj join_code'}</span>
                                    </button>
                                  </div>
                                </div>
                              `;
                            })
                            .join('')
                        : `<p class="portal-sub" style="padding-top:12px;">Brak grup w tej organizacji. Utwórz pierwszą grupę powyżej.</p>`
                    }
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    }

    /* ----------------------------------------------------------------------
       TAB 2B (SUPER_ADMIN): Courses + Video / Live HLS Media Configuration
       ---------------------------------------------------------------------- */
    if (activeTab === 'courses' && isSuper) {
      const editCourseId = adminState.mediaCourseId || db.courses[0]?.id;
      const editCourse = DB.getCourseById(editCourseId) || db.courses[0];
      const draftType = adminState.mediaDraftType || editCourse?.media_type || 'NONE';
      const showMediaFields = draftType !== 'NONE';
      const showLiveFields = draftType === 'LIVE';

      const mediaStatusText = (c) => {
        if (!c.media_type || c.media_type === 'NONE') return 'Brak wideo';
        if (c.media_type === 'VIDEO') return 'Film na własnym serwerze';
        const stMap = { SCHEDULED: 'Zaplanowana', LIVE: 'Na żywo', ENDED: 'Zakończona' };
        return `Transmisja na żywo · ${stMap[c.live_status] || 'Zaplanowana'}`;
      };

      contentHtml = `
        <div class="admin-two-col">
          <div class="admin-box">
            <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:4px;">
              <h2 class="portal-h2">Wideo / Transmisja na żywo kursu</h2>
              ${
                editCourse
                  ? `<a href="${routeHref(`/kurs/${editCourse.slug}`)}" class="eg-det" data-nav="/kurs/${escapeHtml(editCourse.slug)}">
                      <span>Podgląd kursu</span>${Icons.arrowRight(14)}
                    </a>`
                  : ''
              }
            </div>
            <p class="portal-sub">
              Skonfiguruj opcjonalne nagranie MP4 lub strumień HLS (.m3u8) wyświetlany nad czytanką wybranego kursu.
            </p>

            <form id="course-media-form" class="form-stack">
              <div class="field">
                <label for="media-course-select">Wybierz kurs do edycji</label>
                <select id="media-course-select" name="course_id" class="input" data-media-course-select>
                  ${db.courses
                    .map(
                      (c) =>
                        `<option value="${escapeHtml(c.id)}" ${c.id === editCourse?.id ? 'selected' : ''}>${escapeHtml(c.title)} (${escapeHtml(c.version)})</option>`
                    )
                    .join('')}
                </select>
              </div>

              <div class="field">
                <label for="media-type-select">Typ medium na początku kursu (media_type)</label>
                <select id="media-type-select" name="media_type" class="input" data-media-type-select>
                  <option value="NONE" ${draftType === 'NONE' ? 'selected' : ''}>Brak (tylko czytanka)</option>
                  <option value="VIDEO" ${draftType === 'VIDEO' ? 'selected' : ''}>Film na własnym serwerze (MP4 / HLS)</option>
                  <option value="LIVE" ${draftType === 'LIVE' ? 'selected' : ''}>Transmisja na żywo (HLS .m3u8)</option>
                </select>
              </div>

              ${
                showMediaFields
                  ? `
                  <div class="field">
                    <label for="media-url-input">Adres strumienia lub pliku (media_url)</label>
                    <input
                      id="media-url-input"
                      name="media_url"
                      type="url"
                      class="input input--mono"
                      value="${escapeHtml(editCourse?.media_url || '')}"
                      placeholder="https://twoj-serwer/video/szkolenie.mp4 lub https://twoj-serwer/live/stream.m3u8"
                    />
                    <span class="field-hint">
                      Podpowiedź: https://twoj-serwer/video/szkolenie.mp4 lub https://twoj-serwer/live/stream.m3u8
                    </span>
                  </div>

                  <div class="field">
                    <label for="media-title-input">Tytuł sekcji wideo / transmisji (media_title)</label>
                    <input
                      id="media-title-input"
                      name="media_title"
                      type="text"
                      class="input"
                      value="${escapeHtml(editCourse?.media_title || '')}"
                      placeholder="${draftType === 'LIVE' ? 'np. Transmisja na żywo z prowadzącym' : 'np. Wprowadzenie — nagranie ze szkolenia'}"
                    />
                  </div>

                  <div class="field">
                    <label for="media-poster-input">Miniatura przed odtworzeniem (media_poster_url, opcjonalnie)</label>
                    <input
                      id="media-poster-input"
                      name="media_poster_url"
                      type="url"
                      class="input input--mono"
                      value="${escapeHtml(editCourse?.media_poster_url || '')}"
                      placeholder="https://twoj-serwer/video/poster.jpg"
                    />
                  </div>
                `
                  : ''
              }

              ${
                showLiveFields
                  ? `
                  <div class="field-row">
                    <div class="field">
                      <label for="live-starts-input">Data i godzina startu (live_starts_at)</label>
                      <input
                        id="live-starts-input"
                        name="live_starts_at"
                        type="datetime-local"
                        class="input tabular"
                        value="${escapeHtml(editCourse?.live_starts_at || '')}"
                      />
                    </div>
                    <div class="field">
                      <label for="live-status-select">Status transmisji (live_status)</label>
                      <select id="live-status-select" name="live_status" class="input">
                        <option value="SCHEDULED" ${editCourse?.live_status === 'SCHEDULED' ? 'selected' : ''}>Zaplanowana (SCHEDULED)</option>
                        <option value="LIVE" ${editCourse?.live_status === 'LIVE' ? 'selected' : ''}>Na żywo (LIVE)</option>
                        <option value="ENDED" ${editCourse?.live_status === 'ENDED' ? 'selected' : ''}>Zakończona (ENDED)</option>
                      </select>
                    </div>
                  </div>
                `
                  : ''
              }

              <div class="form-actions">
                <button type="submit" class="eg-btn eg-btn-light-p">
                  ${Icons.check(15)}
                  <span>Zapisz ustawienia mediów</span>
                </button>
                ${
                  showMediaFields
                    ? `<button type="button" class="eg-btn eg-btn-light-s" data-fill-sample-hls>Wstaw testowy HLS (.m3u8)</button>`
                    : ''
                }
              </div>
            </form>
          </div>

          <div class="admin-box">
            <h2 class="portal-h2">Nowy kurs szkoleniowy</h2>
            <p class="portal-sub">
              Utwórz nowy kurs w katalogu (opcjonalnie od razu z materiałem wideo lub transmisją na żywo).
            </p>
            <form id="create-course-form" class="form-stack">
              <div class="field">
                <label for="new-course-title">Tytuł kursu</label>
                <input id="new-course-title" name="title" type="text" class="input" required placeholder="np. Bezpieczeństwo pracy zdalnej (A.6.7)" />
              </div>
              <div class="field">
                <label for="new-course-desc">Krótki opis</label>
                <textarea id="new-course-desc" name="description" rows="2" class="input input--area" placeholder="1–2 zdania podsumowujące zakres kursu..."></textarea>
              </div>
              <div class="field-row">
                <div class="field">
                  <label for="new-course-clauses">Klauzule normy</label>
                  <input id="new-course-clauses" name="clause_summary" type="text" class="input" value="ISO/IEC 27001 · A.6.7" />
                </div>
                <div class="field">
                  <label for="new-course-version">Wersja / Czas (min)</label>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    <input name="version" type="text" class="input" value="v1.0" aria-label="Wersja kursu" />
                    <input name="duration_minutes" type="number" min="5" class="input tabular" value="25" aria-label="Czas trwania w minutach" />
                  </div>
                </div>
              </div>
              <div class="field-row">
                <div class="field">
                  <label for="new-course-media-type">Wideo / Transmisja</label>
                  <select id="new-course-media-type" name="media_type" class="input">
                    <option value="NONE">Brak</option>
                    <option value="VIDEO">Film (MP4 / HLS)</option>
                    <option value="LIVE">Transmisja na żywo (HLS)</option>
                  </select>
                </div>
                <div class="field">
                  <label for="new-course-media-url">URL wideo / HLS (opcjonalnie)</label>
                  <input id="new-course-media-url" name="media_url" type="url" class="input input--mono" placeholder="https://twoj-serwer/..." />
                </div>
              </div>
              <div>
                <button type="submit" class="eg-btn eg-btn-light-p">
                  ${Icons.plus(15)}
                  <span>Utwórz kurs</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        <div class="portal-section" style="margin-top: 40px;">
          <h2 class="portal-h2">Wszystkie kursy i status mediów (${db.courses.length})</h2>
          <div class="clean-list">
            ${db.courses
              .map(
                (c) => `
              <div class="clean-row">
                <div>
                  <div class="clean-row__meta tabular">
                    ${escapeHtml(c.level)} · ${c.duration_minutes} min · ${escapeHtml(c.version)} · ${escapeHtml(mediaStatusText(c))}
                  </div>
                  <div class="clean-row__title">${escapeHtml(c.title)}</div>
                  <p class="clean-row__desc tabular">
                    ${
                      c.course_format === 'WORKSHOP'
                        ? 'Warsztaty interaktywne · 5 modułów: Phishing + Biurko 3D (A.7.7) + Klasyfikacja (A.5.12) + Incydenty (A.6.8) + Hasła i MFA (A.5.17).'
                        : c.media_url
                          ? `Źródło: ${escapeHtml(c.media_url)}`
                          : 'Brak skonfigurowanego strumienia — wyświetlana jest wyłącznie czytanka.'
                    }
                  </p>
                </div>
                <div class="clean-row__actions">
                  <button type="button" class="eg-btn eg-btn-light-s" data-edit-course-media="${escapeHtml(c.id)}">Edytuj media</button>
                  <a href="${routeHref(`/kurs/${c.slug}`)}" class="eg-btn eg-btn-light-s" data-nav="/kurs/${escapeHtml(c.slug)}">
                    <span>Podgląd</span>
                    ${Icons.arrowRight(14)}
                  </a>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `;
    }

    /* ----------------------------------------------------------------------
       TAB 3 (SUPER_ADMIN): Question Pool Management + Bulk JSON/CSV Import
       ---------------------------------------------------------------------- */
    if (activeTab === 'questions' && isSuper) {
      const selectedCourseId = adminState.selectedCourseId || db.courses[0]?.id;
      const selectedCourse = DB.getCourseById(selectedCourseId) || db.courses[0];
      const pool = selectedCourse ? DB.getCourseQuestions(selectedCourse.id) : [];
      const preview = adminState.importPreview || null;

      const sampleJson = JSON.stringify(
        [
          {
            question_text: 'Czy pracownik może używać prywatnego pendrive’a do przenoszenia umów klientów?',
            options_json: [
              'Nie — nośniki prywatne są zabronione przez politykę bezpieczeństwa informacji.',
              'Tak, pod warunkiem szybkiego usunięcia plików po skopiowaniu.',
              'Tak, jeśli pendrive jest nowy i nieużywany wcześniej.',
              'Wyłącznie w pracy zdalnej.',
            ],
            correct_index: 0,
            explanation: 'Korzystanie z niezarządzanych nośników wymiennych narusza kontrolę A.7.10 i grozi wyciekiem danych.',
            tag: 'A.7.10',
          },
        ],
        null,
        2
      );

      contentHtml = `
        <div class="portal-section">
          <div class="portal-section__head">
            <div>
              <h2 class="portal-h2">Zarządzanie pulą pytań kursu</h2>
              <p class="portal-sub tabular">
                W puli: ${pool.length} pytań · Losowane na egzamin: ${selectedCourse ? selectedCourse.questions_to_draw : 0} · Próg: ${selectedCourse ? selectedCourse.pass_threshold : 80}%
              </p>
            </div>

            <div class="field field--inline" style="margin:0;">
              <label for="pool-course-select">Kurs</label>
              <select id="pool-course-select" class="input" data-pool-course>
                ${db.courses
                  .map(
                    (c) =>
                      `<option value="${escapeHtml(c.id)}" ${c.id === selectedCourse?.id ? 'selected' : ''}>${escapeHtml(c.title)} (${escapeHtml(c.version)})</option>`
                  )
                  .join('')}
              </select>
            </div>
          </div>

          <div class="admin-two-col">
            <div class="admin-box">
              <h3 class="portal-h3">Dodaj pojedyncze pytanie</h3>
              <form id="add-question-form" class="form-stack">
                <input type="hidden" name="course_id" value="${escapeHtml(selectedCourse?.id || '')}" />
                <div class="field">
                  <label for="q-text">Treść pytania scenariuszowego</label>
                  <textarea id="q-text" name="question_text" rows="2" class="input input--area" required placeholder="Opisz krótki scenariusz z pracy i zadaj konkretne pytanie..."></textarea>
                </div>
                <div class="field-row">
                  <div class="field">
                    <label for="q-opt-0">Opcja A (indeks 0)</label>
                    <input id="q-opt-0" name="opt0" type="text" class="input" required />
                  </div>
                  <div class="field">
                    <label for="q-opt-1">Opcja B (indeks 1)</label>
                    <input id="q-opt-1" name="opt1" type="text" class="input" required />
                  </div>
                </div>
                <div class="field-row">
                  <div class="field">
                    <label for="q-opt-2">Opcja C (indeks 2)</label>
                    <input id="q-opt-2" name="opt2" type="text" class="input" required />
                  </div>
                  <div class="field">
                    <label for="q-opt-3">Opcja D (indeks 3)</label>
                    <input id="q-opt-3" name="opt3" type="text" class="input" required />
                  </div>
                </div>
                <div class="field-row">
                  <div class="field">
                    <label for="q-correct">Poprawna odpowiedź</label>
                    <select id="q-correct" name="correct_index" class="input">
                      <option value="0">Opcja A (0)</option>
                      <option value="1">Opcja B (1)</option>
                      <option value="2">Opcja C (2)</option>
                      <option value="3">Opcja D (3)</option>
                    </select>
                  </div>
                  <div class="field">
                    <label for="q-tag">Klauzula / tag</label>
                    <input id="q-tag" name="tag" type="text" class="input" value="A.6.3" required />
                  </div>
                </div>
                <div class="field">
                  <label for="q-exp">Wyjaśnienie wyświetlane przy błędzie</label>
                  <input id="q-exp" name="explanation" type="text" class="input" required placeholder="Krótkie uzasadnienie zgodne z ISO/IEC 27001..." />
                </div>
                <div>
                  <button type="submit" class="eg-btn eg-btn-light-p">
                    ${Icons.plus(15)}
                    <span>Dodaj pytanie do puli</span>
                  </button>
                </div>
              </form>
            </div>

            <div class="admin-box">
              <h3 class="portal-h3">Hurtowy import pytań (JSON lub CSV)</h3>
              <p class="portal-sub">
                Obsługuje tablicę JSON lub CSV z kolumnami: <code>question_text;option_a;option_b;option_c;option_d;correct_index;explanation;tag</code>.
              </p>

              <div class="form-stack">
                <div class="field">
                  <label for="bulk-import-text">Wklej JSON / CSV lub wczytaj przykład</label>
                  <textarea id="bulk-import-text" rows="8" class="input input--area input--mono" placeholder="${escapeHtml(sampleJson)}">${escapeHtml(adminState.importRaw || '')}</textarea>
                </div>

                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                  <button type="button" class="eg-btn eg-btn-light-s" data-load-sample-json>Wstaw przykład JSON</button>
                  <button type="button" class="eg-btn eg-btn-light-s" data-load-sample-csv>Wstaw przykład CSV</button>
                  <button type="button" class="eg-btn eg-btn-light-p" data-preview-import>
                    ${Icons.upload(15)}
                    <span>Waliduj i pokaż podgląd</span>
                  </button>
                </div>

                ${
                  preview
                    ? `
                    <div class="import-preview">
                      <div class="import-preview__summary tabular">
                        Poprawne pytania: <strong>${preview.valid.length}</strong> · Błędy walidacji: <strong>${preview.errors.length}</strong>
                      </div>
                      ${
                        preview.errors.length
                          ? `<ul class="import-errors">${preview.errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>`
                          : ''
                      }
                      ${
                        preview.valid.length
                          ? `
                          <ul class="import-valid-list">
                            ${preview.valid
                              .map(
                                (v, i) =>
                                  `<li><strong>#${i + 1} (${escapeHtml(v.tag)}):</strong> ${escapeHtml(v.question_text)}</li>`
                              )
                              .join('')}
                          </ul>
                          <button type="button" class="eg-btn eg-btn-light-p" data-commit-import="${escapeHtml(selectedCourse?.id || '')}">
                            ${Icons.check(15)}
                            <span>Zapisz ${preview.valid.length} ${preview.valid.length === 1 ? 'pytanie' : 'pytań'} do puli kursu</span>
                          </button>
                        `
                          : ''
                      }
                    </div>
                  `
                    : ''
                }
              </div>
            </div>
          </div>

          <div style="margin-top: 36px;">
            <h3 class="portal-h3" style="margin-bottom: 12px;">Aktualna pula pytań (${pool.length})</h3>
            <div class="clean-list">
              ${pool
                .map(
                  (q, idx) => `
                <div class="clean-row">
                  <div>
                    <div class="clean-row__meta tabular">Pytanie #${idx + 1} · ${escapeHtml(q.tag)} · Poprawna: ${escapeHtml(q.options_json[q.correct_index] || '')}</div>
                    <div class="clean-row__title" style="font-size:16px;">${escapeHtml(q.question_text)}</div>
                    <p class="clean-row__desc">Wyjaśnienie: ${escapeHtml(q.explanation)}</p>
                  </div>
                  <div class="clean-row__actions">
                    <button type="button" class="eg-btn eg-btn-light-s" data-delete-question="${escapeHtml(q.id)}" aria-label="Usuń pytanie">
                      ${Icons.trash(14)}
                      <span>Usuń</span>
                    </button>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </div>
      `;
    }

    return `
      <main id="main-content" class="nav-offset">
        <section class="page-head">
          <div class="eg-wrap page-head__split">
            <div>
              <nav class="breadcrumb" aria-label="Ścieżka nawigacji">
                <a href="${routeHref('/')}" data-nav="/">Strona główna</a>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Panel administracyjny</span>
              </nav>
              <h1 class="page-head__title">
                ${isSuper ? 'Panel operatora (SUPER_ADMIN)' : `Panel administratora organizacji`}
              </h1>
              <p class="page-head__lead tabular">
                ${escapeHtml(currentUser.full_name)} · ${escapeHtml(currentUser.role)} · ${escapeHtml(userOrg ? userOrg.name : '')}
              </p>
            </div>

            <div class="page-head__actions">
              <a href="${routeHref('/panel')}" class="eg-btn eg-btn-light-s" data-nav="/panel">Widok uczestnika</a>
              <button type="button" class="eg-btn eg-btn-light-s" data-reset-demo title="Przywróć początkowe dane demonstracyjne">
                ${Icons.refresh(14)}
                <span>Reset demo</span>
              </button>
              <button type="button" class="eg-btn eg-btn-light-s" data-logout>
                ${Icons.logOut(15)}
                <span>Wyloguj</span>
              </button>
            </div>
          </div>
        </section>

        <section class="portal-body">
          <div class="eg-wrap">
            ${
              adminState.notice
                ? `<div class="inline-alert inline-alert--${adminState.notice.type}" role="status">${escapeHtml(adminState.notice.text)}</div>`
                : ''
            }
            ${tabsHtml}
            ${contentHtml}
          </div>
        </section>
      </main>
    `;
  }

  window.EuronetApp.Views.admin = { render, renderAuditTableRows };
})();
