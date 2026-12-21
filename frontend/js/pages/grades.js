/* ================================================================
   Страница: Оценки
   ================================================================ */
window.pages = window.pages || {};

window.pages.grades = {
  async init() {
    await this.loadFilters();
    await this.load();
    document.getElementById('btnGradesRefresh').addEventListener('click', () => this.load());

    const canManage = ['senior_group', 'administrator'].includes(window.currentUser && window.currentUser.role);
    const actions = document.getElementById('gradeActions');
    if (actions) actions.style.display = canManage ? 'block' : 'none';

    const form = document.getElementById('formGradeAdd');
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        try {
          await api.gradeCreate({
            cadet_id: Number(document.getElementById('gAddCadet').value),
            subject_id: Number(document.getElementById('gAddSubject').value),
            grade: Number(document.getElementById('gAddGrade').value),
            grade_date: document.getElementById('gAddDate').value || null,
          });
          ui.toast('Оценка добавлена', 'ok');
          form.reset();
          await this.load();
        } catch (err) { ui.toast(err.message, 'err'); }
      };
    }
  },

  async loadFilters() {
    // Зарезервировано для фильтров по группам/предметам (подключаются при расширении)
  },

  async load() {
    const q = {
      group_id: document.getElementById('gradeFilterGroup')?.value || undefined,
      subject_id: document.getElementById('gradeFilterSubject')?.value || undefined,
      from: document.getElementById('gradeFilterFrom')?.value || undefined,
      to: document.getElementById('gradeFilterTo')?.value || undefined,
    };
    try {
      const { grades, stats } = await api.gradesList(q);
      const tbody = document.getElementById('gradesBody');
      ui.renderTable(tbody, grades, (g) => `
        <td>${ui.escapeHtml(g.cadet_name)}</td>
        <td>${ui.escapeHtml(g.group_name || '-')}</td>
        <td>${ui.escapeHtml(g.subject_name)}</td>
        <td><b style="color:var(--gold-light)">${g.grade}</b></td>
        <td>${ui.formatDate(g.grade_date)}</td>
        <td>${ui.escapeHtml(g.teacher_name || '-')}</td>
      `);
      document.getElementById('gradesAvg').textContent = stats.avg ?? '-';
      document.getElementById('gradesCount').textContent = stats.count ?? 0;
    } catch (err) {
      ui.toast(err.message, 'err');
    }
  },
};
