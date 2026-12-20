/* ==========================================================================
   Euronet Group E-Learning — Self-Hosted MP4 & HLS (.m3u8) Player Controller
   Uses hls.js when browser lacks native HLS support; cleans up on route swap
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};

  let activeHls = null;
  let activeCleanup = null;

  function destroyActivePlayer() {
    if (activeHls) {
      try { activeHls.destroy(); } catch { /* ignore */ }
      activeHls = null;
    }
    if (activeCleanup) {
      try { activeCleanup(); } catch { /* ignore */ }
      activeCleanup = null;
    }
  }

  function isHlsUrl(url) {
    return /\.m3u8(\?.*)?$/i.test(String(url || '').trim());
  }

  function formatLiveDatePl(raw) {
    if (!raw) return 'Termin zostanie podany wkrótce';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return String(raw);
    return d.toLocaleString('pl-PL', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function attachCoursePlayer() {
    destroyActivePlayer();

    const video = document.getElementById('course-media-player');
    const errorBox = document.getElementById('course-media-error');
    if (!video) return;

    const src = (video.getAttribute('data-media-src') || '').trim();
    const isLive = video.getAttribute('data-is-live') === '1';

    const showError = (msg) => {
      if (!errorBox) return;
      errorBox.textContent =
        msg ||
        'Nie udało się załadować strumienia z serwera — spróbuj odświeżyć stronę lub skontaktuj się z administratorem.';
      errorBox.style.display = 'block';
    };

    const clearError = () => {
      if (!errorBox) return;
      errorBox.style.display = 'none';
      errorBox.textContent = '';
    };

    if (!src) {
      showError('Brak skonfigurowanego adresu strumienia lub pliku wideo dla tego kursu.');
      return;
    }

    const onVideoError = () => {
      showError(
        'Nie udało się załadować strumienia z serwera — spróbuj odświeżyć stronę lub skontaktuj się z administratorem.'
      );
    };

    const onCanPlay = () => clearError();

    video.addEventListener('error', onVideoError);
    video.addEventListener('canplay', onCanPlay);

    activeCleanup = () => {
      video.removeEventListener('error', onVideoError);
      video.removeEventListener('canplay', onCanPlay);
      try {
        video.pause();
        video.removeAttribute('src');
        video.load();
      } catch {
        // Ignore teardown errors
      }
    };

    if (isHlsUrl(src)) {
      const HlsCtor = window.Hls;
      if (HlsCtor && typeof HlsCtor.isSupported === 'function' && HlsCtor.isSupported()) {
        const hls = new HlsCtor({
          enableWorker: true,
          lowLatencyMode: isLive,
          backBufferLength: 60,
        });
        activeHls = hls;

        hls.on(HlsCtor.Events.ERROR, (_ev, data) => {
          if (data && data.fatal) {
            if (data.type === HlsCtor.ErrorTypes.NETWORK_ERROR) {
              showError(
                'Nie udało się załadować strumienia HLS z serwera — sprawdź połączenie lub skontaktuj się z administratorem.'
              );
            } else {
              showError(
                'Wystąpił błąd odtwarzania strumienia z serwera — spróbuj odświeżyć stronę lub skontaktuj się z administratorem.'
              );
            }
          }
        });

        hls.loadSource(src);
        hls.attachMedia(video);
      } else if (video.canPlayType && video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src;
      } else {
        showError(
          'Twoja przeglądarka nie obsługuje natywnie strumieni HLS (.m3u8), a biblioteka hls.js nie została załadowana (sprawdź dostęp do sieci).'
        );
      }
    } else {
      // Standard MP4 / WebM self-hosted file
      video.src = src;
    }
  }

  window.EuronetApp.Media = {
    attachCoursePlayer,
    destroyActivePlayer,
    formatLiveDatePl,
    isHlsUrl,
  };
})();
