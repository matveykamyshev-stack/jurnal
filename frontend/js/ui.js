/* ================================================================
   UI-помощники: уведомления, тосты, навигация, открытие страниц
   ================================================================ */
export const ui = {
  toast(msg, type = 'info', ms = 3000) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.className = 'toast ' + type + ' show';
    setTimeout(() => { el.classList.remove('show'); }, ms);
  },

  setBadge(html) {
    const el = document.getElementById('userBadge');
    if (el) el.textContent = html;
  },

  showSection(id) {
    document.querySelectorAll('section.page').forEach((s) => {
      s.classList.remove('visible');
      s.classList.add('hidden');
    });
    const target = document.getElementById(id);
    if (target) {
      target.classList.remove('hidden');
      target.classList.add('visible');
      window.scrollTo(0, 0);
    }
  },

  setActiveNav(id) {
    document.querySelectorAll('.nav-item').forEach((a) => a.classList.remove('active'));
    const link = document.querySelector(`.nav-item[data-page="${id}"]`);
    if (link) link.classList.add('active');
    if (link) this.setTopbar(link.querySelector('.nav-label') ? link.querySelector('.nav-label').textContent : id);
  },

  setTopbar(title) {
    const el = document.getElementById('topbarTitle');
    if (el) el.textContent = title;
  },

  setTopbarUser(username, role) {
    const roleEl = document.getElementById('topbarRole');
    const av = document.getElementById('topbarAvatar');
    if (roleEl) roleEl.textContent = this.roleLabel(role);
    if (av) av.textContent = (username || '?').slice(0, 2).toUpperCase();
  },

  renderTable(tbody, rows, renderRow) {
    tbody.innerHTML = '';
    if (!rows || rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="99" style="text-align:center;color:var(--text-dim);padding:24px;">Нет данных</td></tr>';
      return;
    }
    rows.forEach((row) => {
      const tr = document.createElement('tr');
      tr.innerHTML = renderRow(row);
      tbody.appendChild(tr);
    });
  },

  escapeHtml(text) {
    if (text == null) return '';
    const div = document.createElement('div');
    div.textContent = String(text);
    return div.innerHTML;
  },

  formatDate(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
  },

  formatDateTime(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  },

  roleLabel(role) {
    const map = { cadet: 'Курсант', senior_group: 'Старшая группа', administrator: 'Администратор' };
    return map[role] || role;
  },
};
