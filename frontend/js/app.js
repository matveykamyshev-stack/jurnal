/* ================================================================
   Точка входа фронтенда: роутинг по страницам
   ================================================================ */
const app = {
  async init() {
    const token = localStorage.getItem('cj_token');
    if (!token) {
      authUI.showLogin();
      return;
    }
    try {
      const { user } = await api.me();
      await authUI.showApp(user);
    } catch (err) {
      authUI.showLogin();
    }
  },
};

window.app = app;

// Навигация по клику на пункты сайдбара
document.querySelectorAll('.nav-item').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const page = a.dataset.page;
    if (!page) return;
    ui.setActiveNav(page);
    ui.showSection('page' + page.charAt(0).toUpperCase() + page.slice(1));
    // на мобильных закрыть меню после выбора
    const sidebar = document.getElementById('sidebar');
    if (sidebar && window.matchMedia('(max-width: 720px)').matches) {
      sidebar.classList.remove('sidebar-open');
    }
    // инициализация страницы
    if (window.pages && window.pages[page]) {
      window.pages[page].init ? window.pages[page].init() : null;
    }
  });
});

// Кнопка меню на телефоне
const btnToggle = document.getElementById('mobileMenuToggle');
const sidebar = document.getElementById('sidebar');
if (btnToggle && sidebar) {
  btnToggle.addEventListener('click', () => {
    sidebar.classList.toggle('sidebar-open');
  });
}

// Старт
app.init();
