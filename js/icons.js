/* ==========================================================================
   Euronet Group E-Learning — Minimal Functional SVG Icons (Lucide/Heroicons)
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};

  function svg(path, size = 16) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  window.EuronetApp.Icons = {
    arrowRight: (s = 15) => svg('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>', s),
    arrowLeft: (s = 15) => svg('<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>', s),
    check: (s = 14) => svg('<path d="M20 6 9 17l-5-5"/>', s),
    checkCircle: (s = 15) =>
      svg('<circle cx="12" cy="12" r="9"/><path d="m8.5 12.3 2.3 2.3 4.8-5.1"/>', s),
    circle: (s = 15) => svg('<circle cx="12" cy="12" r="8"/>', s),
    search: (s = 15) => svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', s),
    menu: (s = 20) => svg('<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>', s),
    x: (s = 17) => svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', s),
    list: (s = 16) => svg('<path d="M8 6h12"/><path d="M8 12h12"/><path d="M8 18h12"/><circle cx="4" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1" fill="currentColor" stroke="none"/>', s),
    download: (s = 15) => svg('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 19h16"/>', s),
    copy: (s = 14) => svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', s),
    plus: (s = 15) => svg('<path d="M12 5v14"/><path d="M5 12h14"/>', s),
    trash: (s = 14) => svg('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>', s),
    upload: (s = 15) => svg('<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M4 19h16"/>', s),
    logOut: (s = 15) => svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>', s),
    refresh: (s = 15) => svg('<path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/>', s),
    sun: (s = 17) =>
      svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>', s),
    moon: (s = 16) =>
      svg('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>', s),
    user: (s = 15) =>
      svg('<circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/>', s),
  };
})();
