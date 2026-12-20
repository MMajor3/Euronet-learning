/* ==========================================================================
   Euronet Group E-Learning Platform — Unified SPA Router, Motion & Controllers
   Routes: /, /login, /dolacz, /panel, /kurs/[slug], /admin
   ========================================================================== */

(function () {
  const { Icons, DB, PDF, Media, Desk3D, Views } = window.EuronetApp;
  const isFileProtocol = window.location.protocol === 'file:';

  const prefersReducedMotion = () =>
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  let homeMotionCleanups = [];
  let navTransitionToken = 0;
  let navTransitionTimer = null;
  let deskCompleteTimer = null;
  let courseSwapTimer = null;
  let mfaAnimTimer = null;
  let courseSwapToken = 0;
  let shellMounted = false;

  const state = {
    route: '/',
    courseSlug: null,
    mobileMenuOpen: false,
    auth: {
      authError: '',
      joinError: '',
      loginEmail: '',
      joinName: '',
      joinEmail: '',
      joinCode: '',
    },
    course: {
      slug: null,
      mode: 'read', // 'read' | 'phishing' | 'desk' | 'exam' | 'result'
      activeSectionId: null,
      sidebarOpen: false,
      examSession: null,
      examError: '',
      lastResult: null,
      phishing: {
        step: 'intro', // 'intro' | 'inbox' | 'summary'
        selectedMailId: 'mail-1',
        decisions: {}, // { [mailId]: 'safe' | 'phishing' }
      },
      desk: {
        step: 'intro', // 'intro' | 'scene' | 'failed' | 'summary'
        checkedIds: [],
        activeItemId: null,
        failedItemId: null,
        failedFoundCount: 0,
      },
      classification: {
        step: 'intro', // 'intro' | 'sort' | 'result'
        assignments: {}, // { [docId]: 'jawne' | 'wewnetrzne' | 'poufne' }
        selectedDocId: null,
      },
      incident: Views.incident ? Views.incident.createDefaultState() : { step: 'act-1', finalized: false },
      passwords: Views.passwords ? Views.passwords.createDefaultState() : { step: 'theory', finalized: false },
    },
    admin: {
      tab: 'orgs', // 'orgs' | 'courses' | 'questions' | 'reports'
      reportOrgId: 'ALL',
      reportGroupId: 'ALL',
      reportQuery: '',
      selectedCourseId: 'crs-iso-27001',
      mediaCourseId: 'crs-iso-27001',
      mediaDraftType: null,
      copiedCode: null,
      importRaw: '',
      importPreview: null,
      notice: null,
    },
    profile: {
      profileNotice: null,
      passwordNotice: null,
    },
  };

  /* ========================================================================
     Theme Management (Light / Corporate Dark Mode + localStorage + OS pref)
     ======================================================================== */

  function getActiveTheme() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') return attr;
    try {
      const saved = window.localStorage.getItem('euronet_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage errors
    }
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function setTheme(theme) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', normalized);
    try {
      window.localStorage.setItem('euronet_theme', normalized);
    } catch {
      // Ignore storage errors
    }
    updateHeaderInPlace();
  }

  function cleanupHomeMotion() {
    homeMotionCleanups.forEach((fn) => {
      try { fn(); } catch { /* ignore */ }
    });
    homeMotionCleanups = [];
  }

  /* ========================================================================
     Route Parsing & Smooth Transitions
     ======================================================================== */

  function parseRoute(rawPath) {
    const clean = String(rawPath || '/').replace(/\/+$/, '') || '/';
    if (clean === '/' || clean === '/index.html') return { route: '/', slug: null };
    if (clean === '/login') return { route: '/login', slug: null };
    if (clean === '/dolacz') return { route: '/dolacz', slug: null };
    if (clean === '/panel') return { route: '/panel', slug: null };
    if (clean === '/profil') return { route: '/profil', slug: null };
    if (clean === '/admin') return { route: '/admin', slug: null };
    if (clean === '/szkolenia') return { route: '/panel', slug: null };
    if (clean.startsWith('/kurs/')) {
      return { route: '/kurs', slug: decodeURIComponent(clean.slice('/kurs/'.length)) };
    }
    if (clean.startsWith('/szkolenie/')) {
      return { route: '/kurs', slug: 'podstawy-bezpieczenstwa-informacji-iso27001' };
    }
    return { route: '/', slug: null };
  }

  function getCurrentParsedRoute() {
    if (isFileProtocol) {
      return parseRoute(window.location.hash.replace(/^#/, '') || '/');
    }
    return parseRoute(window.location.pathname);
  }

  function routeHref(path) {
    return isFileProtocol ? `#${path}` : path;
  }

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function prepareCourseRoute(slug, { openExam = false } = {}) {
    const course = DB.getCourseBySlug(slug);
    const user = DB.getCurrentUser();
    if (course && user) {
      DB.markCourseStarted(user.id, course.id);
    }

    if (state.course.slug !== slug) {
      const isWorkshop = course && course.course_format === 'WORKSHOP';
      const savedPhishing = course ? DB.getPhishingProgress(user?.id, course.id) : null;
      const savedDesk = course ? DB.getDeskProgress(user?.id, course.id) : null;
      const savedClass = course ? DB.getClassificationProgress(user?.id, course.id) : null;
      const savedInc = course ? DB.getIncidentProgress(user?.id, course.id) : null;
      const savedPwd = course ? DB.getPasswordsProgress(user?.id, course.id) : null;
      const initialWorkshopMode = !isWorkshop
        ? 'read'
        : !savedPhishing?.completed
          ? 'phishing'
          : !savedDesk?.completed
            ? 'desk'
            : !savedClass?.completed
              ? 'classification'
              : !savedInc?.completed
                ? 'incident'
                : !savedPwd?.completed
                  ? 'passwords'
                  : 'phishing';

      const defaultInc = Views.incident ? Views.incident.createDefaultState() : { step: 'act-1', finalized: false };
      if (savedInc?.completed) {
        defaultInc.step = 'finale';
        defaultInc.finalized = true;
        if (defaultInc.acts) {
          ['act-1', 'act-2', 'act-3'].forEach((k) => {
            defaultInc.acts[k].solved = true;
          });
        }
      }

      const defaultPwd = Views.passwords ? Views.passwords.createDefaultState() : { step: 'theory', finalized: false };
      if (savedPwd?.completed) {
        defaultPwd.step = 'quiz';
        defaultPwd.finalized = true;
        if (defaultPwd.answers) {
          defaultPwd.answers['q-len'] = { selectedId: 'len-12', solved: true };
          defaultPwd.answers['q-mfa'] = { selectedId: 'mfa-real', solved: true };
        }
      }

      state.course = {
        slug,
        mode: initialWorkshopMode,
        activeSectionId: course?.content_json[0]?.id || null,
        sidebarOpen: false,
        examSession: null,
        examError: '',
        lastResult: null,
        phishing: {
          step: savedPhishing?.completed ? 'summary' : 'intro',
          selectedMailId: 'mail-1',
          decisions: savedPhishing?.decisions ? { ...savedPhishing.decisions } : {},
        },
        desk: {
          step: savedDesk?.completed ? 'summary' : 'intro',
          checkedIds: Array.isArray(savedDesk?.checkedIds) ? savedDesk.checkedIds.slice() : [],
          activeItemId: null,
          failedItemId: null,
          failedFoundCount: 0,
        },
        classification: {
          step: savedClass?.completed ? 'result' : 'intro',
          assignments: savedClass?.assignments ? { ...savedClass.assignments } : {},
          selectedDocId: null,
        },
        incident: defaultInc,
        passwords: defaultPwd,
      };
    }

    if (openExam && course && course.course_format !== 'WORKSHOP') {
      state.course.mode = 'exam';
      state.course.examError = '';
      state.course.lastResult = null;
      state.course.examSession = DB.drawExam(course.id);
    }
  }

  function navigate(path, { openExam = false } = {}) {
    const parsed = parseRoute(path);
    const targetPath = parsed.route === '/kurs' ? `/kurs/${parsed.slug}` : parsed.route;
    const isSame = parsed.route === state.route && parsed.slug === state.courseSlug;

    state.mobileMenuOpen = false;
    state.auth.authError = '';
    state.auth.joinError = '';
    state.admin.notice = null;
    state.profile.profileNotice = null;
    state.profile.passwordNotice = null;

    if (isFileProtocol) {
      const nextHash = `#${targetPath}`;
      if (window.location.hash !== nextHash) window.location.hash = nextHash;
    } else if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }

    if (parsed.route === '/kurs') {
      prepareCourseRoute(parsed.slug, { openExam });
    }

    if (isSame) {
      render();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }

    transitionToParsed(parsed);
  }

  function transitionToParsed(parsed) {
    navTransitionToken += 1;
    const token = navTransitionToken;
    if (navTransitionTimer !== null) {
      window.clearTimeout(navTransitionTimer);
      navTransitionTimer = null;
    }

    const viewEl = document.getElementById('app-view');
    const footerEl = document.getElementById('app-footer');

    if (!viewEl || prefersReducedMotion()) {
      state.route = parsed.route;
      state.courseSlug = parsed.slug;
      render();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    state.route = parsed.route;
    state.courseSlug = parsed.slug;
    updateHeaderInPlace();

    viewEl.classList.remove('is-entering');
    viewEl.classList.add('is-leaving');
    if (footerEl) footerEl.classList.add('is-leaving');

    navTransitionTimer = window.setTimeout(() => {
      if (token !== navTransitionToken) return;
      navTransitionTimer = null;

      renderViewContent({ animateEnter: true });
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, 150);
  }

  /* ========================================================================
     Persistent Header & Footer
     ======================================================================== */

  function syncNavScrollClass() {
    const nav = document.getElementById('egNav');
    if (!nav) return;
    if (window.scrollY > 30) nav.classList.add('eg-scrolled');
    else nav.classList.remove('eg-scrolled');
  }

  function renderBrandMark() {
    return `
      <span class="brand__wordmark">
        <strong>euro</strong><span>net</span>
        <span class="brand__glyph" aria-hidden="true">
          <svg width="9" height="9" viewBox="0 0 10 10" fill="none">
            <rect x="2" y="2" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.6"/>
            <circle cx="5" cy="5" r="1.2" fill="currentColor"/>
          </svg>
        </span>
      </span>
    `;
  }

  function renderHeaderInner() {
    const user = DB.getCurrentUser();
    const isAdmin = user && (user.role === 'ORG_ADMIN' || user.role === 'SUPER_ADMIN');
    const isCourse = state.route === '/kurs';
    const theme = getActiveTheme();
    const isDark = theme === 'dark';

    return `
      <div class="eg-wrap eg-nav-in">
        <a href="${routeHref('/')}" class="brand" data-nav="/" aria-label="euronet — Platforma szkoleniowa">
          ${renderBrandMark()}
          <span class="brand__portal">Platforma szkoleniowa</span>
        </a>

        <nav class="eg-menu" aria-label="Nawigacja główna">
          <a href="${routeHref('/')}" data-nav="/" class="${state.route === '/' ? 'eg-act' : ''}" ${state.route === '/' ? 'aria-current="page"' : ''}>
            Strona główna
          </a>
          <a href="${routeHref('/panel')}" data-nav="/panel" class="${state.route === '/panel' || isCourse ? 'eg-act' : ''}" ${state.route === '/panel' ? 'aria-current="page"' : ''}>
            Moje szkolenia
          </a>
          <a href="${routeHref('/dolacz')}" data-nav="/dolacz" class="${state.route === '/dolacz' ? 'eg-act' : ''}" ${state.route === '/dolacz' ? 'aria-current="page"' : ''}>
            Dołącz kodem
          </a>
          ${
            user
              ? `<a href="${routeHref('/profil')}" data-nav="/profil" class="${state.route === '/profil' ? 'eg-act' : ''}" ${state.route === '/profil' ? 'aria-current="page"' : ''}>
                  Profil
                </a>`
              : ''
          }
          ${
            isAdmin
              ? `<a href="${routeHref('/admin')}" data-nav="/admin" class="${state.route === '/admin' ? 'eg-act' : ''}" ${state.route === '/admin' ? 'aria-current="page"' : ''}>
                  Administracja
                </a>`
              : ''
          }
        </nav>

        <div class="nav-actions-right">
          <button
            type="button"
            class="theme-toggle-btn"
            data-toggle-theme
            aria-label="${isDark ? 'Przełącz na tryb jasny' : 'Przełącz na tryb ciemny'}"
            aria-pressed="${isDark}"
            title="${isDark ? 'Tryb jasny' : 'Tryb ciemny'}"
          >
            ${isDark ? Icons.sun(16) : Icons.moon(16)}
          </button>

          ${
            user
              ? `<a href="${routeHref(isAdmin ? '/admin' : '/panel')}" class="eg-btn eg-btn-p eg-btn-p--nav header-cta" data-nav="${isAdmin ? '/admin' : '/panel'}">
                  <span>${escapeHtml(user.full_name.split(' ')[0])} · ${isAdmin ? 'Admin' : 'Panel'}</span>
                  ${Icons.arrowRight(14)}
                </a>`
              : `<a href="${routeHref('/login')}" class="eg-btn eg-btn-p eg-btn-p--nav header-cta" data-nav="/login">
                  <span>Zaloguj się</span>
                  ${Icons.arrowRight(14)}
                </a>`
          }

          <button
            type="button"
            class="mobile-menu-btn"
            aria-label="${state.mobileMenuOpen ? 'Zamknij menu' : 'Otwórz menu'}"
            aria-expanded="${state.mobileMenuOpen}"
            aria-controls="mobile-nav-drawer"
            data-toggle-mobile-menu
          >
            ${state.mobileMenuOpen ? Icons.x(19) : Icons.menu(19)}
          </button>
        </div>
      </div>

      <div id="mobile-nav-drawer" class="mobile-nav-drawer ${state.mobileMenuOpen ? 'is-open' : ''}">
        <nav class="mobile-nav-list" aria-label="Nawigacja mobilna">
          <a href="${routeHref('/')}" data-nav="/" class="${state.route === '/' ? 'eg-act' : ''}">Strona główna</a>
          <a href="${routeHref('/panel')}" data-nav="/panel" class="${state.route === '/panel' ? 'eg-act' : ''}">Moje szkolenia</a>
          <a href="${routeHref('/dolacz')}" data-nav="/dolacz" class="${state.route === '/dolacz' ? 'eg-act' : ''}">Dołącz kodem grupy</a>
          ${user ? `<a href="${routeHref('/profil')}" data-nav="/profil" class="${state.route === '/profil' ? 'eg-act' : ''}">Profil i zmiana hasła</a>` : ''}
          ${isAdmin ? `<a href="${routeHref('/admin')}" data-nav="/admin" class="${state.route === '/admin' ? 'eg-act' : ''}">Panel administracyjny</a>` : ''}
          ${
            user
              ? `<a href="${routeHref('/')}" data-logout>Wyloguj (${escapeHtml(user.full_name)})</a>`
              : `<a href="${routeHref('/login')}" data-nav="/login" class="${state.route === '/login' ? 'eg-act' : ''}">Zaloguj się</a>`
          }
        </nav>
      </div>
    `;
  }

  function renderFooter() {
    return `
      <footer class="eg-foot">
        <div class="eg-wrap--foot">
          <div class="eg-foot-grid">
            <div>
              <a href="${routeHref('/')}" class="brand" data-nav="/">
                ${renderBrandMark()}
              </a>
              <p class="eg-foot-desc">
                Platforma szkoleniowa IT i cyberbezpieczeństwa (SZBI, ISO/IEC 27001, NIS2, Security Awareness)
                przygotowana przez zespół Euronet Group (euronet.net.pl) dla firm i ich pracowników.
              </p>
            </div>

            <div>
              <h6>Platforma</h6>
              <ul>
                <li><a href="${routeHref('/')}" data-nav="/">Strona główna</a></li>
                <li><a href="${routeHref('/panel')}" data-nav="/panel">Panel uczestnika</a></li>
                <li><a href="${routeHref('/dolacz')}" data-nav="/dolacz">Dołącz kodem grupy</a></li>
                <li><a href="${routeHref('/admin')}" data-nav="/admin">Panel administracyjny</a></li>
              </ul>
            </div>

            <div>
              <h6>Szkolenia</h6>
              <ul>
                <li><a href="${routeHref('/kurs/podstawy-bezpieczenstwa-informacji-iso27001')}" data-nav="/kurs/podstawy-bezpieczenstwa-informacji-iso27001">Podstawy Bezpieczeństwa Informacji (ISO 27001)</a></li>
                <li><a href="${routeHref('/kurs/nis2-i-reagowanie-na-incydenty')}" data-nav="/kurs/nis2-i-reagowanie-na-incydenty">NIS2 i reagowanie na incydenty</a></li>
              </ul>
            </div>

            <div>
              <h6>Kontakt · Euronet Group</h6>
              <ul>
                <li><a href="https://euronet.net.pl" target="_blank" rel="noopener noreferrer">euronet.net.pl</a></li>
                <li><span>+48 44 744 16 16</span></li>
                <li><span>Radomsko · Bełchatów · Piotrków · Częstochowa</span></li>
              </ul>
            </div>
          </div>

          <div class="eg-foot-b">
            <span>© 2026 Euronet Group · Wszelkie prawa zastrzeżone</span>
            <div class="eg-foot-doc">
              <a href="${routeHref('/login')}" data-nav="/login">Logowanie</a>
              <a href="${routeHref('/dolacz')}" data-nav="/dolacz">Rejestracja kodem</a>
            </div>
          </div>
        </div>
      </footer>
    `;
  }

  /* ========================================================================
     Home Page Motion Engine (Exact euronet.net.pl eg.js port)
     ======================================================================== */

  function animateCounter(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target) || prefersReducedMotion()) {
      el.textContent = String(target);
      return;
    }
    const duration = 1400;
    const start = performance.now();
    function step(ts) {
      const p = Math.min((ts - start) / duration, 1);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function initHomeCanvas() {
    const cv = document.getElementById('egNet');
    if (!cv || prefersReducedMotion() || typeof cv.getContext !== 'function') return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let pts = [];
    let run = true;
    let rafId = null;

    function resize() {
      const rect = cv.getBoundingClientRect();
      W = rect.width || window.innerWidth;
      H = rect.height || 680;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.floor(W * dpr);
      cv.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const n = Math.min(90, Math.max(24, Math.round((W * H) / 16000)));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
      }));
    }

    function draw() {
      if (!run) {
        rafId = null;
        return;
      }
      ctx.clearRect(0, 0, W, H);

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;

        ctx.fillStyle = 'rgba(140, 215, 250, 0.55)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.1, 0, Math.PI * 2);
        ctx.fill();

        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d = dx * dx + dy * dy;
          if (d < 17000) {
            ctx.strokeStyle = `rgba(79, 195, 247, ${(0.16 * (1 - d / 17000)).toFixed(3)})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }

      rafId = requestAnimationFrame(draw);
    }

    resize();
    draw();
    window.addEventListener('resize', resize);

    let cvObs = null;
    if (typeof IntersectionObserver !== 'undefined') {
      cvObs = new IntersectionObserver((entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        run = visible;
        if (run && rafId === null) draw();
      });
      cvObs.observe(cv);
    }

    homeMotionCleanups.push(() => {
      run = false;
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (cvObs) cvObs.disconnect();
    });
  }

  function initHeroChecklistCycle() {
    const cc = document.getElementById('egCC');
    const ring = document.getElementById('egRing');
    const list = document.getElementById('egList');
    if (!cc || !ring || !list) return;

    const items = Array.from(list.querySelectorAll('.eg-cc__item'));
    if (!items.length) return;

    const circumference = 138.2;
    const setRingStep = (idx) => {
      ring.style.strokeDashoffset = String((circumference * (1 - (idx + 1) / items.length)).toFixed(1));
    };

    setRingStep(0);
    if (prefersReducedMotion()) return;

    let activeIdx = 0;
    let hovered = false;
    let intervalId = null;

    const onEnter = () => {
      hovered = true;
      items.forEach((it) => it.classList.remove('eg-ok'));
    };
    const onLeave = () => {
      hovered = false;
      items.forEach((it, idx) => it.classList.toggle('eg-ok', idx === activeIdx));
      setRingStep(activeIdx);
    };

    cc.addEventListener('mouseenter', onEnter);
    cc.addEventListener('mouseleave', onLeave);

    const startTimeout = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        if (hovered) return;
        activeIdx = (activeIdx + 1) % items.length;
        items.forEach((it, idx) => it.classList.toggle('eg-ok', idx === activeIdx));
        setRingStep(activeIdx);
      }, 2200);
    }, 900);

    homeMotionCleanups.push(() => {
      window.clearTimeout(startTimeout);
      if (intervalId !== null) window.clearInterval(intervalId);
      cc.removeEventListener('mouseenter', onEnter);
      cc.removeEventListener('mouseleave', onLeave);
    });
  }

  function initScrollReveals() {
    const els = Array.from(document.querySelectorAll('.eg-reveal'));
    if (!els.length) return;

    const revealElement = (el) => {
      el.classList.add('eg-in');
      el.querySelectorAll('[data-count]').forEach(animateCounter);
      el.querySelectorAll('[data-bar-width]').forEach((bar) => {
        bar.style.width = `${bar.getAttribute('data-bar-width')}%`;
      });
    };

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      els.forEach(revealElement);
      return;
    }

    els.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 4) * 80}ms`;
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealElement(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    els.forEach((el) => io.observe(el));
    homeMotionCleanups.push(() => io.disconnect());
  }

  /* ========================================================================
     Render Pipeline
     ======================================================================== */

  function ensureShellMounted() {
    const app = document.getElementById('app');
    if (!app) return;
    if (!shellMounted || !document.getElementById('app-view')) {
      app.innerHTML = `
        <header id="egNav" class="eg-nav"></header>
        <div id="app-view" class="app-view"></div>
        <div id="app-footer" class="app-footer-slot"></div>
      `;
      shellMounted = true;
    }
  }

  function updateHeaderInPlace() {
    const nav = document.getElementById('egNav');
    if (!nav) return;
    nav.classList.toggle('eg-nav--solid', state.route !== '/');
    nav.innerHTML = renderHeaderInner();
    syncNavScrollClass();
  }

  function updateDocumentTitle() {
    if (state.route === '/login') document.title = 'Logowanie — Euronet Group';
    else if (state.route === '/dolacz') document.title = 'Dołącz kodem grupy — Euronet Group';
    else if (state.route === '/panel') document.title = 'Panel uczestnika — Euronet Group';
    else if (state.route === '/profil') document.title = 'Profil i zmiana hasła — Euronet Group';
    else if (state.route === '/admin') document.title = 'Panel administracyjny — Euronet Group';
    else if (state.route === '/kurs') {
      const c = DB.getCourseBySlug(state.courseSlug);
      document.title = c ? `${c.title} — Euronet Group` : 'Szkolenie — Euronet Group';
    } else {
      document.title = 'Euronet Group — Platforma szkoleniowa IT i Cyberbezpieczeństwa';
    }
  }

  function renderViewContent({ animateEnter = false } = {}) {
    cleanupHomeMotion();
    if (deskCompleteTimer !== null) {
      window.clearTimeout(deskCompleteTimer);
      deskCompleteTimer = null;
    }
    if (courseSwapTimer !== null) {
      window.clearTimeout(courseSwapTimer);
      courseSwapTimer = null;
    }
    if (mfaAnimTimer !== null) {
      window.clearTimeout(mfaAnimTimer);
      mfaAnimTimer = null;
    }
    if (Media) Media.destroyActivePlayer();
    if (Desk3D) Desk3D.unmount();
    updateDocumentTitle();
    ensureShellMounted();
    updateHeaderInPlace();

    const currentUser = DB.getCurrentUser();
    const ctx = {
      escapeHtml,
      routeHref,
      prefersReducedMotion,
      currentUser,
      uiState: state.auth,
      courseSlug: state.courseSlug,
      courseState: state.course,
      adminState: state.admin,
      profileState: state.profile,
    };

    let viewHtml = '';
    if (state.route === '/login') viewHtml = Views.auth.renderLogin(ctx);
    else if (state.route === '/dolacz') viewHtml = Views.auth.renderJoin(ctx);
    else if (state.route === '/panel') viewHtml = Views.panel.render(ctx);
    else if (state.route === '/profil') viewHtml = Views.profile.render(ctx);
    else if (state.route === '/kurs') viewHtml = Views.course.render(ctx);
    else if (state.route === '/admin') viewHtml = Views.admin.render(ctx);
    else viewHtml = Views.home.render(ctx);

    const viewEl = document.getElementById('app-view');
    const footerEl = document.getElementById('app-footer');

    if (viewEl) {
      viewEl.classList.remove('is-leaving');
      if (animateEnter && !prefersReducedMotion()) {
        viewEl.classList.add('is-entering');
      }
      viewEl.innerHTML = viewHtml;

      if (animateEnter && !prefersReducedMotion()) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            viewEl.classList.remove('is-entering');
          });
        });
      }
    }

    if (footerEl) {
      footerEl.innerHTML = state.route !== '/kurs' ? renderFooter() : '';
      footerEl.classList.remove('is-leaving');
    }

    syncNavScrollClass();

    if (state.route === '/') {
      initHomeCanvas();
      initHeroChecklistCycle();
      initScrollReveals();
    } else if (state.route === '/kurs' && state.course.mode === 'read' && Media) {
      Media.attachCoursePlayer();
    } else if (state.route === '/kurs' && state.course.mode === 'desk' && state.course.desk.step === 'scene') {
      mountDesk3DIfPresent();
    } else if (
      state.route === '/kurs' &&
      state.course.mode === 'passwords' &&
      state.course.passwords.step === 'mfa-demo' &&
      (state.course.passwords.mfaDemo?.phase === 'leaked' ||
        state.course.passwords.mfaDemo?.phase === 'typing')
    ) {
      scheduleMfaDemoAdvance();
    }
  }

  function scheduleMfaDemoAdvance() {
    if (mfaAnimTimer !== null) {
      window.clearTimeout(mfaAnimTimer);
      mfaAnimTimer = null;
    }
    const demo = state.course.passwords.mfaDemo;
    if (!demo) return;
    const isLeakPhase = demo.phase === 'leaked';
    const delay = prefersReducedMotion() ? 100 : isLeakPhase ? 2200 : 2300;
    mfaAnimTimer = window.setTimeout(() => {
      mfaAnimTimer = null;
      if (
        state.route !== '/kurs' ||
        state.course.mode !== 'passwords' ||
        state.course.passwords.step !== 'mfa-demo'
      ) {
        return;
      }
      const cur = state.course.passwords.mfaDemo;
      if (!cur) return;
      if (cur.phase === 'leaked') {
        cur.phase = 'typing';
        render();
      } else if (cur.phase === 'typing') {
        cur.phase = cur.mode === 'with-mfa' ? 'waiting-mfa' : 'breached';
        render();
      }
    }, delay);
  }

  function selectDeskItem(itemId) {
    if (!Views.desk || !itemId || deskCompleteTimer !== null) return;
    const items = Views.desk.DESK_ITEMS;
    const totalMistakes = Views.desk.TOTAL_MISTAKES;
    const clickedItem = items.find((it) => it.id === itemId);
    if (!clickedItem) return;

    const course = DB.getCourseBySlug(state.courseSlug);
    const user = DB.getCurrentUser();

    // Clicking a SAFE item fails the attempt -> reset progress and fade smoothly to error screen
    if (!clickedItem.isMistake) {
      const prevSet = new Set(state.course.desk.checkedIds);
      const prevFound = items.filter((it) => it.isMistake && prevSet.has(it.id)).length;
      if (course) DB.resetDeskProgress(user?.id, course.id);
      transitionCourseContent(() => {
        state.course.desk = {
          step: 'failed',
          checkedIds: [],
          activeItemId: null,
          failedItemId: clickedItem.id,
          failedFoundCount: prevFound,
        };
      });
      return;
    }

    if (!state.course.desk.checkedIds.includes(itemId)) {
      state.course.desk.checkedIds.push(itemId);
    }
    state.course.desk.activeItemId = itemId;

    const checkedSet = new Set(state.course.desk.checkedIds);
    const foundMistakes = items.filter((it) => it.isMistake && checkedSet.has(it.id)).length;
    const allMistakesFound = foundMistakes === totalMistakes;
    const progressPct = Math.round((foundMistakes / totalMistakes) * 100);
    const activeItem = clickedItem;

    if (course) {
      DB.saveDeskProgress(user?.id, course.id, {
        completed: allMistakesFound,
        foundMistakes,
        totalMistakes,
        checkedIds: state.course.desk.checkedIds.slice(),
      });
    }

    // Update 3D scene & DOM in-place so the WebGL canvas never reloads or resets camera
    if (Desk3D) {
      Desk3D.syncState({
        checkedIds: state.course.desk.checkedIds,
        activeItemId: itemId,
        triggerItemId: itemId,
      });
    }

    const subEl = document.getElementById('desk-progress-sub');
    if (subEl) {
      subEl.textContent = `Znaleziono ${foundMistakes} z ${totalMistakes} błędów · Uwaga: wskazanie bezpiecznego elementu resetuje próbę`;
    }
    const fillEl = document.getElementById('desk-progress-fill');
    if (fillEl) fillEl.style.width = `${progressPct}%`;
    const ratioEl = document.getElementById('desk-progress-ratio');
    if (ratioEl) ratioEl.textContent = `${foundMistakes}/${totalMistakes}`;

    const feedbackEl = document.getElementById('desk-feedback-box');
    if (feedbackEl && typeof Views.desk.renderFeedbackHtml === 'function') {
      feedbackEl.outerHTML = Views.desk.renderFeedbackHtml(activeItem, escapeHtml);
    }

    const listEl = document.getElementById('desk-alt-list');
    if (listEl) {
      listEl.querySelectorAll('[data-desk-item]').forEach((row) => {
        const rid = row.getAttribute('data-desk-item');
        const it = items.find((x) => x.id === rid);
        if (!it) return;
        const checked = checkedSet.has(rid);
        row.classList.toggle('is-active', rid === itemId);
        row.classList.toggle('is-found', checked && it.isMistake);
        row.classList.toggle('is-safe', checked && !it.isMistake);
        row.setAttribute('aria-pressed', String(checked));
        const stEl = row.querySelector('.desk-alt-row__status');
        if (stEl) {
          stEl.textContent = checked ? (it.isMistake ? '✓ Wykryto błąd' : 'Bezpieczny') : 'Sprawdź';
          stEl.classList.toggle('status-text--ok', checked && it.isMistake);
          stEl.classList.toggle('status-text--idle', !checked || !it.isMistake);
          stEl.classList.remove('status-text--err');
        }
      });
    }

    const finishBtn = document.getElementById('desk-finish-btn');
    const finishLbl = document.getElementById('desk-finish-label');
    if (finishBtn) finishBtn.disabled = !allMistakesFound;
    if (finishLbl) {
      finishLbl.textContent = allMistakesFound
        ? 'Przejdź do podsumowania (3 zasady A.7.7)'
        : `Znajdź pozostałe błędy (${totalMistakes - foundMistakes})`;
    }

    if (allMistakesFound) {
      const sideBtn = document.querySelector('#lesson-sidebar [data-open-desk]');
      if (sideBtn && !sideBtn.classList.contains('is-done')) {
        sideBtn.classList.add('is-done');
        const numSpan = sideBtn.querySelector('.sidebar-sec-num');
        if (numSpan) numSpan.innerHTML = Icons.check(13);
        const labelSpan = sideBtn.querySelector('span:last-child');
        if (labelSpan && !labelSpan.querySelector('.sidebar-sub-status')) {
          const badge = document.createElement('span');
          badge.className = 'sidebar-sub-status tabular';
          badge.textContent = `Zaliczono · ${foundMistakes}/${totalMistakes}`;
          labelSpan.appendChild(badge);
        }
      }

      // Automatically soft-fade to the Congratulations summary right after the 3D success pulse
      const delayMs = prefersReducedMotion() ? 120 : 620;
      deskCompleteTimer = window.setTimeout(() => {
        deskCompleteTimer = null;
        if (state.route === '/kurs' && state.course.mode === 'desk' && state.course.desk.step === 'scene') {
          transitionCourseContent(() => {
            state.course.desk.step = 'summary';
          });
        }
      }, delayMs);
    }
  }

  function mountDesk3DIfPresent() {
    const stageEl = document.getElementById('desk3d-stage');
    if (!stageEl || !Views.desk) return;

    const showFallback = () => {
      const canvasHost = stageEl.querySelector('[data-desk3d-canvas]');
      const hud = stageEl.querySelector('.desk3d-hud');
      const pins = stageEl.querySelector('[data-desk3d-pins]');
      const fb = stageEl.querySelector('[data-desk3d-fallback]');
      if (canvasHost) canvasHost.style.display = 'none';
      if (hud) hud.style.display = 'none';
      if (pins) pins.style.display = 'none';
      if (fb) fb.style.display = 'block';
    };

    if (!Desk3D) {
      showFallback();
      return;
    }

    const res = Desk3D.mount(stageEl, {
      items: Views.desk.DESK_ITEMS,
      checkedIds: state.course.desk.checkedIds,
      activeItemId: state.course.desk.activeItemId,
      onSelectItem: selectDeskItem,
    });
    if (!res || !res.ok) {
      showFallback();
    }
  }

  function render() {
    renderViewContent({ animateEnter: false });
  }

  function transitionCourseContent(applyNextState) {
    courseSwapToken += 1;
    const token = courseSwapToken;
    if (courseSwapTimer !== null) {
      window.clearTimeout(courseSwapTimer);
      courseSwapTimer = null;
    }
    if (mfaAnimTimer !== null) {
      window.clearTimeout(mfaAnimTimer);
      mfaAnimTimer = null;
    }

    const mainEl = document.querySelector('#main-content.lesson-content');
    if (!mainEl || prefersReducedMotion()) {
      applyNextState();
      render();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    mainEl.classList.remove('is-entering');
    mainEl.classList.add('is-leaving');

    courseSwapTimer = window.setTimeout(() => {
      if (token !== courseSwapToken) return;
      courseSwapTimer = null;

      applyNextState();
      render();
      window.scrollTo({ top: 0, behavior: 'auto' });

      const nextMain = document.querySelector('#main-content.lesson-content');
      if (nextMain) {
        nextMain.classList.add('is-entering');
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            nextMain.classList.remove('is-entering');
          });
        });
      }
    }, 220);
  }

  /* ========================================================================
     Global Event Delegation
     ======================================================================== */

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    // Navigation links
    const navEl = target.closest('[data-nav]');
    if (navEl) {
      event.preventDefault();
      navigate(navEl.getAttribute('data-nav'), {
        openExam: navEl.getAttribute('data-open-exam') === '1',
      });
      return;
    }

    // Theme toggle (Light <-> Corporate Dark Mode)
    if (target.closest('[data-toggle-theme]')) {
      setTheme(getActiveTheme() === 'dark' ? 'light' : 'dark');
      return;
    }

    // Mobile menu
    if (target.closest('[data-toggle-mobile-menu]')) {
      state.mobileMenuOpen = !state.mobileMenuOpen;
      updateHeaderInPlace();
      return;
    }

    // Logout
    if (target.closest('[data-logout]')) {
      event.preventDefault();
      DB.logout();
      navigate('/login');
      return;
    }

    // Quick test-account login
    const quickLogin = target.closest('[data-quick-login]');
    if (quickLogin) {
      const res = DB.loginAsUserId(quickLogin.getAttribute('data-quick-login'));
      if (res.ok) {
        if (res.user.role === 'ORG_ADMIN' || res.user.role === 'SUPER_ADMIN') {
          state.admin.tab = res.user.role === 'SUPER_ADMIN' ? 'orgs' : 'reports';
          navigate('/admin');
        } else {
          navigate('/panel');
        }
      }
      return;
    }

    // Fill join code shortcut on /dolacz
    const fillCode = target.closest('[data-fill-join-code]');
    if (fillCode) {
      const code = fillCode.getAttribute('data-fill-join-code');
      state.auth.joinCode = code;
      const input = document.getElementById('join-code');
      if (input) {
        input.value = code;
        input.focus();
      }
      return;
    }

    // Download PDF Certificate
    const pdfBtn = target.closest('[data-download-pdf]');
    if (pdfBtn) {
      const certId = pdfBtn.getAttribute('data-download-pdf');
      const cert = DB.getCertificateById(certId);
      if (cert) PDF.downloadCertificatePdf(cert);
      return;
    }

    // Course sidebar mobile toggle
    if (target.closest('[data-toggle-sidebar]')) {
      state.course.sidebarOpen = !state.course.sidebarOpen;
      render();
      return;
    }
    if (target.closest('[data-close-sidebar]')) {
      state.course.sidebarOpen = false;
      render();
      return;
    }

    // Course reading section jump
    const secBtn = target.closest('[data-course-section]');
    if (secBtn) {
      const secId = secBtn.getAttribute('data-course-section');
      state.course.mode = 'read';
      state.course.activeSectionId = secId;
      state.course.sidebarOpen = false;
      render();
      requestAnimationFrame(() => {
        const secEl = document.getElementById(secId);
        if (secEl) secEl.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      });
      return;
    }

    // Open Practical Phishing Lab
    const openPhishing = target.closest('[data-open-phishing]');
    if (openPhishing) {
      const courseId = openPhishing.getAttribute('data-open-phishing');
      const user = DB.getCurrentUser();
      const saved = DB.getPhishingProgress(user?.id, courseId);
      state.course.mode = 'phishing';
      state.course.sidebarOpen = false;
      state.course.phishing.decisions = saved?.decisions ? { ...saved.decisions } : { ...state.course.phishing.decisions };
      if (saved?.completed) {
        state.course.phishing.step = 'summary';
      } else if (Object.keys(state.course.phishing.decisions).length > 0) {
        state.course.phishing.step = 'inbox';
      } else {
        state.course.phishing.step = 'intro';
      }
      render();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }

    // Phishing step switch (intro / inbox / summary)
    const phishStep = target.closest('[data-phishing-step]');
    if (phishStep) {
      state.course.phishing.step = phishStep.getAttribute('data-phishing-step');
      render();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }

    // Phishing select email in inbox
    const selMail = target.closest('[data-select-mail]');
    if (selMail) {
      state.course.phishing.selectedMailId = selMail.getAttribute('data-select-mail');
      render();
      return;
    }

    // Phishing blocked link preview click (never navigates away)
    const previewLink = target.closest('[data-preview-url]');
    if (previewLink) {
      event.preventDefault();
      const barVal = document.getElementById('mail-url-bar-val');
      if (barVal) {
        barVal.textContent = `${previewLink.getAttribute('data-preview-url')}  (kliknięcie zablokowane w symulatorze)`;
      }
      return;
    }

    // Phishing decision (Bezpieczny / Phishing)
    const decisionBtn = target.closest('[data-mail-decision]');
    if (decisionBtn) {
      const mailId = decisionBtn.getAttribute('data-mail-id');
      const verdict = decisionBtn.getAttribute('data-mail-decision');
      state.course.phishing.decisions[mailId] = verdict;

      const course = DB.getCourseBySlug(state.courseSlug);
      const user = DB.getCurrentUser();
      const emails = Views.phishing.PHISHING_EMAILS;
      const evaluatedCount = emails.filter((m) => state.course.phishing.decisions[m.id] !== undefined).length;
      const correctCount = emails.filter(
        (m) =>
          state.course.phishing.decisions[m.id] !== undefined &&
          (state.course.phishing.decisions[m.id] === 'phishing') === m.isPhishing
      ).length;

      if (course) {
        DB.savePhishingProgress(user?.id, course.id, {
          completed: evaluatedCount === emails.length,
          score: correctCount,
          total: emails.length,
          decisions: { ...state.course.phishing.decisions },
        });
      }
      render();
      return;
    }

    // Phishing finish -> Step 3 summary
    if (target.closest('[data-phishing-finish]')) {
      const emails = Views.phishing.PHISHING_EMAILS;
      const allDone = emails.every((m) => state.course.phishing.decisions[m.id] !== undefined);
      if (!allDone) return;

      const correctCount = emails.filter(
        (m) => (state.course.phishing.decisions[m.id] === 'phishing') === m.isPhishing
      ).length;
      const course = DB.getCourseBySlug(state.courseSlug);
      const user = DB.getCurrentUser();
      if (course) {
        DB.savePhishingProgress(user?.id, course.id, {
          completed: true,
          score: correctCount,
          total: emails.length,
          decisions: { ...state.course.phishing.decisions },
        });
      }
      state.course.phishing.step = 'summary';
      render();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }

    // Phishing reset simulator
    if (target.closest('[data-phishing-reset]')) {
      const course = DB.getCourseBySlug(state.courseSlug);
      const user = DB.getCurrentUser();
      if (course) DB.resetPhishingProgress(user?.id, course.id);
      state.course.phishing = {
        step: 'inbox',
        selectedMailId: 'mail-1',
        decisions: {},
      };
      render();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }

    // Open Module 2: Clean Desk & Clear Screen (A.7.7)
    const openDesk = target.closest('[data-open-desk]');
    if (openDesk) {
      const courseId = openDesk.getAttribute('data-open-desk');
      const user = DB.getCurrentUser();
      const saved = DB.getDeskProgress(user?.id, courseId);
      transitionCourseContent(() => {
        state.course.mode = 'desk';
        state.course.sidebarOpen = false;
        state.course.desk.checkedIds = Array.isArray(saved?.checkedIds)
          ? saved.checkedIds.slice()
          : state.course.desk.checkedIds.slice();
        if (saved?.completed) {
          state.course.desk.step = 'summary';
        } else if (state.course.desk.checkedIds.length > 0) {
          state.course.desk.step = 'scene';
        } else {
          state.course.desk.step = 'intro';
        }
      });
      return;
    }

    // Desk step switch (intro / scene / summary)
    const deskStep = target.closest('[data-desk-step]');
    if (deskStep) {
      const nextStep = deskStep.getAttribute('data-desk-step');
      transitionCourseContent(() => {
        state.course.desk.step = nextStep;
      });
      return;
    }

    // Desk 3D camera reset
    if (target.closest('[data-desk-reset-camera]')) {
      if (Desk3D) Desk3D.resetView();
      return;
    }

    // Desk item inspection (accessible list row — synchronized in-place with 3D scene)
    const deskItemEl = target.closest('[data-desk-item]');
    if (deskItemEl && Views.desk) {
      selectDeskItem(deskItemEl.getAttribute('data-desk-item'));
      return;
    }

    // Desk finish -> Step 3 summary (3 golden rules)
    if (target.closest('[data-desk-finish]') && Views.desk) {
      const checkedSet = new Set(state.course.desk.checkedIds);
      const foundMistakes = Views.desk.DESK_ITEMS.filter(
        (it) => it.isMistake && checkedSet.has(it.id)
      ).length;
      const totalMistakes = Views.desk.TOTAL_MISTAKES;
      if (foundMistakes < totalMistakes) return;

      const course = DB.getCourseBySlug(state.courseSlug);
      const user = DB.getCurrentUser();
      if (course) {
        DB.saveDeskProgress(user?.id, course.id, {
          completed: true,
          foundMistakes,
          totalMistakes,
          checkedIds: state.course.desk.checkedIds.slice(),
        });
      }
      transitionCourseContent(() => {
        state.course.desk.step = 'summary';
      });
      return;
    }

    // Desk reset
    if (target.closest('[data-desk-reset]')) {
      const course = DB.getCourseBySlug(state.courseSlug);
      const user = DB.getCurrentUser();
      if (course) DB.resetDeskProgress(user?.id, course.id);
      transitionCourseContent(() => {
        state.course.desk = {
          step: 'scene',
          checkedIds: [],
          activeItemId: null,
          failedItemId: null,
          failedFoundCount: 0,
        };
      });
      return;
    }

    // Open Module 3: Information Classification (A.5.12)
    const openClass = target.closest('[data-open-classification]');
    if (openClass) {
      const courseId = openClass.getAttribute('data-open-classification');
      const user = DB.getCurrentUser();
      const saved = DB.getClassificationProgress(user?.id, courseId);
      transitionCourseContent(() => {
        state.course.mode = 'classification';
        state.course.sidebarOpen = false;
        state.course.classification.assignments = saved?.assignments
          ? { ...saved.assignments }
          : { ...state.course.classification.assignments };
        state.course.classification.selectedDocId = null;
        if (saved?.completed) {
          state.course.classification.step = 'result';
        } else if (Object.keys(state.course.classification.assignments).length > 0) {
          state.course.classification.step = 'sort';
        } else {
          state.course.classification.step = 'intro';
        }
      });
      return;
    }

    // Module 3 step switch (intro / sort / result)
    const classStep = target.closest('[data-class-step]');
    if (classStep) {
      const nextStep = classStep.getAttribute('data-class-step');
      transitionCourseContent(() => {
        state.course.classification.step = nextStep;
        state.course.classification.selectedDocId = null;
      });
      return;
    }

    // Module 3 quick-assign button on card (Jawne / Wewnętrzne / Poufne)
    const classAssignBtn = target.closest('[data-class-assign]');
    if (classAssignBtn && Views.classification) {
      event.stopPropagation();
      const [docId, catId] = String(classAssignBtn.getAttribute('data-class-assign') || '').split('::');
      if (docId && catId) {
        state.course.classification.assignments[docId] = catId;
        state.course.classification.selectedDocId = null;
        render();
      }
      return;
    }

    // Module 3 click card to select (for click-then-column placement)
    const classSelectEl = target.closest('[data-class-select]');
    if (classSelectEl && Views.classification && state.course.mode === 'classification') {
      const docId = classSelectEl.getAttribute('data-class-select');
      state.course.classification.selectedDocId =
        state.course.classification.selectedDocId === docId ? null : docId;
      render();
      return;
    }

    // Module 3 click target column while a document is selected
    const dropZoneClick = target.closest('[data-drop-zone]');
    if (
      dropZoneClick &&
      state.course.mode === 'classification' &&
      state.course.classification.step === 'sort' &&
      state.course.classification.selectedDocId
    ) {
      const zone = dropZoneClick.getAttribute('data-drop-zone');
      const docId = state.course.classification.selectedDocId;
      if (zone === 'pool') {
        delete state.course.classification.assignments[docId];
      } else if (zone) {
        state.course.classification.assignments[docId] = zone;
      }
      state.course.classification.selectedDocId = null;
      render();
      return;
    }

    // Module 3 check answers -> Step 3 instant feedback & summary
    if (target.closest('[data-class-check]') && Views.classification) {
      const docs = Views.classification.CLASSIFICATION_DOCS;
      const assignments = state.course.classification.assignments;
      const allAssigned = docs.every((d) => Boolean(assignments[d.id]));
      if (!allAssigned) return;

      const correctCount = docs.filter((d) => assignments[d.id] === d.correctCategory).length;
      const course = DB.getCourseBySlug(state.courseSlug);
      const user = DB.getCurrentUser();
      if (course) {
        DB.saveClassificationProgress(user?.id, course.id, {
          completed: correctCount === docs.length,
          score: correctCount,
          total: docs.length,
          assignments: { ...assignments },
        });
      }
      transitionCourseContent(() => {
        state.course.classification.step = 'result';
        state.course.classification.selectedDocId = null;
      });
      return;
    }

    // Module 3 complete & save progress -> advance smoothly to Module 4 (Incident Reporting)
    const classComplete = target.closest('[data-class-complete]');
    if (classComplete && Views.classification) {
      const docs = Views.classification.CLASSIFICATION_DOCS;
      const assignments = state.course.classification.assignments;
      const correctCount = docs.filter((d) => assignments[d.id] === d.correctCategory).length;
      const course = DB.getCourseBySlug(state.courseSlug);
      const user = DB.getCurrentUser();
      if (course) {
        DB.saveClassificationProgress(user?.id, course.id, {
          completed: true,
          score: correctCount,
          total: docs.length,
          assignments: { ...assignments },
        });
      }
      const savedInc = course ? DB.getIncidentProgress(user?.id, course.id) : null;
      transitionCourseContent(() => {
        state.course.mode = 'incident';
        state.course.sidebarOpen = false;
        if (savedInc?.completed) {
          state.course.incident.step = 'finale';
          state.course.incident.finalized = true;
        } else {
          state.course.incident.step = 'act-1';
        }
      });
      return;
    }

    // Module 3 retry sorting
    if (target.closest('[data-class-reset]')) {
      const course = DB.getCourseBySlug(state.courseSlug);
      const user = DB.getCurrentUser();
      if (course) DB.resetClassificationProgress(user?.id, course.id);
      transitionCourseContent(() => {
        state.course.classification = {
          step: 'sort',
          assignments: {},
          selectedDocId: null,
        };
      });
      return;
    }

    // Open Module 4: Incident Reporting Story — "Piątek, 14:40" (A.6.8)
    const openInc = target.closest('[data-open-incident]');
    if (openInc && Views.incident) {
      const courseId = openInc.getAttribute('data-open-incident');
      const user = DB.getCurrentUser();
      const saved = DB.getIncidentProgress(user?.id, courseId);
      transitionCourseContent(() => {
        state.course.mode = 'incident';
        state.course.sidebarOpen = false;
        const acts = state.course.incident.acts || {};
        if (saved?.completed) {
          state.course.incident.step = 'finale';
          state.course.incident.finalized = true;
        } else if (acts['act-1']?.solved && !acts['act-2']?.solved) {
          state.course.incident.step = 'act-2';
        } else if (acts['act-2']?.solved && !acts['act-3']?.solved) {
          state.course.incident.step = 'act-3';
        } else {
          state.course.incident.step = 'act-1';
        }
      });
      return;
    }

    // Module 4 act / finale transition (14:40 -> 14:48 -> 14:55 -> 15:00)
    const incStep = target.closest('[data-inc-step]');
    if (incStep && Views.incident) {
      const nextStep = incStep.getAttribute('data-inc-step');
      transitionCourseContent(() => {
        state.course.incident.step = nextStep;
      });
      return;
    }

    // Module 4 answer choice ("Co robisz?") — instant consequence feedback, allows retry on wrong
    const incAns = target.closest('[data-inc-answer]');
    if (incAns && Views.incident) {
      const [actId, optId] = String(incAns.getAttribute('data-inc-answer') || '').split('::');
      const actDef = Views.incident.ACTS[actId];
      const actState = state.course.incident.acts?.[actId];
      if (!actDef || !actState || actState.solved) return;
      const opt = actDef.options.find((o) => o.id === optId);
      if (!opt) return;

      actState.selectedId = opt.id;
      if (opt.isCorrect) {
        actState.solved = true;
      } else {
        actState.hadMistake = true;
      }
      render();
      return;
    }

    // Module 4 complete -> save completion in warsztaty-security-awareness & refresh 4-module status
    const incComplete = target.closest('[data-inc-complete]');
    if (incComplete && Views.incident) {
      const totals = Views.incident.computeScore(state.course.incident);
      const course = DB.getCourseBySlug(state.courseSlug);
      const user = DB.getCurrentUser();
      if (course) {
        DB.saveIncidentProgress(user?.id, course.id, {
          completed: true,
          score: totals.score,
          total: totals.total,
        });
      }
      transitionCourseContent(() => {
        state.course.incident.finalized = true;
        state.course.incident.step = 'finale';
      });
      return;
    }

    // Module 4 replay story from 14:40
    if (target.closest('[data-inc-reset]') && Views.incident) {
      const course = DB.getCourseBySlug(state.courseSlug);
      const user = DB.getCurrentUser();
      if (course) DB.resetIncidentProgress(user?.id, course.id);
      transitionCourseContent(() => {
        state.course.incident = Views.incident.createDefaultState();
      });
      return;
    }

    // Open Module 5: Passwords & MFA Lab (A.5.17)
    const openPwd = target.closest('[data-open-passwords]');
    if (openPwd && Views.passwords) {
      const courseId = openPwd.getAttribute('data-open-passwords');
      const user = DB.getCurrentUser();
      const saved = DB.getPasswordsProgress(user?.id, courseId);
      transitionCourseContent(() => {
        state.course.mode = 'passwords';
        state.course.sidebarOpen = false;
        if (saved?.completed) {
          state.course.passwords.step = 'quiz';
          state.course.passwords.finalized = true;
          state.course.passwords.answers['q-len'] = { selectedId: 'len-12', solved: true };
          state.course.passwords.answers['q-mfa'] = { selectedId: 'mfa-real', solved: true };
        } else {
          state.course.passwords.step = 'theory';
        }
      });
      return;
    }

    // Passwords module step switch (theory / tester / mfa-demo / quiz)
    const pwdStep = target.closest('[data-pwd-step]');
    if (pwdStep && Views.passwords) {
      const nextStep = pwdStep.getAttribute('data-pwd-step');
      transitionCourseContent(() => {
        state.course.passwords.step = nextStep;
        if (nextStep === 'mfa-demo') {
          state.course.passwords.mfaDemo = {
            mode: 'no-mfa',
            phase: 'leaked',
            hasBlocked: Boolean(state.course.passwords.mfaDemo?.hasBlocked),
          };
        }
      });
      return;
    }

    // MFA animated demo: switch mode (no-mfa / with-mfa)
    const mfaModeBtn = target.closest('[data-mfa-mode]');
    if (mfaModeBtn && Views.passwords) {
      const nextMode = mfaModeBtn.getAttribute('data-mfa-mode');
      state.course.passwords.mfaDemo = {
        mode: nextMode === 'with-mfa' ? 'with-mfa' : 'no-mfa',
        phase: 'leaked',
        hasBlocked: Boolean(state.course.passwords.mfaDemo?.hasBlocked),
      };
      render();
      return;
    }

    // MFA animated demo: replay current mode
    if (target.closest('[data-mfa-replay]') && Views.passwords) {
      const curMode = state.course.passwords.mfaDemo?.mode || 'no-mfa';
      state.course.passwords.mfaDemo = {
        mode: curMode,
        phase: 'leaked',
        hasBlocked: Boolean(state.course.passwords.mfaDemo?.hasBlocked),
      };
      render();
      return;
    }

    // MFA animated demo: user rejects unauthorized login on phone
    if (target.closest('[data-mfa-reject]') && Views.passwords) {
      state.course.passwords.mfaDemo.mode = 'with-mfa';
      state.course.passwords.mfaDemo.phase = 'blocked';
      state.course.passwords.mfaDemo.hasBlocked = true;
      render();
      return;
    }

    // MFA animated demo: user clicks approve (shows MFA fatigue warning)
    if (target.closest('[data-mfa-approve]') && Views.passwords) {
      state.course.passwords.mfaDemo.mode = 'with-mfa';
      state.course.passwords.mfaDemo.phase = 'warn-approve';
      render();
      return;
    }

    // Passwords tester show/hide characters (in-place, preserves focus & text)
    if (target.closest('[data-pwd-toggle-vis]') && Views.passwords) {
      state.course.passwords.showChars = !state.course.passwords.showChars;
      const inp = document.getElementById('pwd-lab-input');
      const btn = target.closest('[data-pwd-toggle-vis]');
      if (inp) inp.type = state.course.passwords.showChars ? 'text' : 'password';
      if (btn) btn.textContent = state.course.passwords.showChars ? 'Ukryj znaki' : 'Pokaż znaki';
      return;
    }

    // Passwords tester clear button
    if (target.closest('[data-pwd-clear]') && Views.passwords) {
      state.course.passwords.sampleInput = '';
      const inp = document.getElementById('pwd-lab-input');
      if (inp) {
        inp.value = '';
        inp.focus();
      }
      const liveEl = document.getElementById('pwd-analysis-live');
      if (liveEl) {
        liveEl.outerHTML = Views.passwords.renderAnalysisHtml('', escapeHtml);
      }
      document.querySelectorAll('[data-pwd-sample]').forEach((b) => b.classList.remove('is-active'));
      return;
    }

    // Passwords tester quick sample buttons (Lato2026!, Imie1990, rower-kubek-okno-las)
    const pwdSample = target.closest('[data-pwd-sample]');
    if (pwdSample && Views.passwords) {
      const sampleVal = pwdSample.getAttribute('data-pwd-sample') || '';
      state.course.passwords.sampleInput = sampleVal;
      const inp = document.getElementById('pwd-lab-input');
      if (inp) inp.value = sampleVal;
      const liveEl = document.getElementById('pwd-analysis-live');
      if (liveEl) {
        liveEl.outerHTML = Views.passwords.renderAnalysisHtml(sampleVal, escapeHtml);
      }
      document.querySelectorAll('[data-pwd-sample]').forEach((b) => {
        b.classList.toggle('is-active', b.getAttribute('data-pwd-sample') === sampleVal);
      });
      return;
    }

    // Passwords quiz answer click (single-choice with animated checkbox + 1-sentence feedback)
    const pwdAns = target.closest('[data-pwd-answer]');
    if (pwdAns && Views.passwords) {
      const [qId, optId] = String(pwdAns.getAttribute('data-pwd-answer') || '').split('::');
      const qDef = Views.passwords.QUIZ_QUESTIONS.find((q) => q.id === qId);
      const qState = state.course.passwords.answers?.[qId];
      if (!qDef || !qState || qState.solved) return;
      const opt = qDef.options.find((o) => o.id === optId);
      if (!opt) return;

      qState.selectedId = opt.id;
      if (opt.isCorrect) {
        qState.solved = true;
      }
      render();
      return;
    }

    // Passwords complete module -> save in warsztaty-security-awareness
    const pwdComplete = target.closest('[data-pwd-complete]');
    if (pwdComplete && Views.passwords) {
      const allSolved = Views.passwords.QUIZ_QUESTIONS.every(
        (q) => Boolean(state.course.passwords.answers?.[q.id]?.solved)
      );
      if (!allSolved) return;

      const course = DB.getCourseBySlug(state.courseSlug);
      const user = DB.getCurrentUser();
      if (course) {
        DB.savePasswordsProgress(user?.id, course.id, {
          completed: true,
          score: 2,
          total: 2,
        });
      }
      transitionCourseContent(() => {
        state.course.passwords.finalized = true;
        state.course.passwords.step = 'quiz';
      });
      return;
    }

    // Passwords module reset (back to Step 1 theory)
    if (target.closest('[data-pwd-reset]') && Views.passwords) {
      const course = DB.getCourseBySlug(state.courseSlug);
      const user = DB.getCurrentUser();
      if (course) DB.resetPasswordsProgress(user?.id, course.id);
      transitionCourseContent(() => {
        state.course.passwords = Views.passwords.createDefaultState();
      });
      return;
    }

    // Reset all 5 modules of the Security Awareness Workshop course
    const wsReset = target.closest('[data-workshop-reset]');
    if (wsReset) {
      const courseId = wsReset.getAttribute('data-workshop-reset');
      const user = DB.getCurrentUser();
      if (courseId) {
        DB.resetPhishingProgress(user?.id, courseId);
        DB.resetDeskProgress(user?.id, courseId);
        DB.resetClassificationProgress(user?.id, courseId);
        DB.resetIncidentProgress(user?.id, courseId);
        DB.resetPasswordsProgress(user?.id, courseId);
      }
      transitionCourseContent(() => {
        state.course.mode = 'phishing';
        state.course.sidebarOpen = false;
        state.course.phishing = { step: 'intro', selectedMailId: 'mail-1', decisions: {} };
        state.course.desk = { step: 'intro', checkedIds: [], activeItemId: null, failedItemId: null, failedFoundCount: 0 };
        state.course.classification = { step: 'intro', assignments: {}, selectedDocId: null };
        state.course.incident = Views.incident ? Views.incident.createDefaultState() : { step: 'act-1', finalized: false };
        state.course.passwords = Views.passwords ? Views.passwords.createDefaultState() : { step: 'theory', finalized: false };
      });
      return;
    }

    // Start or Retry Exam (draws fresh randomized pool + shuffled options)
    const startExam = target.closest('[data-start-exam], [data-retry-exam]');
    if (startExam) {
      const courseId = startExam.getAttribute('data-start-exam') || startExam.getAttribute('data-retry-exam');
      state.course.mode = 'exam';
      state.course.sidebarOpen = false;
      state.course.examError = '';
      state.course.lastResult = null;
      state.course.examSession = DB.drawExam(courseId);
      render();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }

    if (target.closest('[data-back-to-reading]')) {
      state.course.mode = 'read';
      state.course.examError = '';
      render();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }

    // Exam answer option click
    const examOpt = target.closest('[data-exam-q]');
    if (examOpt && state.course.examSession) {
      const qId = examOpt.getAttribute('data-exam-q');
      const optIdx = Number(examOpt.getAttribute('data-exam-opt'));
      state.course.examSession.answers[qId] = optIdx;
      state.course.examError = '';
      render();
      return;
    }

    // Submit Exam
    if (target.closest('[data-submit-exam]')) {
      const user = DB.getCurrentUser();
      const session = state.course.examSession;
      if (!user || !session) return;

      const unanswered = session.questions.filter((q) => session.answers[q.question_id] === undefined);
      if (unanswered.length > 0) {
        state.course.examError = `Zaznacz odpowiedź na wszystkie pytania przed wysłaniem (pozostało: ${unanswered.length}).`;
        render();
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        return;
      }

      const result = DB.submitExamAttempt({
        userId: user.id,
        courseId: session.courseId,
        examSession: session,
      });

      state.course.lastResult = result;
      state.course.mode = 'result';
      state.course.examError = '';
      render();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }

    // Admin tabs
    const adminTab = target.closest('[data-admin-tab]');
    if (adminTab) {
      state.admin.tab = adminTab.getAttribute('data-admin-tab');
      state.admin.notice = null;
      render();
      return;
    }

    // Admin report group filter
    const repGroup = target.closest('[data-report-group]');
    if (repGroup) {
      state.admin.reportGroupId = repGroup.getAttribute('data-report-group');
      render();
      return;
    }

    // Export CSV Audit Report
    if (target.closest('[data-export-csv]')) {
      const user = DB.getCurrentUser();
      if (!user) return;
      const orgId = user.role === 'SUPER_ADMIN' ? state.admin.reportOrgId : user.organization_id;
      const rows = DB.getAuditReportRows({
        organizationId: orgId,
        groupId: state.admin.reportGroupId,
        query: state.admin.reportQuery,
      });
      const csv = DB.buildAuditCsv(rows);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Raport_SZBI_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      return;
    }

    // Copy join_code
    const copyBtn = target.closest('[data-copy-code]');
    if (copyBtn) {
      const code = copyBtn.getAttribute('data-copy-code');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      state.admin.copiedCode = code;
      render();
      window.setTimeout(() => {
        if (state.admin.copiedCode === code) {
          state.admin.copiedCode = null;
          if (state.route === '/admin') render();
        }
      }, 2000);
      return;
    }

    // Delete question from pool
    const delQ = target.closest('[data-delete-question]');
    if (delQ) {
      DB.deleteQuestion(delQ.getAttribute('data-delete-question'));
      state.admin.notice = { type: 'ok', text: 'Pytanie zostało usunięte z puli kursu.' };
      render();
      return;
    }

    // Load Sample JSON / CSV for Bulk Import
    if (target.closest('[data-load-sample-json]')) {
      state.admin.importRaw = JSON.stringify(
        [
          {
            question_text: 'Czy wolno używać prywatnego pendrive’a do przenoszenia firmowych umów?',
            options_json: [
              'Nie — niezarządzane nośniki prywatne są zabronione przez politykę SZBI.',
              'Tak, jeżeli pliki zostaną usunięte tego samego dnia.',
              'Tak, o ile pendrive ma ponad 32 GB pamięci.',
              'Wyłącznie podczas pracy z domu.',
            ],
            correct_index: 0,
            explanation: 'Zabezpieczenie A.7.10 ogranicza używanie nieautoryzowanych nośników wymiennych.',
            tag: 'A.7.10',
          },
          {
            question_text: 'Co robisz, gdy otrzymasz niespodziewane powiadomienie MFA na telefonie, choć nigdzie się nie logujesz?',
            options_json: [
              'Zatwierdzasz prośbę, aby komunikat zniknął.',
              'Odrzucasz żądanie MFA, zmieniasz hasło i natychmiast zgłaszasz incydent do IT.',
              'Wyłączasz MFA w ustawieniach konta.',
              'Ignorujesz powiadomienie przez tydzień.',
            ],
            correct_index: 1,
            explanation: 'Niespodziewane żądanie MFA (MFA fatigue) wskazuje na kompromitację hasła i wymaga natychmiastowej reakcji.',
            tag: 'A.5.17',
          },
        ],
        null,
        2
      );
      state.admin.importPreview = null;
      render();
      return;
    }

    if (target.closest('[data-load-sample-csv]')) {
      state.admin.importRaw = [
        'question_text;option_a;option_b;option_c;option_d;correct_index;explanation;tag',
        'Co zrobić przed udostępnieniem ekranu na spotkaniu online z klientem?;Zostawić otwartą pocztę;Wyłączyć powiadomienia i zamknąć karty z danymi poufnymi;Zwiększyć jasność ekranu;Wyłączyć mikrofon;1;Zabezpieczenie A.7.7 dotyczy także przypadkowego ujawnienia danych na udostępnianym ekranie.;A.7.7',
        'Kiedy należy zgłosić zgubienie służbowej karty dostępu do biura?;Przy kolejnej inwentaryzacji;Niezwłocznie do działu IT/Administracji w celu zablokowania karty;Dopiero po tygodniu;Nie trzeba zgłaszać;1;Natychmiastowa blokada utraconej karty chroni dostęp fizyczny do biura (A.7.2).;A.7.2',
      ].join('\n');
      state.admin.importPreview = null;
      render();
      return;
    }

    // Preview & Validate Bulk Import
    if (target.closest('[data-preview-import]')) {
      const textarea = document.getElementById('bulk-import-text');
      const raw = textarea ? textarea.value : state.admin.importRaw;
      state.admin.importRaw = raw;
      state.admin.importPreview = DB.parseBulkQuestions(raw);
      render();
      return;
    }

    // Commit Validated Bulk Import
    const commitBtn = target.closest('[data-commit-import]');
    if (commitBtn && state.admin.importPreview?.valid?.length) {
      const courseId = commitBtn.getAttribute('data-commit-import');
      const addedCount = DB.commitBulkQuestions(courseId, state.admin.importPreview.valid);
      state.admin.importRaw = '';
      state.admin.importPreview = null;
      state.admin.notice = {
        type: 'ok',
        text: `Zaimportowano ${addedCount} ${addedCount === 1 ? 'pytanie' : 'pytań'} do puli wybranego kursu.`,
      };
      render();
      return;
    }

    // Admin: Jump to edit media for specific course
    const editMediaBtn = target.closest('[data-edit-course-media]');
    if (editMediaBtn) {
      const cId = editMediaBtn.getAttribute('data-edit-course-media');
      state.admin.mediaCourseId = cId;
      state.admin.mediaDraftType = null;
      state.admin.notice = null;
      render();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }

    // Admin: Fill test HLS stream URL shortcut
    if (target.closest('[data-fill-sample-hls]')) {
      const urlInput = document.getElementById('media-url-input');
      if (urlInput) {
        urlInput.value = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';
        urlInput.focus();
      }
      return;
    }

    // Reset Demo Database
    if (target.closest('[data-reset-demo]')) {
      DB.reset();
      state.admin.importRaw = '';
      state.admin.importPreview = null;
      navigate('/login');
    }
  });

  document.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    if (target.matches('[data-report-org]')) {
      state.admin.reportOrgId = target.value;
      state.admin.reportGroupId = 'ALL';
      render();
      return;
    }

    if (target.matches('[data-pool-course]')) {
      state.admin.selectedCourseId = target.value;
      state.admin.importPreview = null;
      render();
      return;
    }

    if (target.matches('[data-media-course-select]')) {
      state.admin.mediaCourseId = target.value;
      state.admin.mediaDraftType = null;
      state.admin.notice = null;
      render();
      return;
    }

    if (target.matches('[data-media-type-select]')) {
      state.admin.mediaDraftType = target.value;
      render();
      return;
    }

    if (target.matches('[data-toggle-group-course]')) {
      const groupId = target.getAttribute('data-toggle-group-course');
      const courseId = target.getAttribute('data-course-id');
      DB.toggleGroupCourse(groupId, courseId);
      state.admin.notice = { type: 'ok', text: 'Zaktualizowano przypisanie kursów dla grupy.' };
      render();
    }
  });

  document.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;

    if (target.id === 'admin-report-search') {
      state.admin.reportQuery = target.value;
      const user = DB.getCurrentUser();
      if (!user) return;
      const isSuper = user.role === 'SUPER_ADMIN';
      const scopedOrgId = isSuper ? state.admin.reportOrgId : user.organization_id;
      const rows = DB.getAuditReportRows({
        organizationId: scopedOrgId,
        groupId: state.admin.reportGroupId,
        query: state.admin.reportQuery,
      });
      const tbody = document.getElementById('admin-report-tbody');
      const countEl = document.getElementById('admin-report-count');
      if (tbody) {
        tbody.innerHTML = Views.admin.renderAuditTableRows(rows, { isSuper, escapeHtml, Icons, PDF });
      }
      if (countEl) {
        const passed = rows.filter((r) => r.status === 'Zaliczono').length;
        countEl.textContent = `Wyświetlono ${rows.length} rekordów · Zaliczono: ${passed} · Gotowe do eksportu pod audyt ISO/IEC 27001`;
      }
    }
  });

  document.addEventListener('submit', async (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;

    if (form.id === 'login-form') {
      event.preventDefault();
      const fd = new FormData(form);
      const email = String(fd.get('email') || '');
      const password = String(fd.get('password') || '');
      state.auth.loginEmail = email;
      const res = await DB.login(email, password);
      if (!res.ok) {
        state.auth.authError = res.error;
        render();
        return;
      }
      state.auth.authError = '';
      if (res.user.role === 'ORG_ADMIN' || res.user.role === 'SUPER_ADMIN') {
        state.admin.tab = res.user.role === 'SUPER_ADMIN' ? 'orgs' : 'reports';
        navigate('/admin');
      } else {
        navigate('/panel');
      }
      return;
    }

    if (form.id === 'join-form') {
      event.preventDefault();
      const fd = new FormData(form);
      const fullName = String(fd.get('full_name') || '');
      const email = String(fd.get('email') || '');
      const joinCode = String(fd.get('join_code') || '');
      const password = String(fd.get('password') || '');
      const passwordConfirm = String(fd.get('password_confirm') || '');
      state.auth.joinName = fullName;
      state.auth.joinEmail = email;
      state.auth.joinCode = joinCode;

      const res = await DB.joinByCode({ fullName, email, joinCode, password, passwordConfirm });
      if (!res.ok) {
        state.auth.joinError = res.error;
        render();
        return;
      }
      state.auth.joinError = '';
      navigate('/panel');
      return;
    }

    if (form.id === 'profile-form') {
      event.preventDefault();
      const user = DB.getCurrentUser();
      if (!user) return;
      const fd = new FormData(form);
      const res = DB.updateProfile({
        userId: user.id,
        fullName: String(fd.get('full_name') || ''),
      });
      state.profile.profileNotice = res.ok
        ? { type: 'ok', text: 'Dane profilu zostały zapisane.' }
        : { type: 'err', text: res.error };
      render();
      return;
    }

    if (form.id === 'password-form') {
      event.preventDefault();
      const user = DB.getCurrentUser();
      if (!user) return;
      const fd = new FormData(form);
      const res = await DB.changePassword({
        userId: user.id,
        currentPassword: String(fd.get('current_password') || ''),
        newPassword: String(fd.get('new_password') || ''),
        confirmPassword: String(fd.get('confirm_password') || ''),
      });
      state.profile.passwordNotice = res.ok
        ? { type: 'ok', text: 'Hasło zostało zmienione. Użyj nowego hasła przy kolejnym logowaniu.' }
        : { type: 'err', text: res.error };
      render();
      return;
    }

    if (form.id === 'create-org-form') {
      event.preventDefault();
      const fd = new FormData(form);
      const res = DB.createOrganization(fd.get('name'));
      state.admin.notice = res.ok
        ? { type: 'ok', text: `Dodano organizację „${res.organization.name}”.` }
        : { type: 'err', text: res.error };
      render();
      return;
    }

    if (form.id === 'create-group-form') {
      event.preventDefault();
      const fd = new FormData(form);
      const res = DB.createGroup({
        organizationId: String(fd.get('organization_id') || ''),
        name: String(fd.get('name') || ''),
        joinCode: String(fd.get('join_code') || ''),
      });
      state.admin.notice = res.ok
        ? { type: 'ok', text: `Utworzono grupę „${res.group.name}” z kodem ${res.group.join_code}.` }
        : { type: 'err', text: res.error };
      render();
      return;
    }

    if (form.id === 'course-media-form') {
      event.preventDefault();
      const fd = new FormData(form);
      const res = DB.updateCourseMedia({
        courseId: String(fd.get('course_id') || state.admin.mediaCourseId),
        media_type: String(fd.get('media_type') || 'NONE'),
        media_url: String(fd.get('media_url') || ''),
        media_title: String(fd.get('media_title') || ''),
        media_poster_url: String(fd.get('media_poster_url') || ''),
        live_starts_at: String(fd.get('live_starts_at') || ''),
        live_status: String(fd.get('live_status') || 'SCHEDULED'),
      });
      state.admin.mediaDraftType = null;
      state.admin.notice = res.ok
        ? { type: 'ok', text: `Zapisano ustawienia mediów dla kursu „${res.course.title}”.` }
        : { type: 'err', text: res.error };
      render();
      return;
    }

    if (form.id === 'create-course-form') {
      event.preventDefault();
      const fd = new FormData(form);
      const res = DB.createCourse({
        title: String(fd.get('title') || ''),
        description: String(fd.get('description') || ''),
        clause_summary: String(fd.get('clause_summary') || ''),
        version: String(fd.get('version') || 'v1.0'),
        duration_minutes: fd.get('duration_minutes'),
        media_type: String(fd.get('media_type') || 'NONE'),
        media_url: String(fd.get('media_url') || ''),
      });
      if (res.ok) {
        state.admin.mediaCourseId = res.course.id;
        state.admin.mediaDraftType = null;
      }
      state.admin.notice = res.ok
        ? { type: 'ok', text: `Utworzono nowy kurs „${res.course.title}” (/kurs/${res.course.slug}).` }
        : { type: 'err', text: res.error };
      render();
      return;
    }

    if (form.id === 'add-question-form') {
      event.preventDefault();
      const fd = new FormData(form);
      const res = DB.addQuestion({
        courseId: String(fd.get('course_id') || ''),
        questionText: String(fd.get('question_text') || ''),
        options: [fd.get('opt0'), fd.get('opt1'), fd.get('opt2'), fd.get('opt3')],
        correctIndex: fd.get('correct_index'),
        explanation: String(fd.get('explanation') || ''),
        tag: String(fd.get('tag') || 'ISO 27001'),
      });
      state.admin.notice = res.ok
        ? { type: 'ok', text: 'Dodano nowe pytanie do puli wybranego kursu.' }
        : { type: 'err', text: res.error };
      render();
    }
  });

  // Hover & keyboard focus URL inspection inside virtual mail client
  const updateMailUrlBar = (event, reset = false) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const link = target.closest('[data-preview-url]');
    if (!link) return;
    const barVal = document.getElementById('mail-url-bar-val');
    if (!barVal) return;
    barVal.textContent = reset
      ? 'Najedź na link w treści wiadomości, aby zobaczyć prawdziwy adres docelowy.'
      : link.getAttribute('data-preview-url');
  };

  document.addEventListener('input', (event) => {
    if (!(event.target instanceof HTMLInputElement)) return;
    if (event.target.matches('[data-pwd-input]') && Views.passwords) {
      const val = event.target.value;
      state.course.passwords.sampleInput = val;
      const liveEl = document.getElementById('pwd-analysis-live');
      if (liveEl) {
        liveEl.outerHTML = Views.passwords.renderAnalysisHtml(val, escapeHtml);
      }
      document.querySelectorAll('[data-pwd-sample]').forEach((b) => {
        b.classList.toggle('is-active', b.getAttribute('data-pwd-sample') === val);
      });
    }
  });

  document.addEventListener('mouseover', (e) => updateMailUrlBar(e, false));
  document.addEventListener('mouseout', (e) => updateMailUrlBar(e, true));
  document.addEventListener('focusin', (e) => updateMailUrlBar(e, false));
  document.addEventListener('focusout', (e) => updateMailUrlBar(e, true));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (state.course.sidebarOpen) {
        state.course.sidebarOpen = false;
        render();
      } else if (state.mobileMenuOpen) {
        state.mobileMenuOpen = false;
        updateHeaderInPlace();
      } else if (state.course.classification.selectedDocId) {
        state.course.classification.selectedDocId = null;
        render();
      }
      return;
    }

    if ((event.key === 'Enter' || event.key === ' ') && event.target && event.target.closest) {
      const svgHotspot = event.target.closest('g[data-desk-item]');
      if (svgHotspot) {
        event.preventDefault();
        svgHotspot.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return;
      }
      if (event.target.matches('[data-class-select]')) {
        event.preventDefault();
        event.target.click();
      }
    }
  });

  /* HTML5 Drag & Drop for Module 3 (Classification) & Module 4 (Incident Order) */
  let draggedDocId = null;
  let draggedIncAction = null;

  document.addEventListener('dragstart', (event) => {
    if (!(event.target instanceof Element)) return;
    const card = event.target.closest('[data-drag-doc]');
    if (card) {
      draggedDocId = card.getAttribute('data-drag-doc');
      card.classList.add('is-dragging');
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', draggedDocId);
      }
      return;
    }
    const incRow = event.target.closest('[data-inc-drag]');
    if (incRow) {
      draggedIncAction = incRow.getAttribute('data-inc-drag');
      incRow.classList.add('is-dragging');
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', draggedIncAction);
      }
    }
  });

  document.addEventListener('dragend', () => {
    draggedDocId = null;
    draggedIncAction = null;
    document.querySelectorAll('.doc-card.is-dragging, .inc-order-item.is-dragging').forEach((el) =>
      el.classList.remove('is-dragging')
    );
    document.querySelectorAll('[data-drop-zone].is-drag-over, [data-inc-slot].is-drag-over').forEach((el) =>
      el.classList.remove('is-drag-over')
    );
  });

  document.addEventListener('dragover', (event) => {
    if (!(event.target instanceof Element)) return;
    if (draggedIncAction || state.course.mode === 'incident') {
      const slot = event.target.closest('[data-inc-slot]');
      if (slot) {
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
        document.querySelectorAll('[data-inc-slot].is-drag-over').forEach((el) => {
          if (el !== slot) el.classList.remove('is-drag-over');
        });
        slot.classList.add('is-drag-over');
        return;
      }
    }
    if (!draggedDocId && state.course.mode !== 'classification') return;
    const zone = event.target.closest('[data-drop-zone]');
    if (!zone) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    document.querySelectorAll('[data-drop-zone].is-drag-over').forEach((el) => {
      if (el !== zone) el.classList.remove('is-drag-over');
    });
    zone.classList.add('is-drag-over');
  });

  document.addEventListener('dragleave', (event) => {
    if (!(event.target instanceof Element)) return;
    const zone = event.target.closest('[data-drop-zone], [data-inc-slot]');
    if (!zone) return;
    const related = event.relatedTarget instanceof Node ? event.relatedTarget : null;
    if (!related || !zone.contains(related)) {
      zone.classList.remove('is-drag-over');
    }
  });

  document.addEventListener('drop', (event) => {
    if (!(event.target instanceof Element)) return;

    // Module 4 incident action reorder drop
    const incSlot = event.target.closest('[data-inc-slot]');
    if (incSlot && state.course.mode === 'incident') {
      event.preventDefault();
      incSlot.classList.remove('is-drag-over');
      const payload = draggedIncAction || (event.dataTransfer ? event.dataTransfer.getData('text/plain') : '');
      draggedIncAction = null;
      const [srcKey, actId] = String(payload || '').split('::');
      const [dstKey, dstIdxStr] = String(incSlot.getAttribute('data-inc-slot') || '').split('::');
      const dstIdx = Number(dstIdxStr);
      if (srcKey && srcKey === dstKey && actId && Number.isInteger(dstIdx)) {
        const scState = state.course.incident[srcKey];
        if (scState && !scState.submitted) {
          const fromIdx = scState.order.indexOf(actId);
          if (fromIdx >= 0 && fromIdx !== dstIdx) {
            const next = scState.order.slice();
            next.splice(fromIdx, 1);
            next.splice(dstIdx, 0, actId);
            scState.order = next;
            render();
          }
        }
      }
      return;
    }

    const zone = event.target.closest('[data-drop-zone]');
    if (!zone) return;
    event.preventDefault();
    zone.classList.remove('is-drag-over');

    const docId = draggedDocId || (event.dataTransfer ? event.dataTransfer.getData('text/plain') : '');
    draggedDocId = null;
    if (!docId || state.course.mode !== 'classification' || state.course.classification.step !== 'sort') {
      return;
    }

    const targetZone = zone.getAttribute('data-drop-zone');
    if (targetZone === 'pool') {
      delete state.course.classification.assignments[docId];
    } else if (targetZone) {
      state.course.classification.assignments[docId] = targetZone;
    }
    state.course.classification.selectedDocId = null;
    render();
  });

  window.addEventListener('scroll', syncNavScrollClass, { passive: true });

  window.addEventListener('popstate', () => {
    const parsed = getCurrentParsedRoute();
    if (parsed.route === '/kurs') prepareCourseRoute(parsed.slug);
    transitionToParsed(parsed);
  });

  window.addEventListener('hashchange', () => {
    if (isFileProtocol) {
      const parsed = getCurrentParsedRoute();
      if (parsed.route === '/kurs') prepareCourseRoute(parsed.slug);
      transitionToParsed(parsed);
    }
  });

  /* ========================================================================
     Init
     ======================================================================== */

  const initial = getCurrentParsedRoute();
  state.route = initial.route;
  state.courseSlug = initial.slug;
  if (initial.route === '/kurs') prepareCourseRoute(initial.slug);
  render();
})();
