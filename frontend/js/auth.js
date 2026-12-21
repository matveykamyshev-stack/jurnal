/* ================================================================
   Авторизация: вход, активация кода, защита роутов
   ================================================================ */
export const authUI = {
  async init() {
    const formLogin = document.getElementById('formLogin');
    const formActivate = document.getElementById('formActivate');
    const btnLogout = document.getElementById('btnLogout');
    const tabs = document.querySelectorAll('.tab');

    tabs.forEach((t) => {
      t.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
        document.querySelectorAll('.auth-form').forEach((f) => f.classList.remove('active-form'));
        t.classList.add('active');
        const id = 'form' + t.dataset.tab.charAt(0).toUpperCase() + t.dataset.tab.slice(1);
        document.getElementById(id).classList.add('active-form');
      });
    });

    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const data = await api.login({
          username: formLogin.username.value.trim(),
          password: formLogin.password.value,
        });
        api.setToken(data.token);
        await window.app.init();
      } catch (err) {
        ui.toast(err.message, 'err');
      }
    });

    formActivate.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.activate({
          code: formActivate.code.value.trim(),
          username: formActivate.username.value.trim(),
          password: formActivate.password.value,
        });
        ui.toast('Аккаунт активирован. Войдите.', 'ok');
        document.querySelector('[data-tab="login"]').click();
      } catch (err) {
        ui.toast(err.message, 'err');
      }
    });

    btnLogout.addEventListener('click', () => {
      setToken('');
      document.body.classList.add('auth-mode');
      ui.showSection('pageAuth');
      ui.setActiveNav('');
      ui.setBadge('Гость');
      document.getElementById('btnLogout').style.display = 'none';
    });
  },

  async showLogin() {
    setToken('');
    document.body.classList.add('auth-mode');
    ui.showSection('pageAuth');
    ui.setBadge('Гость');
    const btn = document.getElementById('btnLogout');
    if (btn) btn.style.display = 'none';
  },

  async showApp(user) {
    window.currentUser = user;
    document.body.classList.remove('auth-mode');
    ui.setBadge(user.username + ' · ' + ui.roleLabel(user.role));
    ui.setTopbarUser(user.username, user.role);
    document.getElementById('btnLogout').style.display = 'block';
    // админ-панель только для администратора
    const adminLink = document.querySelector('.nav-admin');
    if (adminLink) adminLink.style.display = user.role === 'administrator' ? 'flex' : 'none';
    ui.showSection('pageDashboard');
    ui.setActiveNav('dashboard');
    await loadDashboard();
  },
};

async function loadDashboard() {
  try {
    const ov = await api.statsOverview();
    document.getElementById('statAvg').textContent = ov.avg_grade ?? '-';
    document.getElementById('statStars').textContent = ov.total_stars_balance ?? '-';
    document.getElementById('statTasks').textContent = '-';
    document.getElementById('statDuties').textContent = '-';
  } catch (e) {
    // silently ignore dashboard errors for cadets without data
  }
}

window.ui = ui;
window.authUI = authUI;
