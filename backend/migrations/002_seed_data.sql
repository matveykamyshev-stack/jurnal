-- ================================================================
-- Миграция 002 — вымышленные демонстрационные данные
-- ВНИМАНИЕ: все персональные данные вымышленные. Реальные данные не используются.
-- Применение: psql -U <user> -d <db> -f migrations/002_seed_data.sql
-- ================================================================

-- Группы
INSERT INTO groups (name, course, specialty) VALUES
 ('223-В', 2, 'Военное образование'),
 ('224-А', 2, 'Радиоэлектронная борьба'),
 ('225-Б', 3, 'Зенитные ракетные войска'),
 ('226-Г', 3, 'Командный состав')
ON CONFLICT (name) DO NOTHING;

-- Предметы
INSERT INTO subjects (name, code) VALUES
 ('История Вооружённых Сил РФ', 'HIST'),
 ('Топография и навигация', 'TOPO'),
 ('Техника ЗРК', 'TECH'),
 ('Огневая подготовка', 'FIRE'),
 ('Устав内战', 'USTAV'),
 ('Английский язык', 'ENG'),
 ('Физическая подготовка', 'FIT')
ON CONFLICT (code) DO NOTHING;

-- Курсанты (вымышленные данные)
INSERT INTO cadets (group_id, full_name, birth_date, registration_address, residence_address, military_rank) VALUES
 (1, 'Иванов Алексей Сергеевич', '2004-03-14', 'г. Москва, ул. Садовая, д. 10, кв. 45', 'г. Москва, ул. Садовая, д. 10, кв. 45', 'Курсант'),
 (1, 'Петров Дмитрий Владимирович', '2003-07-22', 'г. Санкт-Петербург, Невский пр., д. 15', 'г. Санкт-Петербург, Невский пр., д. 15', 'Курсант'),
 (1, 'Сидоров Максим Андреевич', '2004-11-05', 'г. Екатеринбург, ул. Ленина, д. 3', 'г. Екатеринбург, ул. Ленина, д. 3', 'Курсант'),
 (1, 'Кузнецов Артём Романович', '2003-01-30', 'г. Новосибирск, Красный пр., д. 7', 'г. Новосибирск, Красный пр., д. 7', 'Курсант'),
 (2, 'Смирнов Егор Павлович', '2004-05-18', 'г. Казань, ул. Баумана, д. 21', 'г. Казань, ул. Баумана, д. 21', 'Курсант'),
 (2, 'Николаев Илья Олегович', '2003-09-12', 'г. Самара, ул. Куйбышева, д. 8', 'г. Самара, ул. Куйбышева, д. 8', 'Курсант'),
 (2, 'Орлов Даниил Игоревич', '2004-02-28', 'г. Омск, ул. Любинский пр., д. 12', 'г. Омск, ул. Любинский пр., д. 12', 'Курсант'),
 (3, 'Волков Никита Алексеевич', '2003-06-17', 'г. Ростов-на-Дону, ул. Береговая, д. 33', 'г. Ростов-на-Дону, ул. Береговая, д. 33', 'Старший курсант'),
 (3, 'Морозов Виталий Сергеевич', '2002-12-03', 'г. Уфа, ул. Ленина, д. 45', 'г. Уфа, ул. Ленина, д. 45', 'Старший курсант'),
 (3, 'Алексеев Роман Дмитриевич', '2003-08-19', 'г. Красноярск, Мира пр., д. 5', 'г. Красноярск, Мира пр., д. 5', 'Старший курсант'),
 (4, 'Сokolov Denis Igorevich', '2002-04-09', 'г. Воронеж, ул. Революции, д. 11', 'г. Воронеж, ул. Революции, д. 11', 'Старший курсант')
ON CONFLICT DO NOTHING;

