/* ==========================================================================
   Euronet Group Learning Portal — Structured ISO/IEC 27001 & SZBI Data
   ========================================================================== */

(function () {
  window.EuronetPortal = window.EuronetPortal || {};

  const HERO_TRACKS = [
    { label: 'Podstawy SZBI i świadomość pracowników (Awareness)', meta: 'A.6.3 · 35 min', action: 'demo', featured: true },
    { label: 'Odpowiedzialność zarządu w ISO 27001 i NIS2', meta: 'Klauzula 5.1 · 40 min', filter: 'NIS2' },
    { label: 'Kontrola dostępu i zabezpieczenia techniczne IT', meta: 'A.5.15 · 65 min', filter: 'Załącznik A' },
    { label: 'Zarządzanie incydentami i raportowanie 24h / 72h', meta: 'A.5.24 · 55 min', filter: 'NIS2' },
    { label: 'Audyt wewnętrzny SZBI i Deklaracja Stosowania (SoA)', meta: 'Klauzula 9.2 · 85 min', filter: 'Klauzule 4–10' },
  ];

  const TOPIC_STRIP = [
    'ISO/IEC 27001:2022',
    'System Zarządzania Bezpieczeństwem Informacji (SZBI)',
    'Klauzula 7.2 Kompetencje',
    'Klauzula 7.3 Świadomość',
    'Załącznik A',
    'A.6.3 Szkolenia',
    'A.7.7 Czyste biurko',
    'NIS2 / uKSC',
    'RODO',
    'Audyt wewnętrzny',
  ];

  const ROLE_PATHS = [
    {
      meta: 'Klauzula 5.1 · Klauzula 9.3 · NIS2',
      title: 'Zarząd i kierownictwo',
      description:
        'Wymagania przywództwa najwyższego kierownictwa, zatwierdzanie polityki bezpieczeństwa, akceptacja ryzyka oraz obowiązki organów zarządzających w świetle dyrektywy NIS2.',
      filter: 'NIS2',
      cta: 'Zobacz szkolenia dla zarządu',
    },
    {
      meta: 'A.6.3 · A.7.7 · A.6.8',
      title: 'Pracownicy biurowi — Security Awareness',
      description:
        'Codzienne zasady ochrony informacji w biurze i pracy zdalnej: czyste biurko i ekran, klasyfikacja dokumentów, rozpoznawanie phishingu oraz zgłaszanie incydentów.',
      filter: 'Awareness',
      cta: 'Zobacz szkolenia dla pracowników',
    },
    {
      meta: 'Klauzula 6.1 · Klauzula 9.2 · SoA',
      title: 'Pełnomocnicy i audytorzy SZBI',
      description:
        'Metodyka szacowania ryzyka, budowa Deklaracji Stosowania (SoA), planowanie audytów wewnętrznych oraz przygotowanie dowodów zgodności pod audyt certyfikujący.',
      filter: 'Klauzule 4–10',
      cta: 'Zobacz szkolenia dla audytorów',
    },
  ];

  const WORKFLOW_STEPS = [
    {
      meta: 'Krok 01 · Klauzula 7.2',
      title: 'Przypisanie szkoleń do ról w firmie',
      description:
        'Wyznaczasz zakres szkoleń dla zarządu, działów IT, pracowników biurowych i audytorów zgodnie z matrycą kompetencji SZBI.',
    },
    {
      meta: 'Krok 02 · A.6.3',
      title: 'Realizacja krótkich modułów w przeglądarce',
      description:
        'Pracownicy przechodzą zwięzłe lekcje oparte na sytuacjach firmowych i rozwiązują krótki test sprawdzający zrozumienie zasad.',
    },
    {
      meta: 'Krok 03 · Klauzula 7.5',
      title: 'Rejestr ukończeń i certyfikaty pod audyt',
      description:
        'System gromadzi daty ukończenia oraz wyniki testów w jednym zestawieniu gotowym do okazania podczas audytu jednostki certyfikującej.',
    },
  ];

  const DEPT_STATUS = [
    { dept: 'Zarząd i kierownictwo', scope: 'Klauzula 5.1 · NIS2 Art. 20', pct: 100 },
    { dept: 'Dział IT i Infrastruktura', scope: 'A.5.15 · A.8.2 · A.8.15', pct: 94 },
    { dept: 'Operacje i Obsługa Klienta', scope: 'A.6.3 · A.7.7 · A.6.8', pct: 82 },
    { dept: 'Finanse i Administracja', scope: 'A.5.12 · RODO · A.6.3', pct: 76 },
  ];

  const CATALOG_TABS = ['Wszystkie', 'Klauzule 4–10', 'Załącznik A', 'Awareness', 'NIS2'];

  const COURSES = [
    {
      id: 'szbi-podstawy-demo',
      title: 'Podstawy SZBI i bezpieczeństwo stanowiska pracy',
      description:
        'Wprowadzenie do Systemu Zarządzania Bezpieczeństwem Informacji: triada CIA, zasada czystego biurka i ekranu, klasyfikacja dokumentów oraz zgłaszanie incydentów.',
      level: 'Podstawowy',
      duration: '35 min',
      lessonsCount: 4,
      clauses: 'A.6.3, A.7.7, A.6.8',
      categories: ['Awareness', 'Załącznik A', 'Klauzule 4–10'],
      staticProgress: null, // Computed live from DEMO_COURSE
      isDemo: true,
    },
    {
      id: 'zarzad-nis2-przywodztwo',
      title: 'Przywództwo zarządu i odpowiedzialność w ISO 27001 oraz NIS2',
      description:
        'Obowiązki najwyższego kierownictwa wynikające z Klauzuli 5, przegląd zarządzania oraz odpowiedzialność organów zarządzających zgodnie z NIS2 i nowelizacją uKSC.',
      level: 'Podstawowy',
      duration: '40 min',
      lessonsCount: 5,
      clauses: 'Klauzula 5.1, 9.3, NIS2 Art. 20',
      categories: ['NIS2', 'Klauzule 4–10'],
      staticProgress: 100,
      isDemo: false,
    },
    {
      id: 'it-kontrola-dostepu',
      title: 'Kontrola dostępu i zabezpieczenia techniczne dla działów IT',
      description:
        'Wdrażanie zasady najmniejszych uprawnień, nadzór nad kontami uprzywilejowanymi, przeglądy dostępów oraz logowanie zdarzeń pod wymagania audytu technicznego.',
      level: 'Wdrożeniowy',
      duration: '65 min',
      lessonsCount: 7,
      clauses: 'A.5.15, A.8.2, A.8.15',
      categories: ['Załącznik A'],
      staticProgress: 40,
      isDemo: false,
    },
    {
      id: 'awareness-phishing',
      title: 'Rozpoznawanie phishingu i ochrona przed socjotechniką',
      description:
        'Praktyczna analiza fałszywych wiadomości e-mail, weryfikacja zmian numerów rachunków na fakturach oraz bezpieczne korzystanie z uwierzytelniania wieloskładnikowego (MFA).',
      level: 'Podstawowy',
      duration: '30 min',
      lessonsCount: 4,
      clauses: 'A.6.3, A.5.7, A.6.8',
      categories: ['Awareness', 'Załącznik A'],
      staticProgress: 100,
      isDemo: false,
    },
    {
      id: 'incydenty-nis2-ksc',
      title: 'Zarządzanie incydentami i raportowanie 24h / 72h (NIS2 i RODO)',
      description:
        'Klasyfikacja incydentów poważnych, dotrzymanie terminów raportowania do właściwego CSIRT i UODO, zabezpieczanie dowodów cyfrowych oraz plany ciągłości działania.',
      level: 'Wdrożeniowy',
      duration: '55 min',
      lessonsCount: 6,
      clauses: 'A.5.24, A.5.28, NIS2 Art. 23',
      categories: ['NIS2', 'Załącznik A'],
      staticProgress: 40,
      isDemo: false,
    },
    {
      id: 'audyt-wewnetrzny-soa',
      title: 'Audyt wewnętrzny SZBI i Deklaracja Stosowania (SoA)',
      description:
        'Planowanie programu audytów wewnętrznych, zbieranie obiektywnych dowodów zgodności z Klauzulami 4–10, dokumentowanie niezgodności i weryfikacja działań korygujących.',
      level: 'Zaawansowany',
      duration: '85 min',
      lessonsCount: 8,
      clauses: 'Klauzula 6.1.3, 9.2, 10.2',
      categories: ['Klauzule 4–10'],
      staticProgress: 0,
      isDemo: false,
    },
  ];

  const DEMO_COURSE = {
    slug: 'szbi-podstawy-demo',
    title: 'Podstawy SZBI i bezpieczeństwo stanowiska pracy',
    defaultLessonId: 'czyste-biurko',
    initialCompletedIds: ['wprowadzenie-szbi'],
    modules: [
      {
        title: 'Moduł 1 · Podstawy SZBI',
        lessons: [
          {
            id: 'wprowadzenie-szbi',
            number: '1.1',
            title: 'Wprowadzenie do SZBI i triady CIA',
            meta: 'ISO/IEC 27001:2022 · Klauzula 4.4, 7.3 · Czas czytania: 6 min',
            lead:
              'System Zarządzania Bezpieczeństwem Informacji (SZBI) porządkuje zasady ochrony firmowych danych niezależnie od ich formy — elektronicznej, chmurowej czy papierowej.',
            heading: 'Trzy podstawowe atrybuty bezpieczeństwa informacji',
            paragraphs: [
              'Wymagania normy ISO/IEC 27001 dotyczą całej organizacji, nie tylko działu IT. Każda osoba mająca dostęp do dokumentów, poczty lub systemów firmowych odpowiada za utrzymanie poufności, integralności i dostępności informacji.',
            ],
            rules: [
              {
                num: '01',
                title: 'Poufność (Confidentiality)',
                text: 'Informacje takie jak umowy klientów, dane osobowe czy konfiguracje sieciowe są dostępne wyłącznie dla osób posiadających nadane uprawnienia.',
              },
              {
                num: '02',
                title: 'Integralność (Integrity)',
                text: 'Dane pozostają dokładne i kompletne — chronione przed nieautoryzowaną lub przypadkową modyfikacją (np. zmianą numeru rachunku na fakturze).',
              },
              {
                num: '03',
                title: 'Dostępność (Availability)',
                text: 'Uprawnieni użytkownicy mogą korzystać z systemów i dokumentów zawsze wtedy, gdy wymaga tego realizacja procesów biznesowych.',
              },
            ],
            scenario: {
              title: 'Przykład z praktyki firmy — co zrobić w tej sytuacji?',
              text: 'Nowy podwykonawca prosi o przesłanie dokumentacji technicznej na prywatny adres e-mail, aby przyspieszyć wycenę przed podpisaniem umowy o zachowaniu poufności (NDA).',
              answer:
                'Wstrzymaj wysyłkę do czasu zawarcia NDA i przekaż pliki wyłącznie zatwierdzonym kanałem firmowym. Pominięcie tej zasady narusza poufność i uniemożliwia wykazanie kontroli nad aktywami informacyjnymi podczas audytu.',
            },
            quiz: [
              {
                id: 'q-1-1',
                question: 'Który filar triady CIA zostaje naruszony, gdy nieuprawniona osoba zmieni numer konta bankowego na fakturze PDF?',
                options: [
                  { key: 'A.', text: 'Dostępność — plik otwiera się z opóźnieniem.' },
                  { key: 'B.', text: 'Integralność — treść dokumentu została zmodyfikowana bez autoryzacji.' },
                  { key: 'C.', text: 'Żaden, jeżeli dokument przesłano szyfrowanym połączeniem.' },
                ],
                correctIndex: 1,
                explanation:
                  'Integralność oznacza ochronę dokładności i kompletności danych. Nieautoryzowana zmiana treści bezpośrednio narusza integralność.',
              },
            ],
          },
        ],
      },
      {
        title: 'Moduł 2 · Ochrona stanowiska i dokumentów',
        lessons: [
          {
            id: 'czyste-biurko',
            number: '2.1',
            title: 'Zasada czystego biurka i czystego ekranu',
            meta: 'ISO/IEC 27001:2022 · A.7.7, A.6.3 · Czas czytania: 8 min',
            lead:
              'Zabezpieczenie A.7.7 ogranicza ryzyko nieautoryzowanego wglądu w dokumenty papierowe, nośniki wymienne i otwarte sesje systemowe w biurze, podczas pracy zdalnej oraz w podróży służbowej.',
            heading: 'Cztery zasady codziennej pracy przy stanowisku',
            paragraphs: [
              'Nawet poprawnie skonfigurowane zapory sieciowe i systemy EDR nie ochronią informacji, jeśli odblokowany laptop stoi bez nadzoru, a wydruk umowy pozostaje na współdzielonej drukarce. W przestrzeni biurowej regularnie przebywają goście, kurierzy oraz ekipy serwisowe.',
            ],
            rules: [
              {
                num: '01',
                title: 'Blokuj ekran przy każdym odejściu od komputera',
                text: 'Stosuj skrót Win + L (Windows) lub Ctrl + Cmd + Q (macOS) nawet na czas krótkiej przerwy. Automatyczna blokada po bezczynności stanowi wyłącznie zabezpieczenie zapasowe.',
              },
              {
                num: '02',
                title: 'Zabezpieczaj wydruki i dokumenty papierowe',
                text: 'Odbieraj dokumenty niezwłocznie z drukarki (najlepiej z użyciem wydruku na kartę/PIN), a po zakończeniu dnia chowaj umowy i notatki do zamykanej szafki.',
              },
              {
                num: '03',
                title: 'Niszcz niepotrzebne wydruki w sposób trwały',
                text: 'Dokumenty zawierające dane klientów, finansowe lub techniczne wyrzucaj wyłącznie do niszczarki albo zamykanego pojemnika na dokumentację poufną — nigdy do zwykłego kosza.',
              },
              {
                num: '04',
                title: 'Chroń ekran podczas spotkań i pracy mobilnej',
                text: 'W pociągu lub przestrzeni publicznej używaj filtra prywatyzującego, a przed udostępnieniem ekranu na spotkaniu wyłącz podgląd powiadomień poczty i komunikatorów.',
              },
            ],
            scenario: {
              title: 'Przykład z praktyki firmy — co zrobić w tej sytuacji?',
              text: 'Wracasz ze spotkania i zauważasz na współdzielonej drukarce biurowej wydruk zestawienia danych kontaktowych klientów oraz harmonogramu prac IT. W korytarzu przebywa w tym czasie zewnętrzny serwisant.',
              answer:
                'Natychmiast zabezpiecz wydruk (odwróć tekstem do dołu bez czytania szczegółów), przekaż właścicielowi dokumentu lub zdeponuj w zamykanej szafce, a zdarzenie zgłoś w wewnętrznym rejestrze jako naruszenie zasady czystego biurka (A.7.7).',
            },
            quiz: [
              {
                id: 'q-2-1',
                question: 'Odchodzisz od biurka na 3 minuty, a komputer ma ustawioną automatyczną blokadę po 5 minutach. Jak należy postąpić?',
                options: [
                  { key: 'A.', text: 'Zostawić ekran otwarty — 3 minuty to zbyt krótko na realne zagrożenie.' },
                  { key: 'B.', text: 'Zablokować ekran ręcznie przed odejściem (Win + L lub Ctrl + Cmd + Q).' },
                  { key: 'C.', text: 'Zminimalizować okna aplikacji i wyłączyć sam monitor.' },
                ],
                correctIndex: 1,
                explanation:
                  'Zabezpieczenie A.7.7 wymaga blokowania sesji za każdym razem, gdy stanowisko pozostaje bez nadzoru. Samo wyłączenie monitora nie blokuje dostępu do systemu.',
              },
              {
                id: 'q-2-2',
                question: 'Co należy zrobić z roboczym wydrukiem zawierającym wycenę i dane kontaktowe klienta?',
                options: [
                  { key: 'A.', text: 'Przedrzeć na pół i wrzucić do kosza na papier przy biurku.' },
                  { key: 'B.', text: 'Zniszczyć w niszczarce lub umieścić w zamykanym pojemniku na dokumenty poufne.' },
                  { key: 'C.', text: 'Wykorzystać odwrotną stronę jako brudnopis na kolejnym spotkaniu.' },
                ],
                correctIndex: 1,
                explanation:
                  'Dokumenty wewnętrzne i poufne wymagają trwałego zniszczenia uniemożliwiającego odtworzenie informacji.',
              },
            ],
          },
          {
            id: 'klasyfikacja-dokumentow',
            number: '2.2',
            title: 'Klasyfikacja dokumentów i obieg informacji',
            meta: 'ISO/IEC 27001:2022 · A.5.12, A.5.13 · Czas czytania: 7 min',
            lead:
              'Nadawanie czytelnej klasyfikacji (A.5.12) oraz etykietowanie plików (A.5.13) sprawia, że każdy odbiorca natychmiast wie, jak przechowywać i udostępniać dany dokument.',
            heading: 'Cztery poziomy klasyfikacji w organizacji',
            paragraphs: [
              'Za klasyfikację odpowiada autor lub właściciel biznesowy już w momencie utworzenia pliku. W razie wątpliwości przyjmij wyższy poziom ochrony.',
            ],
            rules: [
              {
                num: '01',
                title: 'Publiczne',
                text: 'Materiały oficjalnie zatwierdzone do publikacji zewnętrznej: treści strony www, katalogi otwarte i komunikaty prasowe.',
              },
              {
                num: '02',
                title: 'Wewnętrzne (poziom domyślny)',
                text: 'Standardowe procedury, notatki zespołowe i harmonogramy projektowe. Dokumenty bez etykiety traktuj co najmniej jako wewnętrzne.',
              },
              {
                num: '03',
                title: 'Poufne',
                text: 'Umowy, dane osobowe, raporty finansowe oraz dokumentacja architektury IT — dostęp ograniczony do uprawnionych osób i szyfrowany transfer.',
              },
              {
                num: '04',
                title: 'Ściśle poufne',
                text: 'Klucze kryptograficzne, raporty z testów bezpieczeństwa i strategiczne dokumenty zarządu — dostęp imienny i rejestrowany.',
              },
            ],
            scenario: {
              title: 'Przykład z praktyki firmy — co zrobić w tej sytuacji?',
              text: 'Przygotowujesz ofertę serwisową zawierającą schemat sieci klienta i indywidualne rabaty. Dokument nie posiada jeszcze oznaczenia poufności.',
              answer:
                'Oznacz dokument jako „Poufne” w nagłówku/stopce pliku oraz prześlij go szyfrowanym kanałem z wygasającym linkiem lub zaszyfrowanym archiwum z hasłem przekazanym osobnym kanałem (np. SMS).',
            },
            quiz: [
              {
                id: 'q-2-3',
                question: 'Jaką klasę należy przyjąć domyślnie dla firmowego dokumentu roboczego, który nie został jawnie oznaczony jako publiczny?',
                options: [
                  { key: 'A.', text: 'Publiczne — dopóki właściciel nie wskaże inaczej.' },
                  { key: 'B.', text: 'Wewnętrzne — dokumentu nie wolno swobodnie udostępniać poza firmę.' },
                  { key: 'C.', text: 'Dokument roboczy nie podlega zasadom klasyfikacji.' },
                ],
                correctIndex: 1,
                explanation:
                  'Zgodnie z A.5.12 materiały nieoznaczone jako publiczne traktuje się domyślnie co najmniej jako wewnętrzne.',
              },
            ],
          },
        ],
      },
      {
        title: 'Moduł 3 · Incydenty bezpieczeństwa',
        lessons: [
          {
            id: 'zglaszanie-incydentow',
            number: '3.1',
            title: 'Klasyfikacja i zgłaszanie incydentów w 3 krokach',
            meta: 'ISO/IEC 27001:2022 · A.6.8, A.5.24 · Czas czytania: 8 min',
            lead:
              'Incydentem bezpieczeństwa jest zarówno cyberatak, jak i niezamierzona pomyłka — np. omyłkowa wysyłka pliku do złego odbiorcy lub utrata służbowego telefonu.',
            heading: 'Procedura zgłoszenia incydentu w 3 krokach',
            paragraphs: [
              'Szybkie zgłoszenie pozwala ograniczyć skutki zdarzenia i dotrzymać ustawowych terminów raportowania (24 godziny dla wczesnego ostrzeżenia NIS2 oraz 72 godziny dla naruszeń RODO). W organizacji obowiązuje kultura zgłaszania bez obwiniania.',
            ],
            rules: [
              {
                num: '01',
                title: 'Zabezpiecz stanowisko i zachowaj ślady',
                text: 'Przy podejrzeniu złośliwego oprogramowania odłącz urządzenie od sieci (Wi-Fi / kabel), ale nie usuwaj podejrzanych wiadomości ani logów i nie restartuj pochopnie systemu.',
              },
              {
                num: '02',
                title: 'Zgłoś zdarzenie oficjalnym kanałem w ciągu 15 minut',
                text: 'Przekaż informację do Service Desk lub zespołu ds. bezpieczeństwa IT. Podaj godzinę zdarzenia, opis sytuacji oraz zakres potencjalnie dotkniętych danych.',
              },
              {
                num: '03',
                title: 'Pozostaw komunikację zewnętrzną uprawnionemu zespołowi',
                text: 'Ocenę prawną oraz oficjalne powiadomienie klientów, UODO lub CSIRT prowadzi wyłącznie wyznaczony koordynator incydentów we współpracy z zarządem.',
              },
            ],
            scenario: {
              title: 'Przykład z praktyki firmy — co zrobić w tej sytuacji?',
              text: 'Omyłkowo wysłałeś arkusz z danymi kontaktowymi klientów do innego kontrahenta. Odbiorca odpisał, że usunął wiadomość, więc zastanawiasz się, czy trzeba to jeszcze zgłaszać.',
              answer:
                'Tak — zdarzenie musi zostać zgłoszone niezwłocznie zgodnie z A.6.8. Deklaracja odbiorcy nie zwalnia organizacji z rejestracji incydentu i oceny ryzyka pod kątem obowiązków RODO (72h).',
            },
            quiz: [
              {
                id: 'q-3-1',
                question: 'Jakie działanie należy podjąć jako pierwsze przy podejrzeniu złośliwego oprogramowania na służbowym laptopie?',
                options: [
                  { key: 'A.', text: 'Wykasować historię przeglądarki, usunąć podejrzanego maila i zrestartować komputer.' },
                  { key: 'B.', text: 'Odłączyć komputer od sieci bez zacierania śladów i niezwłocznie powiadomić dział IT / bezpieczeństwa.' },
                  { key: 'C.', text: 'Skopiować dokumenty na prywatny pendrive, a zgłoszenie wysłać następnego dnia.' },
                ],
                correctIndex: 1,
                explanation:
                  'Odłączenie od sieci zatrzymuje rozprzestrzenianie zagrożenia, a zachowanie śladów umożliwia analizę zdarzenia (A.5.28).',
              },
            ],
          },
        ],
      },
    ],
  };

  window.EuronetPortal.Data = {
    HERO_TRACKS,
    TOPIC_STRIP,
    ROLE_PATHS,
    WORKFLOW_STEPS,
    DEPT_STATUS,
    CATALOG_TABS,
    COURSES,
    DEMO_COURSE,
  };
})();
