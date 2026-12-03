export interface DocArticle {
  slug: string;
  title: string;
  category: string;
  badge?: string;
  content: string;
}

export const DOCS_ARTICLES: DocArticle[] = [
  {
    slug: 'overview',
    title: 'Швидкий старт та Base URL',
    category: 'Швидкий старт',
    content: `# Швидкий старт та Base URL

**numo** — це швидка мультикористувацька веб-аналітика на **Cloudflare Workers + D1**, створена без cookies та важких залежностей.

## Base URL

\`\`\`http
Base URL: {{ORIGIN}}/v1
\`\`\`

## Основні можливості

- **Мультисайтовість та мультиакаунтність**: кожен користувач (через **Clerk**) бачить виключно свої сайти, лінки, цілі та API-токени.
- **Легкий трекер (\`/script.js\`)**: ~1.6 KB у gzip, автоматично ловить SPA-переходи, реферери та всі 5 UTM-міток.
- **Без cookies**: щоденний анонімний \`visitor_hash\` (SHA-256) без збереження сирих IP-адрес.
- **Геолокація з Edge**: країна, регіон та місто беруться нативно з \`request.cf\`.
- **Вбудований MCP Server (\`/mcp\`)**: підключення Cursor, Claude Desktop чи Antigravity до вашої аналітики.`,
  },
  {
    slug: 'tracker',
    title: 'Встановлення трекера',
    category: 'Трекер',
    content: `# Встановлення трекера \`script.js\`

Додайте цей тег у \`<head>\` вашого сайту (ID сайту можна скопіювати у розділі **Сайти**):

\`\`\`html
<script
  defer
  src="{{ORIGIN}}/script.js"
  data-website-id="YOUR_WEBSITE_ID"
></script>
\`\`\`

## Додаткові атрибути

| Атрибут | Опис |
| :--- | :--- |
| \`data-website-id\` | Обов'язковий UUID вашого сайту в **numo** |
| \`data-host-url\` | Кастомний URL сервера (за замовчуванням береться з \`src\`) |
| \`data-allow-local="true"\` | Дозволити збір подій на \`localhost\` під час тестування |

## Ігнорування власних візитів

Щоб не накручувати перегляди у своєму браузері, увімкніть перемикач у **Налаштуваннях** або виконайте в консолі:

\`\`\`js
localStorage.setItem('numo.disabled', '1');
\`\`\``,
  },
  {
    slug: 'utm',
    title: 'Відстеження UTM-міток',
    category: 'Трекер',
    content: `# Відстеження UTM-міток

Трекер автоматично зчитує всі 5 стандартних UTM-параметрів з URL при кожному перегляді сторінки:

- \`utm_source\` (напр. \`twitter\`, \`telegram\`, \`google\`)
- \`utm_medium\` (напр. \`social\`, \`cpc\`, \`email\`)
- \`utm_campaign\` (напр. \`launch_2026\`)
- \`utm_term\`
- \`utm_content\`

## Приклад посилання

\`\`\`text
https://yoursite.com/pricing?utm_source=telegram&utm_medium=post&utm_campaign=spring_launch
\`\`\`

Усі дані автоматично групуються у розділі **Трафік та UTM** і доступні для фільтрації по кліку на будь-яку кампанію.`,
  },
  {
    slug: 'events',
    title: 'Кастомні події та цілі',
    category: 'Трекер',
    content: `# Кастомні події та цілі

## 1. Через HTML-атрибут (без JS)

\`\`\`html
<button data-numo-event="signup" data-numo-event-plan="pro">
  Зареєструватися
</button>
\`\`\`

## 2. Через JavaScript API

\`\`\`js
window.numo?.track('purchase', {
  plan: 'pro',
  amount: 29,
});
\`\`\`

У розділі **Події та Цілі** ви можете створити конверсійну ціль типу \`event\` або \`url\` (напр. \`/thank-you\`), щоб рахувати кількість конверсій.`,
  },
  {
    slug: 'auth',
    title: 'Авторизація та API-токени',
    category: 'API та MCP',
    content: `# Авторизація та API-токени

Для веб-інтерфейсу **numo** використовує **Clerk** (JWT перевіряється на Edge через JWKS). Для зовнішніх скриптів, Telegram-ботів та **MCP** використовуються персональні API-токени (\`numo_...\`).

## Передача токена

\`\`\`bash
curl -X GET "{{ORIGIN}}/v1/websites" \\
  -H "Authorization: Bearer numo_your_api_key_here"
\`\`\`

Створити або відкликати токен можна у розділі **API Токени** (іконка ключа внизу сайдбара).`,
  },
  {
    slug: 'endpoints',
    title: 'Ендпоінти /v1/*',
    category: 'API та MCP',
    content: `# Основні ендпоінти \`/v1/*\`

Повна OpenAPI 3.1 специфікація доступна за адресою: [\`/v1/openapi.json\`]({{ORIGIN}}/v1/openapi.json).

| Метод | Шлях | Опис |
| :--- | :--- | :--- |
| \`GET\` | \`/v1/health\` | Статус Worker та бази D1 |
| \`POST\` | \`/v1/collect\` | Прийом подій від трекера (публічний) |
| \`GET / POST\` | \`/v1/websites\` | Список та створення сайтів |
| \`GET\` | \`/v1/analytics/overview\` | KPI (pageviews, visitors, bounceRate) + графік |
| \`GET\` | \`/v1/analytics/traffic\` | Сторінки, реферери та UTM-розбивка |
| \`GET\` | \`/v1/analytics/audience\` | Країни, міста, пристрої, браузери |
| \`GET\` | \`/v1/analytics/realtime\` | Активні відвідувачі за останні 5 хв |
| \`GET / POST\` | \`/v1/links\` | Короткі посилання (\`/go/:slug\`) |
| \`GET\` | \`/v1/share/:slug\` | Публічна статистика сайту |`,
  },
  {
    slug: 'mcp',
    title: 'Numo MCP Server (AI Асистент)',
    category: 'API та MCP',
    badge: 'AI / MCP',
    content: `# Numo MCP Server (AI Асистент)

Хмарний сервер протоколу **Model Context Protocol (MCP)** підключає веб-аналітику **numo** безпосередньо до AI-асистентів у **Cursor IDE**, **Claude Desktop**, **Windsurf**, **Zed** або **Antigravity**.

Сервер працює в **глобальному режимі акаунта (Account-Level Scope)**: AI бачить усі ваші сайти, статистику в реальному часі, UTM-кампанії та конверсії цілей.

---

## Де взяти токен для підключення

1. Перейдіть у розділ **Профіль та API Токени** (іконка ключа у нижньому лівому куті бічної панелі).
2. Натисніть **New API Key** — токен (\`numo_...\`) показується **лише один раз**.

> **Як це працює:** сервер зберігає лише SHA-256 хеш токена, а не сам токен.

## Конфігурація клієнта

\`\`\`json
{
  "mcpServers": {
    "numo": {
      "url": "{{ORIGIN}}/mcp",
      "headers": {
        "Authorization": "Bearer numo_your_api_key_here"
      }
    }
  }
}
\`\`\`

---

## Доступні інструменти (Tools)

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">TOOL</span> list_websites — Список усіх сайтів</summary>

Повертає перелік усіх сайтів вашого акаунта з ID, доменами та посиланнями публічного доступу.

\`\`\`json
{
  "name": "list_websites",
  "arguments": {}
}
\`\`\`
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">TOOL</span> get_overview — Загальні KPI та графік</summary>

Повертає перегляди, унікальних відвідувачів, візити, bounce rate та таймсерію за період \`24h\`, \`7d\`, \`30d\` або \`90d\`.

\`\`\`json
{
  "name": "get_overview",
  "arguments": {
    "websiteId": "all",
    "range": "7d"
  }
}
\`\`\`
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">TOOL</span> get_realtime — Активні відвідувачі (5 хв)</summary>

Показує кількість відвідувачів прямо зараз та стрічку останніх подій.

\`\`\`json
{
  "name": "get_realtime",
  "arguments": {
    "websiteId": "all"
  }
}
\`\`\`
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">TOOL</span> get_traffic_and_utm — Трафік та UTM-кампанії</summary>

Повертає топ сторінок, реферерів та повну розбивку за \`utm_source\`, \`utm_medium\`, \`utm_campaign\`, \`utm_term\`, \`utm_content\`.

\`\`\`json
{
  "name": "get_traffic_and_utm",
  "arguments": {
    "websiteId": "all",
    "range": "30d"
  }
}
\`\`\`
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">TOOL</span> get_events — Кастомні події та цілі</summary>

Повертає лічильники кастомних подій і конверсії по налаштованих цілях.

\`\`\`json
{
  "name": "get_events",
  "arguments": {
    "websiteId": "all",
    "range": "30d"
  }
}
\`\`\`
</details>`,
  },
];