-- Пользователи (пароли хешируются через seed.js; здесь placeholder)
-- Логины: cadet1..cadet11, senior1, admin1. Пароль по умолчанию: Password123!
INSERT INTO users (username, password_hash, role, group_id, cadet_id, is_active) VALUES
 ('cadet1',  '$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'cadet', 1, 1, TRUE),
 ('cadet2',  '$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'cadet', 1, 2, TRUE),
 ('cadet3',  '$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'cadet', 1, 3, TRUE),
 ('cadet4',  '$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'cadet', 1, 4, TRUE),
 ('cadet5',  '$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'cadet', 2, 5, TRUE),
 ('cadet6',  '$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'cadet', 2, 6, TRUE),
 ('cadet7',  '$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'cadet', 2, 7, TRUE),
 ('cadet8',  '$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'cadet', 3, 8, TRUE),
 ('cadet9',  '$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'cadet', 3, 9, TRUE),
 ('cadet10', '$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'cadet', 3, 10, TRUE),
 ('cadet11','$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'cadet', 4, 11, TRUE),
 ('senior1', '$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'senior_group', 1, NULL, TRUE),
 ('admin1',  '$2a$10$K7xL8mN2pQ4rS6tU8vW0xY1zA3bC5dE7fG9hI1jK3lM5nO7pQ9', 'administrator', NULL, NULL, TRUE)
ON CONFLICT (username) DO NOTHING;

-- Каталог поощрений
INSERT INTO rewards_catalog (title, description, cost_stars, is_active) VALUES
 ('Похвала командира роты', 'Общественная похвала на建制, запись в личном деле', 50, TRUE),
 ('Личный благодарственный лист', 'Благодарность Commanding Officer', 100, TRUE),
 ('Дополнительный выходной', 'Один дополнительный день отдыха', 200, TRUE),
 ('Почётная грамота части', 'Официальная грамотa от 지휘 части', 350, TRUE),
 ('Права на использование комнаты отдыха', 'Доступ к комнате отдыха в выходной', 150, TRUE)
ON CONFLICT DO NOTHING;

-- Типы взысканий
INSERT INTO punishment_types (title, description, default_star_deduction, is_active) VALUES
 ('Опоздание на построение', 'Неявка на утреннее построение без уважительной причины', 10, TRUE),
 ('Нарушение внутреннего распорядка', 'Нарушение распорядка дня в казарме', 25, TRUE),
 ('Невыполнение учебного задания', 'Отсутствие выполнения домашнего задания по предмету', 15, TRUE),
 ('Небрежное отношение к форме одежды', 'Нарушение требований к униформе', 10, TRUE),
 ('Грубое нарушение устава', 'Грубое нарушение воинского устава', 50, TRUE)
ON CONFLICT DO NOTHING;

-- Задачи
INSERT INTO tasks (title, description, subject_id, due_date, created_by) VALUES
 ('Подготовить доклад по истории ВС РФ', 'Доклад о Великой Отечественной войне, 5-7 минут', 1, '2025-02-15', 1),
 ('Топографическая карта района', 'Нанести объекты на карту масштаба 1:50000', 2, '2025-02-20', 1),
 ('Огневая подготовка: меткость', 'Стрельба из małokalibrovogo оружия, 5 выстрелов', 4, '2025-02-25', 1),
 ('Техника ЗРК: Оса', 'Изучить принцип работы ЗРК Оса', 3, '2025-03-01', 1)
ON CONFLICT DO NOTHING;

-- График нарядов (пример на текущий месяц)
INSERT INTO duties (title, duty_date, shift, assigned_group_id) VALUES
 ('Дежурный по роте', CURRENT_DATE, 'День', 1),
 ('Дежурный по роте', CURRENT_DATE + 1, 'День', 2),
 ('Дежурный по роте', CURRENT_DATE + 2, 'Ночь', 1),
 ('Дежурный по роте', CURRENT_DATE + 3, 'День', 3),
 ('Дежурный по роте', CURRENT_DATE + 7, 'День', 1),
 ('Дежурный по роте', CURRENT_DATE + 14, 'Ночь', 2)
ON CONFLICT DO NOTHING;

-- ================================================================
-- Генерация 100 одноразовых кодов активации
-- (код — 8 символов, буквы и цифры; срок действия 30 дней)
-- Коды НЕ хранятся открыто после активации. В продакшене генерируйте
-- новые пакеты через админ-панель или скрипт seed.js.
-- ================================================================
DO $$
DECLARE
    i INT := 0;
    chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    code TEXT;
    exp TIMESTAMP WITH TIME ZONE := NOW() + INTERVAL '30 days';
BEGIN
    WHILE i < 100 LOOP
        SELECT STRING_AGG(substr(chars, (random() * length(chars))::int + 1, 1), '' ORDER BY generate_series(1,8))
        INTO code;
        BEGIN
            INSERT INTO activation_codes (code, expires_at, created_at)
            VALUES (code, exp, NOW());
            i := i + 1;
        EXCEPTION WHEN unique_violation THEN
            -- пропускаем дубликаты
        END;
    END LOOP;
END $$;

SELECT 'Создано 100 кодов активации' AS info;
