/* ================================================================
   Страница: Админ-панель
   ================================================================ */
window.pages = window.pages || {};

window.pages.admin = {
  async init() {
    await this.loadUsers();
    await this.loadCodes();
    await this.loadLog();
    await this.loadGroupStats();

    document.getElementById('btnAdminGenCodes').addEventListener('click', async () => {
      const count = Number(document.getElementById('adminCodeCount').value || 10);
      const ttl = Number(document.getElementById('adminCodeTtl').value || 30);
      try {
        const res = await api.genCodes({ count, ttlDays: ttl });
        ui.toast(`Сгенерировано кодов: ${res.generated}`, 'ok');
        await this.loadCodes();
      } catch (err) { ui.toast(err.message, 'err'); }
    });
  },

  async loadUsers() {
    try {
      const { users } = await api.adminUsers();
      const tbody = document.getElementById('adminUsersBody');
      tbody.innerHTML = '';
      users.forEach((u) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${ui.escapeHtml(u.username)}</td>
          <td>${ui.roleLabel(u.role)}</td>
          <td>${ui.escapeHtml(u.group_name || '-')}</td>
          <td>${u.is_active ? 'Да' : 'Нет'}</td>
          <td>
            <button class="btn btn-secondary" style="padding:4px 8px;font-size:12px;" onclick="window.pages.admin.editUser(${u.id}, '${u.username}', '${u.role}', ${u.group_id}, ${u.cadet_id}, ${u.is_active})">Редактировать</button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    } catch (err) { ui.toast(err.message, 'err'); }
  },

  editUser(id, username, role, groupId, cadetId, isActive) {
    const newRole = prompt('Роль (cadet / senior_group / administrator):', role);
    if (!newRole) return;
    api.adminUpdateUser(id, { role: newRole }).then(() => {
      ui.toast('Роль обновлена', 'ok');
      this.loadUsers();
    }).catch((err) => ui.toast(err.message, 'err'));
  },

  async loadCodes() {
    try {
      const { codes } = await api.adminCodes();
      const tbody = document.getElementById('adminCodesBody');
      tbody.innerHTML = '';
      codes.forEach((c) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="font-family:'Roboto Mono',monospace">${ui.escapeHtml(c.code)}</td>
          <td>${c.is_used ? 'Использован' : 'Активен'}</td>
          <td>${c.used_at ? ui.formatDateTime(c.used_at) : '-'}</td>
          <td>${ui.formatDate(c.expires_at)}</td>
        `;
        tbody.appendChild(tr);
      });
    } catch (err) { ui.toast(err.message, 'err'); }
  },

  async loadLog() {
    try {
      const { log } = await api.adminLog({ limit: 50 });
      const tbody = document.getElementById('adminLogBody');
      tbody.innerHTML = '';
      log.forEach((e) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${ui.formatDateTime(e.created_at)}</td>
          <td>${ui.escapeHtml(e.username || '-')}</td>
          <td style="font-size:12px">${ui.escapeHtml(e.action)}</td>
        `;
        tbody.appendChild(tr);
      });
    } catch (err) { ui.toast(err.message, 'err'); }
  },

  async loadGroupStats() {
    try {
      const { by_group } = await api.statsByGroup();
      const box = document.getElementById('adminGroupStats');
      box.innerHTML = `
        <table class="data-table compact" style="width:100%">
          <thead><tr><th>Группа</th><th>Средний балл</th><th>Оценок</th></tr></thead>
          <tbody>
            ${by_group.map((g) => `<tr><td>${ui.escapeHtml(g.group_name)}</td><td>${g.avg_grade}</td><td>${g.grades_count}</td></tr>`).join('')}
          </tbody>
        </table>
      `;
    } catch (err) {
      document.getElementById('adminGroupStats').textContent = 'Ошибка статистики';
    }
  },
};
