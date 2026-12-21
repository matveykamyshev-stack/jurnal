/* ================================================================
   Страница: Поощрения
   ================================================================ */
window.pages = window.pages || {};

window.pages.rewards = {
  async init() {
    await this.loadCatalog();
    await this.loadExchanges();

    const role = window.currentUser && window.currentUser.role;
    const canManage = ['senior_group', 'administrator'].includes(role);
    const exchange = document.getElementById('rewardExchange');
    if (exchange) exchange.style.display = 'block'; // обмен доступен всем (кадет — на себя)

    // форма обмена
    const form = document.getElementById('formRewardExchange');
    const result = document.getElementById('exchangeResult');
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        result.textContent = '';
        result.className = 'msg';
        try {
          const body = {
            reward_id: Number(document.getElementById('rAddReward').value),
          };
          // кадет обменивает на себя, старшая группа/админ — на выбранного курсанта
          if (canManage) {
            body.cadet_id = Number(document.getElementById('rAddCadet').value);
          }
          await api.rewardExchange(body);
          result.textContent = 'Звёзды списаны, поощрение выдано';
          result.className = 'msg ok';
          await this.loadCatalog();
          await this.loadExchanges();
        } catch (err) {
          result.textContent = err.message;
          result.className = 'msg err';
        }
      };
    }

    // показать форму обмена только старшей группе/админу с выбором курсанта, иначе скрыть выбор курсанта (сам себе)
    const cadetSel = document.getElementById('rAddCadet');
    if (cadetSel) cadetSel.style.display = canManage ? 'block' : 'none';
  },

  async loadCatalog() {
    try {
      const { rewards } = await api.rewardsCatalog();
      const container = document.getElementById('rewardsCatalog');
      container.innerHTML = '';
      const role = window.currentUser && window.currentUser.role;
      rewards.forEach((r) => {
        const el = document.createElement('div');
        el.className = 'reward-card';
        el.innerHTML = `
          <h4>${ui.escapeHtml(r.title)}</h4>
          <p>${ui.escapeHtml(r.description || '')}</p>
          <div class="reward-cost">${r.cost_stars} ★</div>
        `;
        container.appendChild(el);
      });
    } catch (err) {
      document.getElementById('rewardsCatalog').textContent = 'Ошибка загрузки каталога';
    }
  },

  async loadExchanges() {
    try {
      const { exchanges } = await api.rewardExchanges({});
      // просто выведем в консоль, можно дополнить таблицей
      console.log('exchanges', exchanges);
    } catch (err) {}
  },
};
