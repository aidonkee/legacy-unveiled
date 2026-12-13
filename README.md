# Legacy Exhumator

AI-платформа для безопасной миграции устаревшего кода (PHP, jQuery, MySQL) на React, TypeScript и Supabase.

План работ и статус: [`PLAN.md`](PLAN.md). Правила для агентов: [`CLAUDE.md`](CLAUDE.md).

## Структура

```
apps/web          фронтенд (React + Vite)
apps/api          HTTP API (Express + TypeScript)
apps/worker       обработчик очереди задач (pg-boss)
packages/shared   общие схемы zod, коды ошибок, проверка конфигурации
supabase/         конфигурация и миграции Supabase
scripts/          скрипты разработки
```

## Локальный запуск

Нужны Node.js 22.12+ и запущенный Docker (локальный Supabase работает в контейнерах).

```bash
npm ci
npm run dev
```

`npm run dev` поднимает локальный Supabase (при первом запуске скачивает образы), затем API на `http://127.0.0.1:3001`, воркер и фронтенд на `http://127.0.0.1:8080`. Параметры подключения к Supabase подставляются автоматически. Проверка: `curl http://127.0.0.1:3001/api/health`.

Чтобы запускать приложения по отдельности, скопируйте `.env.example` в `.env` в каждом из `apps/*` и заполните. Без обязательных переменных процесс не стартует и печатает список проблем.

## Проверки

```bash
npm run typecheck          # TypeScript во всех пакетах
npm run lint               # ESLint, ноль предупреждений
npm test                   # unit-тесты
npm run test:integration   # интеграционные тесты на локальном Supabase
npm run e2e                # Playwright
npm run build              # сборка всех приложений
```

## База данных

```bash
npm run db:start    # поднять локальный Supabase
npm run db:reset    # пересоздать базу и применить миграции
npm run db:new -- <имя>   # новая миграция в supabase/migrations
npm run db:types    # сгенерировать TS-типы схемы в packages/shared
```
