-- ================================================================
# Миграция 001 — инициализация схемы базы данных
# Электронный журнал курсантов
# Применение: psql -U <user> -d <db> -f migrations/001_init_schema.sql
-- ================================================================

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;

-- ----------------------------------------------------------------
-- Справочник учебных групп
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    course SMALLINT NOT NULL DEFAULT 1 CHECK (course BETWEEN 1 AND 5),
    specialty VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- Курсанты (персональные данные — вымышленные демо-данные)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cadets (
    id SERIAL PRIMARY KEY,
    group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
    full_name VARCHAR(150) NOT NULL,
    birth_date DATE NOT NULL,
    registration_address TEXT,
    residence_address TEXT,
    military_rank VARCHAR(100) NOT NULL DEFAULT 'Курсант',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- Пользователи системы (учётные записи для входа)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(60) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'cadet'
        CHECK (role IN ('cadet', 'senior_group', 'administrator')),
    group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
    cadet_id INTEGER REFERENCES cadets(id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- Одноразовые коды активации аккаунтов (100 шт. для первичного распределения)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS activation_codes (
    id SERIAL PRIMARY KEY,
    code VARCHAR(12) NOT NULL UNIQUE,
    is_used BOOLEAN NOT NULL DEFAULT FALSE,
    used_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_activation_codes_code ON activation_codes(code);
CREATE INDEX IF NOT EXISTS idx_activation_codes_used ON activation_codes(is_used);

-- ----------------------------------------------------------------
-- Учебные предметы
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subjects (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- Оценки
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS grades (
    id SERIAL PRIMARY KEY,
    cadet_id INTEGER NOT NULL REFERENCES cadets(id) ON DELETE CASCADE,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    grade SMALLINT NOT NULL CHECK (grade BETWEEN 2 AND 5),
    grade_date DATE NOT NULL DEFAULT CURRENT_DATE,
    teacher_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_grades_cadet ON grades(cadet_id);
CREATE INDEX IF NOT EXISTS idx_grades_subject ON grades(subject_id);
CREATE INDEX IF NOT EXISTS idx_grades_date ON grades(grade_date);

-- ----------------------------------------------------------------
-- Задачи (выполненные задачи курсантами)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tasks (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
    due_date DATE,
    created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- Подтверждение выполнения задач и начисление звёзд
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS task_completions (
    id SERIAL PRIMARY KEY,
    task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    cadet_id INTEGER NOT NULL REFERENCES cadets(id) ON DELETE CASCADE,
    is_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    confirmed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    confirmed_at TIMESTAMP WITH TIME ZONE,
    stars_awarded INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_task_completions_cadet ON task_completions(cadet_id);
CREATE UNIQUE INDEX IF NOT EXISTS ux_task_completions_task_cadet ON task_completions(task_id, cadet_id);

-- ----------------------------------------------------------------
-- Каталог поощрений (обмен на звёзды)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rewards_catalog (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    cost_stars INTEGER NOT NULL DEFAULT 0 CHECK (cost_stars >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- Обмен звёзд на поощрения
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reward_exchanges (
    id SERIAL PRIMARY KEY,
    cadet_id INTEGER NOT NULL REFERENCES cadets(id) ON DELETE CASCADE,
    reward_id INTEGER NOT NULL REFERENCES rewards_catalog(id) ON DELETE CASCADE,
    stars_spent INTEGER NOT NULL,
    exchanged_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    exchanged_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- Типы взысканий (нарушения устава) с настраиваемым списанием звёзд
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS punishment_types (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    default_star_deduction INTEGER NOT NULL DEFAULT 0 CHECK (default_star_deduction >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- Взыскания
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS punishments (
    id SERIAL PRIMARY KEY,
    cadet_id INTEGER NOT NULL REFERENCES cadets(id) ON DELETE CASCADE,
    punishment_type_id INTEGER NOT NULL REFERENCES punishment_types(id) ON DELETE CASCADE,
    custom_star_deduction INTEGER NOT NULL DEFAULT 0 CHECK (custom_star_deduction >= 0),
    reason TEXT,
    issued_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    issued_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- История начислений и списаний звёзд
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS star_history (
    id SERIAL PRIMARY KEY,
    cadet_id INTEGER NOT NULL REFERENCES cadets(id) ON DELETE CASCADE,
    change_type VARCHAR(20) NOT NULL
        CHECK (change_type IN ('accrual', 'deduction')),
    amount INTEGER NOT NULL,
    reason TEXT,
    event_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    responsible_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    related_table VARCHAR(60),
    related_id INTEGER
);

CREATE INDEX IF NOT EXISTS idx_star_history_cadet ON star_history(cadet_id);
CREATE INDEX IF NOT EXISTS idx_star_history_date ON star_history(event_date);

-- ----------------------------------------------------------------
-- График нарядов
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS duties (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    duty_date DATE NOT NULL,
    shift VARCHAR(50),
    assigned_group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_duties_date ON duties(duty_date);

-- ----------------------------------------------------------------
-- Отбытие нарядов курсантами
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS duty_completions (
    id SERIAL PRIMARY KEY,
    duty_id INTEGER NOT NULL REFERENCES duties(id) ON DELETE CASCADE,
    cadet_id INTEGER NOT NULL REFERENCES cadets(id) ON DELETE CASCADE,
    completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(duty_id, cadet_id)
);

-- ----------------------------------------------------------------
-- Журнал действий (аудит)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS action_log (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(60),
    entity_id INTEGER,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_action_log_user ON action_log(user_id);
CREATE INDEX IF NOT EXISTS idx_action_log_created ON action_log(created_at);

-- ----------------------------------------------------------------
-- Уведомления пользователей
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    message TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, is_read);

-- ----------------------------------------------------------------
-- Вспомогательная функция: обновление updated_at
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trg_cadets_updated_at BEFORE UPDATE ON cadets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_tasks_updated_at BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE users IS 'Учётные записи с ролями: cadet, senior_group, administrator';
COMMENT ON TABLE activation_codes IS 'Одноразовые коды активации (не хранятся открытыми после активации)';
COMMENT ON TABLE star_history IS 'Полная история движения звёзд с причиной, датой и ответственным';
