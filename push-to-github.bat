@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ============================================================
echo   Загрузка проекта "Электронный журнал курсантов" в GitHub
echo ============================================================
echo.

REM Настройка авторства коммита (локально для этого репозитория)
git config user.name "matveykamyshev-stack"
git config user.email "matveykamyshev-stack@users.noreply.github.com"

REM Инициализация репозитория, если ещё не сделано
if not exist ".git" (
  echo [1/6] Инициализация Git...
  git init
) else (
  echo [1/6] Git уже инициализирован.
)

echo [2/6] Добавление файлов...
git add .

echo [3/6] Создание коммита...
git commit -m "Initial release: Electronic Cadets Journal"

echo [4/6] Переименование ветки в main...
git branch -M main

echo [5/6] Настройка удалённого репозитория...
git remote remove origin 2>nul
git remote add origin https://github.com/matveykamyshev-stack/jurnal.git

echo [6/6] Загрузка кода...
echo.
echo ------------------------------------------------------------
echo  ВАЖНО! Когда Git запросит данные:
echo    Username: matveykamyshev-stack
echo    Password: НОВЫЙ Personal Access Token с правами repo
echo  (не обычный пароль GitHub!)
echo  Создайте новый токен: GitHub -^> Settings -^> Developer
echo  settings -^> Personal access tokens -^> Generate new token
echo ------------------------------------------------------------
echo.

git push -u origin main

if errorlevel 1 (
  echo.
  echo [ОШИБКА] Загрузка не удалась. Возможные причины:
  echo  - Git не установлен
  echo  - Неверный логин или токен
  echo  - Старый токен отозван, а новый не создан
  echo  - Нет подключения к интернету
) else (
  echo.
  echo [УСПЕХ] Код загружен в https://github.com/matveykamyshev-stack/jurnal.git
)

echo.
pause
