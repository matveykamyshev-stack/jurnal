# Подключение базы данных Supabase

Электронный журнал курсантов использует PostgreSQL. Supabase — это готовый PostgreSQL в облаке, который можно связать с вашим репозиторием на GitHub.

## Шаг 1. Создайте проект в Supabase

1. Зайдите на [https://supabase.com](https://supabase.com) и войдите в аккаунт (можно через GitHub, так как они связаны).
2. Нажмите **«New Project»**.
3. Выберите организацию, придумайте имя проекта (например `cadets-journal`).
4. Придумайте **пароль для базы данных** — запомните его, он понадобится в `.env`.
5. Выберите регион ближе к вам.
6. Нажмите **«Create new project»** и подождите, пока проект готов (около 1–2 минут).

## Шаг 2. Получите данные подключения

1. В панели управления Supabase перейдите в **Settings → Database**.
2. Скопируйте значения:
   - **Host** — например `db.abcd1234.supabase.co`
   - **Port** — `5432`
   - **Database name** — `postgres`
   - **User** — `postgres`
   - **Password** — тот, что вы придумали на Шаге 1

## Шаг 3. Настройте `.env` в проекте

1. В папке `cadets-journal/backend` скопируйте `.env.example` в `.env`:
   ```powershell
   copy .env.example .env
   ```
2. Откройте `.env` и заполните реальные значения из Supabase:
   ```
   DB_HOST=db.abcd1234.supabase.co
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=ваш_пароль_из_supabase
   DB_NAME=postgres
   DB_SSL_MODE=require
   ```
3. Смените `JWT_SECRET` на свою длинную случайную строку.
4. Укажите `CORS_ORIGIN` — адрес вашего фронтенда (например `http://localhost:3000` или адрес на GitHub Pages/Vercel).

## Шаг 4. Примените миграции (создайте таблицы)

1. В панели Supabase перейдите в **SQL Editor** (слева в меню).
2. Нажмите **«New query»**.
3. Скопируйте всё содержимое файла:
   - `backend/migrations/001_init_schema.sql` — вставьте и нажмите **Run**.
   - `backend/migrations/002_seed_data.sql` — вставьте и нажмите **Run** (создаст демо-данные и 100 кодов активации).

После этого в базе появятся таблицы: `groups`, `cadets`, `users`, `activation_codes`, `subjects`, `grades`, `tasks`, `task_completions`, `rewards_catalog`, `reward_exchanges`, `punishment_types`, `punishments`, `star_history`, `duties`, `duty_completions`, `action_log`, `notifications`.

## Шаг 5. Установите зависимости и запустите бэкенд

В терминале на вашем компьютере:

```powershell
cd C:\Users\User\Desktop\223jur\cadets-journal/backend
npm install
node seed.js      # установит хеши паролей для тестовых учётных записей
npm run dev       # запустит сервер на http://localhost:5000
```

Тестовые учётные записи (пароль по умолчанию: `Password123!`):
- `admin1` — Администратор
- `senior1` — Старшая группа
- `cadet1` … `cadet11` — Курсанты

## Шаг 6. Откройте фронтенд

Откройте `frontend/index.html` в браузере. Убедитесь, что `CORS_ORIGIN` в `.env` бэкенда соответствует адресу, с которого открыт фронтенд.

## Безопасность

- Файл `.env` **не загружается в GitHub** (уже в `.gitignore`).
- Никогда не присылайте пароль от Supabase или JWT_SECRET в чат.
- Пароли пользователей хранятся в базе только в виде bcrypt-хешей.

## Проверка подключения

После запуска бэкенда откройте в браузере:
```
http://localhost:5000/api/health
```
Должен ответить:
```json
{ "status": "ok", "db": "connected" }
```
