/* ================================================================
   Страница: Взыскания
   ================================================================ */
window.pages = window.pages || {};

window.pages.punishments = {
  async init() {
    await this.loadTypes();
    await this.load();
    document.getElementById('btnPunishRefresh').addEventListener('click', () => this.load());

    const canManage = ['senior_group', 'administrator'].includes(window.currentUser && window.currentUser.role);
    const actions = document.getElementById('punishActions');
    if (actions) actions.style.display = canManage ? 'block' : 'none';

    const form = document.getElementById('formPunishAdd');
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        try {
          await api.punishCreate({
            cadet_id: Number(document.getElementById('pAddCadet').value),
            punishment_type_id: Number(document.getElementById('pAddType').value),
            custom_star_deduction: Number(document.getElementById('pAddDeduction').value || 0),
            reason: document.getElementById('pAddReason').value.trim() || null,
          });
          ui.toast('Взыскание выдано', 'ok');
          form.reset();
          document.getElementById('pAddDeduction').value = 0;
          await this.load();
        } catch (err) { ui.toast(err.message, 'err'); }
      };
    }
  },

  async loadTypes() {
    try {
      const { types } = await api.punishTypes();
      const sel = document.getElementById('pAddType');
      sel.innerHTML = types.map((t) => `<option value="${t.id}">${ui.escapeHtml(t.title)} (по умолчанию −${t.default_star_deduction} ★)</option>`).join('');
    } catch (err) { ui.toast(err.message, 'err'); }
  },

  async load() {
    const q = { cadet_id: document.getElementById('punishFilterCadet')?.value || undefined };
    try {
      const { punishments } = await api.punishList(q);
      const tbody = document.getElementById('punishmentsBody');
      ui.renderTable(tbody, punishments, (p) => `
        <td>${ui.escapeHtml(p.cadet_name)}</td>
        <td>${ui.escapeHtml(p.type_title)}</td>
        <td><b style="color:var(--danger)">−${p.custom_star_deduction || 0} ★</b></td>
        <td style="font-size:12px">${ui.escapeHtml(p.reason || '-')}</td>
        <td>${ui.formatDate(p.issued_at)}</td>
        <td>${ui.escapeHtml(p.issued_by_name || '-')}</td>
      `);
    } catch (err) {
      ui.toast(err.message, 'err');
    }
  },
};
