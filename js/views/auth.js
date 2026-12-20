/* ==========================================================================
   Views: /login & /dolacz (Authentication + Join Organization Group by Code)
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};
  window.EuronetApp.Views = window.EuronetApp.Views || {};

  function renderLogin({ escapeHtml, routeHref, uiState }) {
    const { DB, Icons } = window.EuronetApp;
    const db = DB.getAll();
    const error = uiState.authError || '';

    const testAccounts = [
      {
        id: 'usr-anna',
        roleLabel: 'USER (Uczestnik)',
        org: 'Alba Logistics Sp. z o.o.',
        group: 'Pracownicy biurowi i operacje',
        email: 'anna.nowak@albalogistics.pl',
        note: 'Przypisane 2 kursy, 1 gotowy certyfikat PDF + kurs ISO 27001 do zdania',
      },
      {
        id: 'usr-marek',
        roleLabel: 'ORG_ADMIN (Administrator firmy)',
        org: 'Alba Logistics Sp. z o.o.',
        group: 'Wszystkie grupy w Alba Logistics',
        email: 'marek.kowalski@albalogistics.pl',
        note: 'Podgląd wyników własnej organizacji, filtr grup i eksport CSV pod audyt',
      },
      {
        id: 'usr-super',
        roleLabel: 'SUPER_ADMIN (Euronet Group)',
        org: 'Euronet Group (Operator)',
        group: 'Pełny dostęp platformowy',
        email: 'admin@euronet.net.pl',
        note: 'Tworzenie organizacji i grup, kody join_code, przypisywanie kursów, pula pytań i import JSON/CSV',
      },
    ];

    return `
      <main id="main-content" class="nav-offset">
        <section class="page-head">
          <div class="eg-wrap">
            <nav class="breadcrumb" aria-label="Ścieżka nawigacji">
              <a href="${routeHref('/')}" data-nav="/">Strona główna</a>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Logowanie</span>
            </nav>
            <h1 class="page-head__title">Logowanie do platformy szkoleniowej</h1>
            <p class="page-head__lead">
              Zaloguj się służbowym adresem e-mail lub użyj jednego z kont testowych poniżej, aby sprawdzić widok uczestnika, administratora organizacji lub operatora Euronet Group.
            </p>
          </div>
        </section>

        <section class="portal-body">
          <div class="eg-wrap auth-grid">
            <div class="auth-card">
              <h2 class="portal-h2">Dane logowania</h2>
              <p class="portal-sub">Wpisz swój e-mail oraz hasło. Dla kont testowych poniżej hasło to <strong>demo</strong>.</p>

              ${error ? `<div class="inline-alert inline-alert--err" role="alert">${escapeHtml(error)}</div>` : ''}

              <form id="login-form" class="form-stack" novalidate>
                <div class="field">
                  <label for="login-email">Służbowy adres e-mail</label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    class="input"
                    required
                    placeholder="imie.nazwisko@firma.pl"
                    value="${escapeHtml(uiState.loginEmail || '')}"
                    autocomplete="email"
                  />
                </div>

                <div class="field">
                  <label for="login-password">Hasło</label>
                  <input
                    id="login-password"
                    name="password"
                    type="password"
                    class="input"
                    required
                    placeholder="Wpisz hasło"
                    autocomplete="current-password"
                  />
                </div>

                <div class="form-actions">
                  <button type="submit" class="eg-btn eg-btn-light-p">
                    <span>Zaloguj się</span>
                    ${Icons.arrowRight(15)}
                  </button>
                  <a href="${routeHref('/dolacz')}" class="eg-det" data-nav="/dolacz">
                    <span>Masz kod grupy? Dołącz tutaj</span>
                    ${Icons.arrowRight(14)}
                  </a>
                </div>
              </form>
            </div>

            <div>
              <h2 class="portal-h2">Konta testowe według ról</h2>
              <p class="portal-sub">Kliknij wybrany wiersz, aby natychmiast zalogować się i przetestować przypisane uprawnienia.</p>

              <div class="clean-list">
                ${testAccounts
                  .map(
                    (acc) => `
                  <div class="clean-row">
                    <div>
                      <div class="clean-row__meta tabular">${escapeHtml(acc.roleLabel)} · ${escapeHtml(acc.org)}</div>
                      <div class="clean-row__title">${escapeHtml(acc.email)}</div>
                      <p class="clean-row__desc">${escapeHtml(acc.note)}</p>
                    </div>
                    <div class="clean-row__actions">
                      <button type="button" class="eg-btn eg-btn-light-s" data-quick-login="${escapeHtml(acc.id)}">
                        <span>Zaloguj</span>
                        ${Icons.arrowRight(14)}
                      </button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>

              <div class="auth-footnote">
                <span>Aktualnie w bazie demo: ${db.organizations.length} organizacje · ${db.groups.length} grupy · ${db.users.length} użytkowników · ${db.certificates.length} certyfikatów.</span>
              </div>
            </div>
          </div>
        </section>
      </main>
    `;
  }

  function renderJoin({ escapeHtml, routeHref, uiState }) {
    const { DB, Icons } = window.EuronetApp;
    const db = DB.getAll();
    const error = uiState.joinError || '';

    const activeGroups = db.groups.map((grp) => {
      const org = DB.getOrganization(grp.organization_id);
      const coursesCount = db.group_courses.filter((gc) => gc.group_id === grp.id).length;
      return { grp, org, coursesCount };
    });

    return `
      <main id="main-content" class="nav-offset">
        <section class="page-head">
          <div class="eg-wrap">
            <nav class="breadcrumb" aria-label="Ścieżka nawigacji">
              <a href="${routeHref('/')}" data-nav="/">Strona główna</a>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Dołącz kodem grupy</span>
            </nav>
            <h1 class="page-head__title">Dołącz do grupy szkoleniowej</h1>
            <p class="page-head__lead">
              Wpisz swoje dane oraz kod otrzymany od administratora firmy. Konto zostanie automatycznie utworzone w odpowiedniej organizacji i powiązane z przypisanymi szkoleniami.
            </p>
          </div>
        </section>

        <section class="portal-body">
          <div class="eg-wrap auth-grid">
            <div class="auth-card">
              <h2 class="portal-h2">Rejestracja uczestnika</h2>
              <p class="portal-sub">Po zatwierdzeniu formularza zostaniesz od razu przeniesiony do panelu z przypisanymi kursami.</p>

              ${error ? `<div class="inline-alert inline-alert--err" role="alert">${escapeHtml(error)}</div>` : ''}

              <form id="join-form" class="form-stack" novalidate>
                <div class="field">
                  <label for="join-name">Imię i nazwisko</label>
                  <input
                    id="join-name"
                    name="full_name"
                    type="text"
                    class="input"
                    required
                    placeholder="np. Jan Kowalski"
                    value="${escapeHtml(uiState.joinName || '')}"
                  />
                </div>

                <div class="field">
                  <label for="join-email">Służbowy adres e-mail</label>
                  <input
                    id="join-email"
                    name="email"
                    type="email"
                    class="input"
                    required
                    placeholder="jan.kowalski@albalogistics.pl"
                    value="${escapeHtml(uiState.joinEmail || '')}"
                  />
                </div>

                <div class="field">
                  <label for="join-code">Kod grupy (join_code)</label>
                  <input
                    id="join-code"
                    name="join_code"
                    type="text"
                    class="input tabular"
                    required
                    placeholder="np. ALBA-BIURO-2026"
                    value="${escapeHtml(uiState.joinCode || '')}"
                  />
                </div>

                <div class="field-row">
                  <div class="field">
                    <label for="join-password">Hasło (min. 8 znaków)</label>
                    <input
                      id="join-password"
                      name="password"
                      type="password"
                      class="input"
                      required
                      minlength="8"
                      autocomplete="new-password"
                      placeholder="Minimum 8 znaków"
                    />
                  </div>
                  <div class="field">
                    <label for="join-password-confirm">Powtórz hasło</label>
                    <input
                      id="join-password-confirm"
                      name="password_confirm"
                      type="password"
                      class="input"
                      required
                      minlength="8"
                      autocomplete="new-password"
                      placeholder="Powtórz hasło"
                    />
                  </div>
                </div>

                <div class="form-actions">
                  <button type="submit" class="eg-btn eg-btn-light-p">
                    <span>Utwórz konto i dołącz</span>
                    ${Icons.arrowRight(15)}
                  </button>
                  <a href="${routeHref('/login')}" class="eg-det" data-nav="/login">
                    <span>Masz już konto? Zaloguj się</span>
                    ${Icons.arrowRight(14)}
                  </a>
                </div>
              </form>
            </div>

            <div>
              <h2 class="portal-h2">Dostępne kody grup (środowisko demo)</h2>
              <p class="portal-sub">Możesz kliknąć kod grupy, aby automatycznie wstawić go do formularza obok.</p>

              <div class="clean-list">
                ${activeGroups
                  .map(
                    ({ grp, org, coursesCount }) => `
                  <div class="clean-row">
                    <div>
                      <div class="clean-row__meta tabular">${escapeHtml(org ? org.name : '—')} · ${coursesCount} przypisane kursy</div>
                      <div class="clean-row__title">${escapeHtml(grp.name)}</div>
                      <p class="clean-row__desc tabular">Kod dołączania: <strong>${escapeHtml(grp.join_code)}</strong></p>
                    </div>
                    <div class="clean-row__actions">
                      <button type="button" class="eg-btn eg-btn-light-s" data-fill-join-code="${escapeHtml(grp.join_code)}">
                        <span>Użyj kodu</span>
                      </button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </section>
      </main>
    `;
  }

  window.EuronetApp.Views.auth = { renderLogin, renderJoin };
})();
