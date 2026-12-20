/* ==========================================================================
   Practical Phishing Lab (3-Step Virtual Inbox Simulator)
   Step 1: Context & 4 red flags -> Step 2: 6-email inbox -> Step 3: Summary
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};
  window.EuronetApp.Views = window.EuronetApp.Views || {};

  const PHISHING_EMAILS = [
    {
      id: 'mail-1',
      senderName: 'Dział IT — Microsoft 365',
      senderEmail: 'security-alert@m365-weryfikacja-konta.xyz',
      replyTo: 'noreply@m365-weryfikacja-konta.xyz',
      subject: 'PILNE: Twoje hasło wygasa za 45 minut — potwierdź dostęp',
      preview: 'Wykryto wygasającą sesję pocztową. Kliknij poniżej, aby zachować obecne hasło...',
      time: '08:14',
      dateFull: '19 grudnia 2026, 08:14',
      isPhishing: true,
      bodyParagraphs: [
        'Dzień dobry,',
        'Twoje hasło do służbowej poczty Microsoft 365 wygaśnie automatycznie za 45 minut. Brak potwierdzenia spowoduje natychmiastową blokadę skrzynki oraz utratę dostępu do kalendarza i plików Teams.',
        'Aby zachować aktualne hasło bez kontaktu z administratorem, zaloguj się teraz w panelu weryfikacji poniżej:',
      ],
      ctaLink: {
        label: 'Zachowaj obecne hasło i odblokuj sesję',
        href: 'https://login-m365-secure-check.xyz/auth/session-verify',
      },
      attachment: null,
      explanationCorrect:
        'Poprawnie — to klasyczny phishing na poświadczenia. Nadawca używa zewnętrznej domeny „m365-weryfikacja-konta.xyz”, link kieruje pod podejrzany adres „login-m365-secure-check.xyz”, a treść wywiera sztuczną presję 45 minut.',
      explanationWrong:
        'Ta wiadomość była próbą phishingu. Zwróć uwagę na fałszywą domenę nadawcy (.xyz), podejrzany adres docelowy przycisku oraz presję czasu („za 45 minut”).',
      takeaway:
        'Prawdziwy dział IT nie wysyła linków z domen .xyz z żądaniem „zachowania hasła” pod presją kilkudziesięciu minut.',
    },
    {
      id: 'mail-2',
      senderName: 'Marek Kowalski — Pełnomocnik SZBI',
      senderEmail: 'marek.kowalski@albalogistics.pl',
      replyTo: 'marek.kowalski@albalogistics.pl',
      subject: 'Harmonogram przeglądu dokumentacji SZBI — styczeń 2027',
      preview: 'Przesyłam uzgodniony harmonogram wewnętrznego przeglądu procedur bezpieczeństwa...',
      time: '08:29',
      dateFull: '19 grudnia 2026, 08:29',
      isPhishing: false,
      bodyParagraphs: [
        'Cześć,',
        'Zgodnie z ustaleniami z ostatniego spotkania przesyłam harmonogram planowanego przeglądu dokumentacji SZBI na styczeń 2027 r. Proszę o zapoznanie się z terminami dla Waszego działu do końca tygodnia.',
        'W razie potrzeby zmiany godziny spotkania daj znać bezpośrednio w odpowiedzi na tę wiadomość albo na Teams.',
      ],
      ctaLink: {
        label: 'Otwórz harmonogram w intranecie firmowym',
        href: 'https://intranet.albalogistics.pl/szbi/harmonogram-2027',
      },
      attachment: {
        filename: 'Harmonogram_przegladu_SZBI_2027.pdf',
        size: '245 KB',
        suspicious: false,
      },
      explanationCorrect:
        'Poprawnie — to w pełni legalna wiadomość służbowa. Adres nadawcy i Reply-To są w oficjalnej domenie firmy (@albalogistics.pl), link prowadzi do firmowego intranetu, brak presji czasu, a załącznik ma standardowe rozszerzenie .pdf.',
      explanationWrong:
        'Ta wiadomość była bezpiecznym mailem służbowym. Domena nadawcy (@albalogistics.pl), pole Reply-To, link do intranetu oraz rozszerzenie załącznika (.pdf) są spójne i prawidłowe.',
      takeaway:
        'Sprawdzaj faktyczne wskaźniki ryzyka — nie każdy mail z linkiem i załącznikiem PDF jest phishingiem.',
    },
    {
      id: 'mail-3',
      senderName: 'Dział Rozliczeń — TransCargo',
      senderEmail: 'faktury@transcargo-platnosci.info',
      replyTo: 'platnosci@transcargo-platnosci.info',
      subject: 'Korekta faktury FV/12/2026 — nowy numer konta (pilna płatność dzisiaj)',
      preview: 'W związku ze zmianą banku prosimy o natychmiastowe pobranie nowej faktury...',
      time: '08:41',
      dateFull: '19 grudnia 2026, 08:41',
      isPhishing: true,
      bodyParagraphs: [
        'Szanowni Państwo,',
        'Ze względu na trwającą kontrolę skarbową zmieniliśmy rachunek bankowy do rozliczeń. Poprzednia faktura została anulowana — prosimy o pilne otwarcie skorygowanego dokumentu w załączniku i realizację przelewu jeszcze dzisiaj do godz. 12:00, aby uniknąć wstrzymania dostaw.',
      ],
      ctaLink: null,
      attachment: {
        filename: 'Faktura_FV_2026_12_korekta.pdf.exe',
        size: '418 KB',
        suspicious: true,
      },
      explanationCorrect:
        'Poprawnie — to fałszywa faktura ze złośliwym załącznikiem. Plik „Faktura_FV_2026_12_korekta.pdf.exe” ma podwójne rozszerzenie wykonywalne (.exe), domena nadawcy (.info) jest podejrzana, a nagłą zmianę numeru konta zawsze weryfikuje się telefonicznie.',
      explanationWrong:
        'To była groźna próba phishingu (fałszywa faktura). Załącznik ma podwójne rozszerzenie „.pdf.exe” (program wykonywalny), a presja na natychmiastową zmianę numeru rachunku bankowego to klasyczny sygnał alarmowy.',
      takeaway:
        'Nigdy nie otwieraj załączników z podwójnym rozszerzeniem (.pdf.exe) i zawsze potwierdzaj zmianę numeru konta dostawcy znanym numerem telefonu.',
    },
    {
      id: 'mail-4',
      senderName: 'Adam Nowak (Prezes Zarządu)',
      senderEmail: 'a.nowak@albalogistics.pl',
      replyTo: 'adam.nowak.zarzad@gmail.com',
      subject: 'Poufna sprawa — pilny przelew (jestem na spotkaniu)',
      preview: 'Czy jesteś przy komputerze? Potrzebuję szybkiej pomocy z poufną płatnością...',
      time: '08:52',
      dateFull: '19 grudnia 2026, 08:52',
      isPhishing: true,
      bodyParagraphs: [
        'Cześć,',
        'Jestem właśnie na zamkniętym spotkaniu z inwestorem i nie mogę rozmawiać przez telefon. Potrzebuję, żebyś w ciągu 20 minut zlecił pilny przelew zaliczkowy na 28 500 zł — szczegóły rachunku wyślę jak tylko odpiszesz na tego maila.',
        'Sprawa jest ściśle poufna, więc nie konsultuj tego dzisiaj z księgowością ani działem IT. Z góry dzięki za dyskrecję.',
        'Adam',
      ],
      ctaLink: null,
      attachment: null,
      explanationCorrect:
        'Poprawnie — to atak typu BEC (CEO Fraud). Mimo podszycia się pod firmowy adres nadawcy, pole Reply-To kieruje odpowiedź na prywatne konto „adam.nowak.zarzad@gmail.com”, a treść wymusza pośpiech i ominięcie procedur weryfikacji.',
      explanationWrong:
        'To był atak BEC (podszycie się pod prezesa). Zwróć uwagę na niezgodne pole Reply-To (prywatny adres @gmail.com) oraz żądanie obejścia standardowych procedur i zachowania tajemnicy przed księgowością.',
      takeaway:
        'Sprawdzaj pole Reply-To w pilnych wiadomościach od kadry zarządzającej i nigdy nie omijaj procedur akceptacji płatności.',
    },
    {
      id: 'mail-5',
      senderName: 'Service Desk — Euronet Group',
      senderEmail: 'servicedesk@euronet.net.pl',
      replyTo: 'servicedesk@euronet.net.pl',
      subject: 'Planowane okno serwisowe zapory sieciowej — sobota 22:00–23:30',
      preview: 'Informujemy o zaplanowanej aktualizacji oprogramowania firewall w sobotę wieczorem...',
      time: '09:05',
      dateFull: '19 grudnia 2026, 09:05',
      isPhishing: false,
      bodyParagraphs: [
        'Dzień dobry,',
        'Informujemy, że w sobotę w godzinach 22:00–23:30 przeprowadzimy planowaną aktualizację zabezpieczeń zapory sieciowej. W tym czasie może wystąpić krótka, ok. 5-minutowa przerwa w dostępie do VPN.',
        'Wiadomość ma charakter wyłącznie informacyjny — nie wymaga logowania, podawania haseł ani żadnych działań po stronie użytkowników.',
      ],
      ctaLink: {
        label: 'Zobacz harmonogram prac na stronie euronet.net.pl',
        href: 'https://euronet.net.pl/status-uslug',
      },
      attachment: {
        filename: 'Harmonogram_prac_serwisowych.pdf',
        size: '164 KB',
        suspicious: false,
      },
      explanationCorrect:
        'Poprawnie — to bezpieczny komunikat serwisowy. Zgadza się oficjalna domena partnera IT (@euronet.net.pl), link prowadzi do właściwej domeny, załącznik to zwykły PDF, a wiadomość nie wymaga logowania ani podawania danych.',
      explanationWrong:
        'Ta wiadomość była legalnym powiadomieniem serwisowym od Euronet Group. Nadawca, pole Reply-To i link należą do oficjalnej domeny euronet.net.pl, a komunikat niczego nie wyłudza.',
      takeaway:
        'Rutynowe komunikaty techniczne z właściwej domeny partnera, które nie proszą o poświadczenia ani pilne akcje, są bezpieczne.',
    },
    {
      id: 'mail-6',
      senderName: 'DHL Express — Powiadomienia',
      senderEmail: 'powiadomienia@dhl-dostawa-paczki.top',
      replyTo: 'kontakt@dhl-dostawa-paczki.top',
      subject: 'Wstrzymana przesyłka firmowa nr PL984120 — wymagana dopłata 4,50 zł',
      preview: 'Kurier nie mógł dostarczyć paczki z powodu niepełnego adresu. Opłać ponowne doręczenie...',
      time: '09:18',
      dateFull: '19 grudnia 2026, 09:18',
      isPhishing: true,
      bodyParagraphs: [
        'Witamy,',
        'Twoja firmowa przesyłka nr PL984120 została wstrzymana w sortowni z powodu brakującej opłaty manipulacyjnej w wysokości 4,50 zł. Jeżeli dopłata nie zostanie uregulowana w ciągu 2 godzin, paczka zostanie odesłana do nadawcy.',
        'Uzupełnij dane karty płatniczej w formularzu poniżej, aby wznowić doręczenie:',
      ],
      ctaLink: {
        label: 'Opłać ponowne doręczenie (4,50 zł)',
        href: 'https://dhl-dostawa-paczki.top/platnosc-karta?ref=PL984120',
      },
      attachment: null,
      explanationCorrect:
        'Poprawnie — to popularny phishing „na dopłatę do paczki”. Domena „dhl-dostawa-paczki.top” nie należy do przewoźnika, link kieruje do fałszywej bramki płatności, a drobna kwota 4,50 zł służy wyłącznie wyłudzeniu danych karty.',
      explanationWrong:
        'To był phishing „na drobną dopłatę do przesyłki”. Sprawdź nietypową domenę nadawcy i linku (.top) oraz żądanie podania danych karty pod presją 2 godzin.',
      takeaway:
        'Prośby o drobną dopłatę (np. 2–5 zł) za wstrzymaną przesyłkę z nieoficjalnych domen (.top, .xyz, .info) zawsze służą kradzieży danych karty.',
    },
  ];

  const RED_FLAGS = [
    {
      num: '01',
      title: 'Adres nadawcy i pole Reply-To',
      text: 'Wyświetlaną nazwę (np. „Prezes Zarządu” lub „Dział IT”) można dowolnie wpisać. Zawsze sprawdzaj pełny adres w nawiasie po znaku @ oraz czy pole Reply-To nie kieruje odpowiedzi na prywatną lub obcą domenę.',
    },
    {
      num: '02',
      title: 'Prawdziwy adres URL po najechaniu na link',
      text: 'Przycisk może mieć etykietę „Zaloguj się do Microsoft 365”, ale kierować na zupełnie inną domenę. Zanim klikniesz, najedź kursorem na link i sprawdź jego rzeczywisty cel na dolnym pasku podglądu.',
    },
    {
      num: '03',
      title: 'Sztuczna presja czasu i wymuszanie tajemnicy',
      text: 'Komunikaty typu „konto wygaśnie za 45 minut”, „przelej jeszcze dzisiaj” czy „nie konsultuj z księgowością” mają wyłączyć krytyczne myślenie.',
    },
    {
      num: '04',
      title: 'Załączniki i podwójne rozszerzenia',
      text: 'Zwracaj uwagę na ostatnie rozszerzenie nazwy pliku. Plik „Faktura_2026.pdf.exe” nie jest dokumentem PDF, tylko programem wykonywalnym.',
    },
  ];

  function renderIntro({ escapeHtml, routeHref, Icons, course, savedProgress }) {
    const isWorkshop = course && course.course_format === 'WORKSHOP';
    return `
      <article class="lesson-article">
        <div class="lesson-meta tabular">
          ${isWorkshop ? 'Moduł 1 z 5 · Symulator phishingu' : 'Ćwiczenie praktyczne'} · Krok 1 z 3 · Wprowadzenie${savedProgress?.completed ? ` · Zaliczono (${savedProgress.score}/${savedProgress.total})` : ''}
        </div>
        <h1 class="lesson-title">Wtorek, 8:42 — zwykły poranek w skrzynce pocztowej</h1>
        <p class="lesson-lead">
          Za kilkanaście minut zaczyna się spotkanie z klientem. Otwierasz pocztę z kawą w ręku, a w skrzynce czekają pilne wiadomości:
          alert wygasającego hasła, skorygowana faktura od dostawcy, prośba prezesa o szybki przelew i zwykłe komunikaty firmowe.
        </p>

        <section class="lesson-section">
          <h2>Dlaczego nawet doświadczeni pracownicy klikają phishing?</h2>
          <p>
            Skuteczny phishing rzadko wygląda dziś jak oczywisty spam z błędami językowymi. Atakujący wykorzystują
            codzienny pośpiech, znane nazwy działów (IT, księgowość, zarząd, kurier) oraz naturalną chęć szybkiego załatwienia sprawy.
            Wystarczy kilkanaście sekund nieuwagi pod presją czasu, aby podać hasło na podstawionej stronie albo uruchomić szkodliwy załącznik.
          </p>
          <p>
            W następnym kroku przejdziesz do symulowanej skrzynki pocztowej z 6 realistycznymi wiadomościami — częścią legalnych maili służbowych
            oraz celowo przygotowanych prób phishingu. Twoim zadaniem będzie ocena każdej z nich.
          </p>
        </section>

        <section class="lesson-section">
          <h2>4 rzeczy, na które warto zwracać uwagę przed kliknięciem</h2>
          <ol class="lesson-rules">
            ${RED_FLAGS.map(
              (flag) => `
              <li class="lesson-rule">
                <span class="lesson-rule__num tabular">${escapeHtml(flag.num)}</span>
                <div>
                  <div class="lesson-rule__title">${escapeHtml(flag.title)}</div>
                  <p class="lesson-rule__text">${escapeHtml(flag.text)}</p>
                </div>
              </li>
            `
            ).join('')}
          </ol>
        </section>

        <div class="lesson-nav">
          ${
            isWorkshop
              ? `<a href="${routeHref('/panel')}" class="eg-btn eg-btn-light-s" data-nav="/panel">
                  ${Icons.arrowLeft(15)}
                  <span>Wróć do panelu</span>
                </a>`
              : `<button type="button" class="eg-btn eg-btn-light-s" data-back-to-reading>
                  ${Icons.arrowLeft(15)}
                  <span>Wróć do czytanki</span>
                </button>`
          }
          <button type="button" class="eg-btn eg-btn-light-p" data-phishing-step="inbox">
            <span>Przejdź do skrzynki pocztowej</span>
            ${Icons.arrowRight(15)}
          </button>
        </div>
      </article>
    `;
  }

  function renderInbox({ escapeHtml, Icons, currentUser, course, phishingState }) {
    const isWorkshop = course && course.course_format === 'WORKSHOP';
    const decisions = phishingState.decisions || {};
    const evaluatedCount = PHISHING_EMAILS.filter((m) => decisions[m.id] !== undefined).length;
    const total = PHISHING_EMAILS.length;
    const pct = Math.round((evaluatedCount / total) * 100);
    const allEvaluated = evaluatedCount === total;

    const selectedId = phishingState.selectedMailId || PHISHING_EMAILS[0].id;
    const mail = PHISHING_EMAILS.find((m) => m.id === selectedId) || PHISHING_EMAILS[0];
    const userDecision = decisions[mail.id]; // 'safe' | 'phishing' | undefined
    const isEvaluated = userDecision !== undefined;
    const isDecisionCorrect =
      isEvaluated && ((userDecision === 'phishing') === mail.isPhishing);

    const nextPendingMail = PHISHING_EMAILS.find(
      (m) => m.id !== mail.id && decisions[m.id] === undefined
    );

    const recipientEmail = currentUser ? currentUser.email : 'anna.nowak@albalogistics.pl';

    const listHtml = PHISHING_EMAILS.map((item) => {
      const dec = decisions[item.id];
      const active = item.id === mail.id;
      let statusLabel = 'Nieoceniona';
      let statusCls = 'inbox-item__status--idle';
      if (dec !== undefined) {
        const right = (dec === 'phishing') === item.isPhishing;
        statusLabel = right ? 'Oceniono · Poprawnie' : 'Oceniono · Błąd';
        statusCls = right ? 'inbox-item__status--ok' : 'inbox-item__status--err';
      }

      return `
        <button
          type="button"
          class="inbox-item ${active ? 'is-selected' : ''} ${dec !== undefined ? 'is-evaluated' : ''}"
          aria-current="${active ? 'true' : 'false'}"
          data-select-mail="${escapeHtml(item.id)}"
        >
          <div class="inbox-item__top">
            <span class="inbox-item__sender">${escapeHtml(item.senderName)}</span>
            <span class="inbox-item__time tabular">${escapeHtml(item.time)}</span>
          </div>
          <div class="inbox-item__subject">${escapeHtml(item.subject)}</div>
          <div class="inbox-item__preview">${escapeHtml(item.preview)}</div>
          <div class="inbox-item__status ${statusCls}">${statusLabel}</div>
        </button>
      `;
    }).join('');

    return `
      <div class="phishing-wide">
        <div class="phishing-top">
          <div>
            <div class="lesson-meta tabular" style="margin-bottom:4px;">
              ${isWorkshop ? 'Moduł 1 z 5 · Symulator phishingu' : 'Ćwiczenie praktyczne'} · Krok 2 z 3 · Wirtualna skrzynka pocztowa
            </div>
            <h1 class="phishing-top__title">Oceń każdą wiadomość jako bezpieczną lub phishing</h1>
          </div>

          <div class="phishing-progress-wrap">
            <div class="phishing-progress-label tabular">
              <span>Oceniono ${evaluatedCount} z ${total} wiadomości</span>
              <span>${pct}%</span>
            </div>
            <div class="progress-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Postęp oceny wiadomości">
              <div class="progress-bar__fill" style="width: ${pct}%"></div>
            </div>
          </div>
        </div>

        <div class="mail-client" aria-label="Wirtualny klient pocztowy">
          <div class="mail-client__list" role="navigation" aria-label="Lista wiadomości e-mail">
            <div class="mail-client__list-head tabular">
              <span>Odebrane</span>
              <span>${total} wiadomości</span>
            </div>
            ${listHtml}
          </div>

          <div class="mail-client__pane">
            <div class="mail-headers">
              <h2 class="mail-headers__subject">${escapeHtml(mail.subject)}</h2>
              <div class="mail-headers__grid">
                <div class="mail-header-row">
                  <span class="mail-header-row__label">Od:</span>
                  <span class="mail-header-row__val">
                    <strong>${escapeHtml(mail.senderName)}</strong>
                    <span class="mail-addr">&lt;${escapeHtml(mail.senderEmail)}&gt;</span>
                  </span>
                </div>
                <div class="mail-header-row">
                  <span class="mail-header-row__label">Reply-To:</span>
                  <span class="mail-header-row__val mail-addr">${escapeHtml(mail.replyTo)}</span>
                </div>
                <div class="mail-header-row">
                  <span class="mail-header-row__label">Do:</span>
                  <span class="mail-header-row__val">${escapeHtml(recipientEmail)}</span>
                </div>
                <div class="mail-header-row">
                  <span class="mail-header-row__label">Data:</span>
                  <span class="mail-header-row__val tabular">${escapeHtml(mail.dateFull)}</span>
                </div>
              </div>
            </div>

            <div class="mail-body">
              ${mail.bodyParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}

              ${
                mail.ctaLink
                  ? `
                  <div class="mail-link-wrap">
                    <a
                      href="#preview-blocked"
                      class="mail-cta-link"
                      data-preview-url="${escapeHtml(mail.ctaLink.href)}"
                      title="Docelowy URL: ${escapeHtml(mail.ctaLink.href)}"
                    >
                      <span>${escapeHtml(mail.ctaLink.label)}</span>
                      ${Icons.arrowRight(14)}
                    </a>
                    <span class="mail-link-hint">Najedź kursorem lub kliknij, aby sprawdzić docelowy adres URL poniżej (link nie otwiera zewnętrznej strony).</span>
                  </div>
                `
                  : ''
              }

              ${
                mail.attachment
                  ? `
                  <div class="mail-attachment">
                    <div class="mail-attachment__meta">
                      <span class="mail-attachment__name">${escapeHtml(mail.attachment.filename)}</span>
                      <span class="mail-attachment__size tabular">Załącznik · ${escapeHtml(mail.attachment.size)}</span>
                    </div>
                    <button
                      type="button"
                      class="eg-det"
                      data-preview-url="Załącznik lokalny: ${escapeHtml(mail.attachment.filename)} (podgląd zablokowany w symulatorze)"
                    >
                      Sprawdź nazwę pliku
                    </button>
                  </div>
                `
                  : ''
              }
            </div>

            <div class="mail-decision">
              <div class="mail-decision__bar">
                <span class="mail-decision__prompt">Twoja ocena tej wiadomości:</span>
                <div class="mail-decision__buttons">
                  <button
                    type="button"
                    class="eg-btn ${userDecision === 'safe' ? (isDecisionCorrect ? 'eg-btn-done' : 'eg-btn-err') : 'eg-btn-light-s'}"
                    aria-pressed="${userDecision === 'safe'}"
                    data-mail-decision="safe"
                    data-mail-id="${escapeHtml(mail.id)}"
                  >
                    ${Icons.check(15)}
                    <span>Bezpieczny</span>
                  </button>
                  <button
                    type="button"
                    class="eg-btn ${userDecision === 'phishing' ? (isDecisionCorrect ? 'eg-btn-done' : 'eg-btn-err') : 'eg-btn-light-p'}"
                    aria-pressed="${userDecision === 'phishing'}"
                    data-mail-decision="phishing"
                    data-mail-id="${escapeHtml(mail.id)}"
                  >
                    <span>Phishing</span>
                  </button>
                </div>
              </div>

              ${
                isEvaluated
                  ? `
                  <div class="inline-alert ${isDecisionCorrect ? 'inline-alert--ok' : 'inline-alert--err'}" role="status" style="margin-top:14px;margin-bottom:0;">
                    <div>${escapeHtml(isDecisionCorrect ? mail.explanationCorrect : mail.explanationWrong)}</div>
                    <div style="margin-top:10px;display:flex;gap:12px;flex-wrap:wrap;">
                      ${
                        nextPendingMail
                          ? `<button type="button" class="eg-det" data-select-mail="${escapeHtml(nextPendingMail.id)}">
                              <span>Następna nieoceniona wiadomość</span>${Icons.arrowRight(14)}
                            </button>`
                          : ''
                      }
                      ${
                        allEvaluated
                          ? `<button type="button" class="eg-btn eg-btn-light-p" style="padding:8px 14px;font-size:13.5px;" data-phishing-finish>
                              <span>Przejdź do podsumowania</span>${Icons.arrowRight(14)}
                            </button>`
                          : ''
                      }
                    </div>
                  </div>
                `
                  : ''
              }
            </div>

            <div id="mail-url-bar" class="mail-url-bar" aria-live="polite">
              <span class="mail-url-bar__label">Podgląd URL:</span>
              <span id="mail-url-bar-val" class="mail-url-bar__val">Najedź na link w treści wiadomości, aby zobaczyć prawdziwy adres docelowy.</span>
            </div>
          </div>
        </div>

        <div class="lesson-nav" style="margin-top:24px;">
          <button type="button" class="eg-btn eg-btn-light-s" data-phishing-step="intro">
            ${Icons.arrowLeft(15)}
            <span>Wróć do wprowadzenia</span>
          </button>
          <button
            type="button"
            class="eg-btn eg-btn-light-p"
            data-phishing-finish
            ${allEvaluated ? '' : 'disabled'}
          >
            <span>${allEvaluated ? 'Zobacz podsumowanie ćwiczenia' : `Oceń pozostałe wiadomości (${total - evaluatedCount})`}</span>
            ${Icons.arrowRight(15)}
          </button>
        </div>
      </div>
    `;
  }

  function renderSummary({ escapeHtml, Icons, course, phishingState }) {
    const isWorkshop = course && course.course_format === 'WORKSHOP';
    const decisions = phishingState.decisions || {};
    const total = PHISHING_EMAILS.length;
    const evaluated = PHISHING_EMAILS.map((m) => {
      const dec = decisions[m.id];
      const correct = (dec === 'phishing') === m.isPhishing;
      return { mail: m, dec, correct };
    });

    const correctCount = evaluated.filter((e) => e.correct).length;
    const mistakes = evaluated.filter((e) => !e.correct);
    const pct = Math.round((correctCount / total) * 100);

    return `
      <article class="lesson-article">
        <div class="lesson-meta tabular">
          ${isWorkshop ? 'Moduł 1 z 5 · Symulator phishingu' : 'Ćwiczenie praktyczne'} · Krok 3 z 3 · Podsumowanie · Zapisano w postępie kursu
        </div>
        <h1 class="lesson-title">Podsumowanie ćwiczenia z phishingu</h1>

        <div class="result-summary ${mistakes.length === 0 ? 'result-summary--ok' : 'result-summary--neutral'}">
          <div class="result-summary__status tabular">
            Wynik: ${correctCount} z ${total} poprawnych ocen (${pct}%)
          </div>
          <p class="result-summary__score" style="margin-bottom:0;">
            ${
              mistakes.length === 0
                ? 'Wszystkie wiadomości — zarówno próby phishingu, jak i bezpieczne maile służbowe — zostały ocenione bezbłędnie. Moduł 1 jest zaliczony.'
                : 'Ćwiczenie praktyczne zostało ukończone i zapisane. Poniżej znajdziesz listę pomyłek z jednozdaniowym wnioskiem do zapamiętania.'
            }
          </p>
        </div>

        ${
          mistakes.length > 0
            ? `
            <section class="review-section">
              <h2 class="portal-h2">Pomyłki do zapamiętania (${mistakes.length})</h2>
              <div class="clean-list">
                ${mistakes
                  .map(
                    ({ mail, dec }) => `
                  <div class="review-item">
                    <div class="clean-row__meta">
                      ${escapeHtml(mail.senderName)} &lt;${escapeHtml(mail.senderEmail)}&gt; · Twoja ocena: ${dec === 'phishing' ? 'Phishing' : 'Bezpieczny'} · Prawidłowo: ${mail.isPhishing ? 'Phishing' : 'Bezpieczny'}
                    </div>
                    <div class="review-item__q">${escapeHtml(mail.subject)}</div>
                    <p class="review-item__exp"><strong>Wniosek:</strong> ${escapeHtml(mail.takeaway)}</p>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </section>
          `
            : ''
        }

        <div class="lesson-nav" style="margin-top:32px;">
          <button type="button" class="eg-btn eg-btn-light-s" data-phishing-reset>
            ${Icons.refresh(15)}
            <span>Powtórz symulator</span>
          </button>

          <div class="lesson-nav__right">
            ${
              isWorkshop
                ? `<button type="button" class="eg-btn eg-btn-light-p" data-open-desk="${escapeHtml(course.id)}">
                    <span>Przejdź do następnego modułu</span>
                    ${Icons.arrowRight(15)}
                  </button>`
                : `<button type="button" class="eg-btn eg-btn-light-s" data-back-to-reading>
                    <span>Wróć do czytanki</span>
                  </button>
                  <button type="button" class="eg-btn eg-btn-light-p" data-start-exam="${escapeHtml(course.id)}">
                    <span>Przejdź do następnej części (Egzamin)</span>
                    ${Icons.arrowRight(15)}
                  </button>`
            }
          </div>
        </div>
      </article>
    `;
  }

  function render(ctx) {
    const step = ctx.phishingState.step || 'intro';
    if (step === 'inbox') return renderInbox(ctx);
    if (step === 'summary') return renderSummary(ctx);
    return renderIntro(ctx);
  }

  window.EuronetApp.Views.phishing = {
    PHISHING_EMAILS,
    render,
  };
})();
