/* ==========================================================================
   View: /profil — Profile Editing (Full Name, Read-Only Email) & Password Change
   Available to all authenticated roles (USER, ORG_ADMIN, SUPER_ADMIN)
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};
  window.EuronetApp.Views = window.EuronetApp.Views || {};

  function render({ escapeHtml, routeHref, currentUser, profileState }) {
    const { DB, Icons } = window.EuronetApp;

    if (!currentUser) {
      return `
        <main id="main-content" class="nav-offset">
          <section class="page-head">
            <div class="eg-wrap">
              <h1 class="page-head__title">Ustawienia profilu wymagają zalogowania</h1>
              <p class="page-head__lead">Zaloguj się, aby zaktualizować swoje dane lub zmienić hasło.</p>
            </div>
          </section>
          <section class="portal-body">
            <div class="eg-wrap">
              <a href="${routeHref('/login')}" class="eg-btn eg-btn-light-p" data-nav="/login">
                <span>Przejdź do logowania</span>
                ${Icons.arrowRight(15)}
              </a>
            </div>
          </section>
        </main>
      `;
    }

    const org = DB.getOrganization(currentUser.organization_id);
    const groups = DB.getUserGroups(currentUser.id);
    const groupsLabel = groups.map((g) => g.name).join(', ') || 'Brak przypisanej grupy';

    return `
      <main id="main-content" class="nav-offset">
        <section class="page-head">
          <div class="eg-wrap page-head__split">
            <div>
              <nav class="breadcrumb" aria-label="Ścieżka nawigacji">
                <a href="${routeHref('/')}" data-nav="/">Strona główna</a>
                <span aria-hidden="true">/</span>
                <a href="${routeHref('/panel')}" data-nav="/panel">Panel uczestnika</a>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Profil</span>
              </nav>
              <h1 class="page-head__title">Profil i bezpieczeństwo konta</h1>
              <p class="page-head__lead tabular">
                ${escapeHtml(org ? org.name : '—')} · Rola: ${escapeHtml(currentUser.role)} · Grupa: ${escapeHtml(groupsLabel)}
              </p>
            </div>

            <div class="page-head__actions">
              <a href="${routeHref('/panel')}" class="eg-btn eg-btn-light-s" data-nav="/panel">
                ${Icons.arrowLeft(14)}
                <span>Wróć do panelu</span>
              </a>
              <button type="button" class="eg-btn eg-btn-light-s" data-logout>
                ${Icons.logOut(15)}
                <span>Wyloguj się</span>
              </button>
            </div>
          </div>
        </section>

        <section class="portal-body">
          <div class="eg-wrap auth-grid">
            <div class="auth-card">
              <h2 class="portal-h2">Dane profilu</h2>
              <p class="portal-sub">
                Zaktualizowane imię i nazwisko będzie widoczne w panelu oraz na nowo wydawanych certyfikatach PDF.
              </p>

              ${
                profileState.profileNotice
                  ? `<div class="inline-alert inline-alert--${profileState.profileNotice.type}" role="status">${escapeHtml(profileState.profileNotice.text)}</div>`
                  : ''
              }

              <form id="profile-form" class="form-stack" novalidate>
                <div class="field">
                  <label for="profile-fullname">Imię i nazwisko</label>
                  <input
                    id="profile-fullname"
                    name="full_name"
                    type="text"
                    class="input"
                    required
                    minlength="3"
                    value="${escapeHtml(currentUser.full_name)}"
                  />
                </div>

                <div class="field">
                  <label for="profile-email">Służbowy adres e-mail (tylko do odczytu)</label>
                  <input
                    id="profile-email"
                    type="email"
                    class="input"
                    readonly
                    value="${escapeHtml(currentUser.email)}"
                  />
                </div>

                <div>
                  <button type="submit" class="eg-btn eg-btn-light-p">
                    ${Icons.check(15)}
                    <span>Zapisz zmiany</span>
                  </button>
                </div>
              </form>
            </div>

            <div class="auth-card">
              <h2 class="portal-h2">Zmiana hasła</h2>
              <p class="portal-sub">
                Hasło jest przechowywane wyłącznie w postaci skrótu kryptograficznego z indywidualną solą (PBKDF2-SHA256).
              </p>

              ${
                profileState.passwordNotice
                  ? `<div class="inline-alert inline-alert--${profileState.passwordNotice.type}" role="status">${escapeHtml(profileState.passwordNotice.text)}</div>`
                  : ''
              }

              <form id="password-form" class="form-stack" novalidate>
                <div class="field">
                  <label for="cur-password">Obecne hasło</label>
                  <input
                    id="cur-password"
                    name="current_password"
                    type="password"
                    class="input"
                    required
                    autocomplete="current-password"
                    placeholder="Wpisz obecne hasło"
                  />
                </div>

                <div class="field">
                  <label for="new-password">Nowe hasło (minimum 8 znaków)</label>
                  <input
                    id="new-password"
                    name="new_password"
                    type="password"
                    class="input"
                    required
                    minlength="8"
                    autocomplete="new-password"
                    placeholder="Minimum 8 znaków"
                  />
                </div>

                <div class="field">
                  <label for="confirm-password">Powtórz nowe hasło</label>
                  <input
                    id="confirm-password"
                    name="confirm_password"
                    type="password"
                    class="input"
                    required
                    minlength="8"
                    autocomplete="new-password"
                    placeholder="Wpisz ponownie nowe hasło"
                  />
                </div>

                <div>
                  <button type="submit" class="eg-btn eg-btn-light-p">
                    ${Icons.check(15)}
                    <span>Zmień hasło</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
      </main>
    `;
  }

  window.EuronetApp.Views.profile = { render };
})();
