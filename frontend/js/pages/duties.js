/* ================================================================
   Страница: График нарядов
   ================================================================ */
window.pages = window.pages || {};

window.pages.duties = {
  async init() {
    await this.load();
    document.getElementById('btnDutiesRefresh').addEventListener('click', () => this.load());

    const canManage = ['senior_group', 'administrator'].includes(window.currentUser && window.currentUser.role);
    const actions = document.getElementById('dutyActions');
    if (actions) actions.style.display = canManage ? 'block' : 'none';

    const form = document.getElementById('formDutyComplete');
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        try {
          await api.dutyComplete(document.getElementById('dAddDuty').value, {
            cadet_id: Number(document.getElementById('dAddCadet').value),
          });
          ui.toast('Наряд отмечен как отбытый', 'ok');
          form.reset();
          await this.load();
          await this.loadStats();
        } catch (err) { ui.toast(err.message, 'err'); }
      };
    }
    await this.loadStats();
  },

  async load() {
    const q = {
      from: document.getElementById('dutyFrom')?.value || undefined,
      to: document.getElementById('dutyTo')?.value || undefined,
    };
    try {
      const { duties } = await api.dutiesList(q);
      const tbody = document.getElementById('dutiesBody');
      ui.renderTable(tbody, duties, (d) => `
        <td>${ui.escapeHtml(d.title)}</td>
        <td>${ui.formatDate(d.duty_date)}</td>
        <td>${ui.escapeHtml(d.shift || '-')}</td>
        <td>${ui.escapeHtml(d.group_name || '-')}</td>
        <td>-</td>
      `);
    } catch (err) {
      ui.toast(err.message, 'err');
    }
  },

  async loadStats() {
    const role = window.currentUser && window.currentUser.role;
    const cadetId = role === 'cadet' ? (window.currentUser && window.currentUser.cadet_id) : null;
    try {
      const res = await api.dutyStats(cadetId ? { cadet_id: cadetId } : undefined);
      const box = document.getElementById('dutyStats');
      box.innerHTML = `
        <b>Отбыто нарядов:</b> ${res.done} &nbsp;|&nbsp;
        <b>Ближайшие заступления:</b> ${res.upcoming.length}
        <ul style="margin:8px 0 0;padding-left:18px;font-size:13px;color:var(--text-dim);">
          ${res.upcoming.map((d) => `<li>${ui.formatDate(d.duty_date)} — ${ui.escapeHtml(d.title)} (${ui.escapeHtml(d.shift || '-')})</li>`).join('')}
        </ul>
      `;
    } catch (err) {}
  },
};
