/* ================================================================
   Страница: Задачи / звёзды
   ================================================================ */
window.pages = window.pages || {};

window.pages.tasks = {
  async init() {
    await this.load();
    document.getElementById('btnTasksRefresh').addEventListener('click', () => this.load());

    const canManage = ['senior_group', 'administrator'].includes(window.currentUser && window.currentUser.role);
    const actions = document.getElementById('taskActions');
    if (actions) actions.style.display = canManage ? 'block' : 'none';

    const form = document.getElementById('formTaskComplete');
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        try {
          await api.taskComplete(document.getElementById('tAddTask').value, {
            cadet_id: Number(document.getElementById('tAddCadet').value),
            stars_awarded: Number(document.getElementById('tAddStars').value || 0),
            is_confirmed: document.getElementById('tAddConfirmed').checked,
          });
          ui.toast('Выполнение подтверждено, звёзды начислены', 'ok');
          form.reset();
          document.getElementById('tAddStars').value = 10;
          document.getElementById('tAddConfirmed').checked = true;
          await this.load();
        } catch (err) { ui.toast(err.message, 'err'); }
      };
    }
  },

  async load() {
    try {
      const { tasks } = await api.tasksList({});
      const tbody = document.getElementById('tasksBody');
      ui.renderTable(tbody, tasks, (t) => `
        <td>${ui.escapeHtml(t.title)}</td>
        <td>${ui.escapeHtml(t.subject_name || '-')}</td>
        <td>${ui.formatDate(t.due_date)}</td>
        <td>${ui.escapeHtml(t.created_by_name || '-')}</td>
        <td>-</td>
        <td>-</td>
      `);
    } catch (err) {
      ui.toast(err.message, 'err');
    }
  },
};
