/* ================================================================
   Страница: Курсанты
   ================================================================ */
window.pages = window.pages || {};

window.pages.cadets = {
  async init() {
    await this.load();
    document.getElementById('btnCadetsRefresh').addEventListener('click', () => this.load());

    const canManage = ['senior_group', 'administrator'].includes(window.currentUser && window.currentUser.role);
    const actions = document.getElementById('cadetActions');
    if (actions) actions.style.display = canManage ? 'block' : 'none';

    const form = document.getElementById('formCadet');
    const btnCancel = document.getElementById('btnCadetCancel');
    let editId = null;

    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const data = {
          full_name: document.getElementById('cAddName').value.trim(),
          birth_date: document.getElementById('cAddBirth').value || null,
          registration_address: document.getElementById('cAddReg').value || null,
          residence_address: document.getElementById('cAddRes').value || null,
          military_rank: document.getElementById('cAddRank').value.trim() || 'Курсант',
          group_id: document.getElementById('cAddGroup').value || null,
        };
        try {
          if (editId) {
            await api.cadetUpdate(editId, data);
            ui.toast('Курсант обновлён', 'ok');
          } else {
            await api.cadetCreate(data);
            ui.toast('Курсант добавлен', 'ok');
          }
          form.reset();
          document.getElementById('cAddRank').value = 'Курсант';
          editId = null;
          btnCancel.style.display = 'none';
          await this.load();
        } catch (err) { ui.toast(err.message, 'err'); }
      };
      btnCancel.onclick = () => {
        form.reset();
        document.getElementById('cAddRank').value = 'Курсант';
        editId = null;
        btnCancel.style.display = 'none';
      };
    }
  },

  async load() {
    const q = {
      group_id: document.getElementById('cadetFilterGroup')?.value || undefined,
      search: document.getElementById('cadetSearch')?.value || undefined,
    };
    try {
      const { cadets } = await api.cadetsList(q);
      const tbody = document.getElementById('cadetsBody');
      ui.renderTable(tbody, cadets, (c) => `
        <td>${ui.escapeHtml(c.full_name)}</td>
        <td>${ui.escapeHtml(c.group_name || '-')}</td>
        <td>${ui.formatDate(c.birth_date)}</td>
        <td style="font-size:12px">${ui.escapeHtml(c.registration_address || '-')}</td>
        <td style="font-size:12px">${ui.escapeHtml(c.residence_address || '-')}</td>
        <td>${ui.escapeHtml(c.military_rank)}</td>
      `);
    } catch (err) {
      ui.toast(err.message, 'err');
    }
  },
};
