import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePreferences } from '@/lib/preferences';

interface PrivacyPageProps {
  onBack: () => void;
}

export function PrivacyPage({ onBack }: PrivacyPageProps) {
  const { lang, setLang, theme, toggleTheme } = usePreferences();
  const uk = lang === 'uk';

  const sections = uk
    ? [
        {
          title: '1. Про сервіс',
          paragraphs: [
            'numo — це легка та приватна веб-аналітика, розгорнута на Cloudflare Workers та Cloudflare D1. Сервіс дозволяє власникам сайтів відстежувати перегляди сторінок, джерела трафіку, UTM-мітки, пристрої та цілі без вторгнення в приватність відвідувачів.',
          ],
        },
        {
          title: '2. Які дані ми збираємо та зберігаємо',
          paragraphs: [
            'Акаунт власника сайту: через сервіс автентифікації Clerk ми отримуємо ваш email, ім’я (якщо вказано) та унікальний ідентифікатор користувача. Паролі на стороні numo не зберігаються.',
            'API-ключі: персональні токени доступу (numo_...) зберігаються виключно у вигляді криптографічного SHA-256 хешу — початковий ключ показується лише один раз під час створення.',
            'Події аналітики на підключених сайтах: URL сторінки, заголовок, реферер, UTM-параметри, країна/місто з мережевих заголовків Cloudflare, тип пристрою, браузер, ОС, розмір екрана, мова браузера та кастомні події.',
            'Ідентифікація сесій: для підрахунку унікальних відвідувачів та візитів формується анонімний добовий SHA-256 хеш на основі сайту, IP, User-Agent і поточної дати. Сирий IP ніде не зберігається і не може бути відновлений.',
          ],
        },
        {
          title: '3. Cookies та локальне сховище',
          paragraphs: [
            'Для відвідувачів сайтів, на яких встановлено трекер numo, cookies не використовуються. Єдине звернення до localStorage можливе для перевірки прапорця opt-out (numo.disabled = "1"), якщо користувач сам вимкнув трекінг.',
            'У самій панелі керування numo (для авторизованих власників сайтів) використовуються технічні сесійні cookies Clerk, а також localStorage для збереження обраної мови (UK/EN) та теми (світла/темна).',
          ],
        },
        {
          title: '4. Треті сторони та інфраструктура',
          paragraphs: [
            'Ми передаємо мінімум даних двом інфраструктурним постачальникам: Clerk (автентифікація та сесії) і Cloudflare (Workers, Static Assets, база даних D1).',
            'Ми не продаємо, не здаємо в оренду та не передаємо зібрану аналітику рекламним мережам, брокерам даних чи стороннім трекерам.',
          ],
        },
        {
          title: '5. Зберігання та видалення даних',
          paragraphs: [
            'Ви можете в будь-який момент видалити окремий сайт (разом з усіма його подіями, сесіями, цілями та короткими посиланнями) або відкликати API-ключі безпосередньо в панелі керування numo.',
            'Щоб повністю видалити акаунт та всі пов’язані дані, напишіть нам — ми виконаємо запит протягом 30 днів.',
          ],
        },
        {
          title: '6. Контакти',
          paragraphs: [
            'Питання щодо цієї політики або ваших даних: support@ihornone.site.',
            'Дата набуття чинності: 3 грудня 2026 року. Якщо політика зміниться, ми оновимо цю сторінку.',
          ],
        },
      ]
    : [
        {
          title: '1. About the Service',
          paragraphs: [
            'numo is a lightweight, privacy-first web analytics platform running on Cloudflare Workers and Cloudflare D1. It helps website owners measure pageviews, traffic sources, UTM campaigns, devices, and goals without invading visitor privacy.',
          ],
        },
        {
          title: '2. Data We Collect and Store',
          paragraphs: [
            'Account data: via Clerk authentication, we store your email address, name (if provided), and unique user ID. Passwords are never stored by numo.',
            'API keys: personal access tokens (numo_...) are stored exclusively as SHA-256 cryptographic hashes — the raw token is shown once upon creation.',
            'Website analytics events: page URL, title, referrer, UTM parameters, country/city derived from Cloudflare edge headers, device type, browser, OS, screen resolution, browser language, and custom events.',
            'Session identification: unique visitors and visits are counted using an anonymous daily SHA-256 hash combining the site ID, IP, User-Agent, and current date. Raw IP addresses are never stored and cannot be reconstructed.',
          ],
        },
        {
          title: '3. Cookies & Local Storage',
          paragraphs: [
            'No cookies are set for visitors on websites tracked by numo. The tracker only checks localStorage for an optional opt-out flag (numo.disabled = "1") if a visitor chooses to disable tracking.',
            'Inside the numo dashboard itself (for signed-in site owners), Clerk uses strictly necessary session cookies, and localStorage stores your language (UK/EN) and theme (light/dark) preferences.',
          ],
        },
        {
          title: '4. Third Parties & Infrastructure',
          paragraphs: [
            'We rely on a minimal set of infrastructure providers: Clerk (authentication and sessions) and Cloudflare (Workers, Static Assets, and D1 database).',
            'We never sell, rent, or share analytics data with ad networks, data brokers, or third-party trackers.',
          ],
        },
        {
          title: '5. Data Retention & Deletion',
          paragraphs: [
            'You can delete any website (along with all associated events, sessions, goals, and short links) or revoke API keys at any time directly from the numo dashboard.',
            'To permanently delete your account and all associated records, contact us below and we will fulfill your request within 30 days.',
          ],
        },
        {
          title: '6. Contact',
          paragraphs: [
            'Questions about this policy or your data: support@ihornone.site.',
            'Effective date: December 3, 2026. If this policy changes, we will update this page.',
          ],
        },
      ];

  return (
    <div className="min-h-screen w-full bg-background text-foreground">
      <header className="sticky top-0 z-20 flex h-12 w-full items-center justify-between border-b border-border/60 bg-background/95 px-6 backdrop-blur sm:px-10 lg:px-16">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 gap-1.5 text-xs">
            <ArrowLeft className="size-3.5" />
            {uk ? 'Назад до панелі' : 'Back to dashboard'}
          </Button>
          <span className="hidden h-4 w-px bg-border sm:inline-block" />
          <span className="hidden text-xs font-medium text-muted-foreground sm:inline-block">
            numo
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLang(uk ? 'en' : 'uk')}
            className="h-8 px-2.5 text-xs font-medium"
          >
            {uk ? 'UK' : 'EN'}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            className="size-8"
            aria-label={uk ? 'Змінити тему' : 'Toggle theme'}
          >
            {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
          </Button>
        </div>
      </header>

      <main className="w-full px-6 py-10 sm:px-10 lg:px-16">
        <div className="border-b border-border/60 pb-8">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {uk ? 'Політика конфіденційності' : 'Privacy Policy'}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {uk
              ? 'Коротко: numo не використовує cookies для відстеження відвідувачів, не зберігає сирі IP-адреси та не передає дані рекламним мережам. Уся аналітика будується на щоденних анонімних SHA-256 хешах.'
              : 'In short: numo does not use tracking cookies, never stores raw IP addresses, and never shares data with ad networks. All analytics rely on daily anonymous SHA-256 hashes.'}
          </p>
        </div>

        <div className="mt-10 space-y-10">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                {section.title}
              </h2>
              <div className="mt-3 space-y-3">
                {section.paragraphs.map((p) => (
                  <p key={p.slice(0, 32)} className="text-base leading-7 text-muted-foreground">
                    {p}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
