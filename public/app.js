import { className, loadFirebaseConfig, useEmulators } from './config.js';
import { dateLabel, fullDate, monthDays, shiftDay, shiftMonth, shortDate, todayInTaipei } from './dates.js';
import { addExamOptions, examClassification, examLabel } from './exams.js';
import { loadPreview, savePreview } from './preview.js';

const categories = {
  materials: { label: '攜帶與繳交', icon: 'bag', requiresEventDate: true },
  homework: { label: '作業', icon: 'pencil', requiresEventDate: true },
  exam: { label: '考試', icon: 'clipboard', requiresEventDate: true },
  other: { label: '其他', icon: 'more', requiresEventDate: false },
};

const iconPaths = {
  book: '<path d="M12 7c-2.8-2-5.8-2.5-9-1v13c3.2-1.5 6.2-1 9 1 2.8-2 5.8-2.5 9-1V6c-3.2-1.5-6.2-1-9 1v13"/><path d="M6 9.5c1.2-.2 2.2 0 3 .4m6 0c.8-.4 1.8-.6 3-.4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2"/>',
  bag: '<rect x="5" y="7" width="14" height="14" rx="3"/><path d="M9 7V6a3 3 0 0 1 6 0v1M9 13h6m-6 4h6"/>',
  pencil: '<path d="m13.5 6.5 4 4m-11 9-3 .5.5-3L15.5 5a2.8 2.8 0 0 1 4 4zM12 20h8"/>',
  clipboard: '<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="8" y="3" width="8" height="4" rx="1" fill="var(--icon-fill, white)"/><path d="M9 12h6m-6 4h5"/>',
  more: '<circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m10 6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  trash: '<path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
};

const $ = (selector) => document.querySelector(selector);
const workspace = $('#workspace');
const access = $('#access');
const signInForm = $('#sign-in');
const editor = $('#editor');
const entryForm = $('#entry-form');
const missingDateDialog = $('#missing-date-dialog');
const deletion = $('#delete-dialog');
const deleteForm = $('#delete-form');
const calendarDays = $('#calendar-days');

const state = {
  selected: todayInTaipei(),
  visibleMonth: todayInTaipei().slice(0, 7) + '-01',
  entries: [],
  role: null,
  loading: false,
  dataError: false,
};

let cloud;
let stopRole;
let stopEntries;
let editingId;
let deletingId;
let noticeTimer;

function element(tag, className, content) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (content !== undefined) item.textContent = content;
  return item;
}

function icon(name) {
  const holder = element('span', 'icon');
  holder.setAttribute('aria-hidden', 'true');
  holder.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false">${iconPaths[name]}</svg>`;
  return holder;
}

function iconButton(name, label) {
  const button = element('button', 'icon-button item-action');
  button.type = 'button';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.append(icon(name));
  return button;
}

function categoryDot(category) {
  return element('span', 'dot ' + category);
}

function render() {
  const today = todayInTaipei();
  $('#add-entry').hidden = state.role !== 'teacher' || state.loading || state.dataError;
  const { year, month, day, weekday } = dateLabel(state.selected);
  $('#date-month').textContent = `${month} 月`;
  $('#date-number').textContent = day;
  $('#date-year').textContent = `${year} 年`;
  $('#selected-date').replaceChildren(document.createTextNode(`${month} 月 ${day} 日・${weekday}`));
  if (state.selected === today) {
    $('#selected-date').append(element('span', 'day-badge', '今天'));
  }

  const entries = state.entries.filter((entry) => (
    entry.entryDate === state.selected || entry.eventDate === state.selected
  )).sort((first, second) => first.createdAt - second.createdAt || first.id.localeCompare(second.id));
  renderEntries(entries);
  renderCalendar(today);
}

function renderEntries(entries) {
  const message = $('#data-message');
  const container = $('#entries');

  message.hidden = !state.loading && !state.dataError;
  message.textContent = state.dataError ? '讀取事項失敗，請重新整理頁面後再試。' : '正在讀取聯絡事項…';
  container.replaceChildren();

  for (const [category, { label, icon: categoryIcon }] of Object.entries(categories)) {
    const section = element('section', 'entry-group ' + category);
    const heading = element('div', 'category-heading');
    const badge = element('span', 'category-icon');
    badge.append(icon(categoryIcon));
    const title = element('h3', '', label);
    title.id = 'category-' + category;
    section.setAttribute('aria-labelledby', title.id);
    const items = entries.filter((entry) => entry.category === category);
    heading.append(badge, title, element('span', 'count', String(items.length)));
    section.append(heading);

    if (items.length) {
      const list = element('ul', 'entry-list');
      list.append(...items.map(renderEntry));
      section.append(list);
    } else if (message.hidden) {
      section.append(element('p', 'empty-category', '這一天沒有事項'));
    }

    container.append(section);
  }
}

function renderEntry(entry) {
  const item = element('li', 'entry');
  const top = element('div', 'entry-top');
  const classification = entry.category === 'exam' ? examLabel(entry) : '';
  const name = classification ? `${classification}・${entry.title}` : entry.title;
  const title = element('h4', '', name);
  top.append(title);

  if (state.role === 'teacher' && !state.dataError) {
    const actions = element('div', 'entry-actions');
    const edit = iconButton('pencil', '編輯 ' + name);
    const remove = iconButton('trash', '刪除 ' + name);
    edit.addEventListener('click', () => openEditor(entry));
    remove.addEventListener('click', () => {
      deletingId = entry.id;
      $('#delete-item-name').textContent = `「${name}」`;
      setError(deleteForm, '');
      deletion.showModal();
    });
    actions.append(edit, remove);
    top.append(actions);
  }

  item.append(top);
  if (entry.detail) item.append(element('p', 'entry-detail', entry.detail));
  if (entry.eventDate) {
    const event = element('time', 'event-chip', shortDate(entry.eventDate, state.selected));
    event.dateTime = entry.eventDate;
    event.prepend(icon('calendar'));
    item.append(event);
  }
  if (entry.entryDate !== state.selected) {
    item.append(element('small', 'entry-origin', `聯絡簿日期 ${shortDate(entry.entryDate, state.selected)}`));
  }
  return item;
}

function renderCalendar(today) {
  const { year, month } = dateLabel(state.visibleMonth);
  $('#visible-month').textContent = `${year} 年 ${month} 月`;
  const events = new Map();
  for (const entry of state.entries) {
    if (!entry.eventDate) continue;
    if (!events.has(entry.eventDate)) events.set(entry.eventDate, new Set());
    events.get(entry.eventDate).add(entry.category);
  }

  const active = calendarDays.contains(document.activeElement) ? document.activeElement.dataset.date : null;
  const visibleKey = state.visibleMonth.slice(0, 7);
  const buttons = monthDays(state.visibleMonth).map((key) => {
    const cell = element('button', 'calendar-day');
    cell.type = 'button';
    cell.dataset.date = key;
    cell.classList.toggle('outside', !key.startsWith(visibleKey));
    cell.classList.toggle('current', key === today);
    if (key === today) cell.setAttribute('aria-current', 'date');
    cell.setAttribute('aria-pressed', String(key === state.selected));
    const eventCategories = Object.keys(categories).filter((category) => events.get(key)?.has(category));
    const categoryLabel = eventCategories.map((category) => categories[category].label).join('、');
    const label = categoryLabel ? `${fullDate(key)}，${categoryLabel}` : fullDate(key);
    cell.setAttribute('aria-label', label);

    const markers = element('span', 'markers');
    markers.setAttribute('aria-hidden', 'true');
    markers.append(...eventCategories.map(categoryDot));
    cell.append(element('span', 'calendar-number', String(Number(key.slice(-2)))), markers);
    return cell;
  });
  calendarDays.replaceChildren(...buttons);
  if (active) calendarDays.querySelector(`[data-date="${active}"]`)?.focus({ preventScroll: true });
}

function selectDate(key) {
  state.selected = key;
  state.visibleMonth = key.slice(0, 7) + '-01';
  render();
}

function updateEntryFields() {
  const { category, title, eventDate } = entryForm.elements;
  const isExam = category.value === 'exam';
  eventDate.required = categories[category.value].requiresEventDate;
  $('#event-date-label').textContent = eventDate.required ? '截止日期' : '行事曆日期';
  $('#event-date-status').textContent = eventDate.required ? '（必填）' : '（選填）';
  const fields = $('#exam-fields');
  fields.hidden = !isExam;
  fields.disabled = !isExam;
  $('#title-label').textContent = isExam ? '項目' : '事項名稱';
  title.placeholder = isExam ? '輸入考試項目' : '輸入事項名稱';
  $('#event-help').textContent = isExam
    ? '截止日期會顯示在行事曆，並同步到班級成績簿。'
    : '填寫日期後，這筆事項會標記在行事曆的該日。';
}

function openEditor(entry) {
  entryForm.reset();
  editingId = entry?.id;
  $('#editor-title').textContent = entry ? '編輯事項' : '新增事項';
  const { category, title, detail, entryDate, eventDate, subject, examType } = entryForm.elements;
  category.value = entry?.category ?? 'materials';
  const classification = examClassification(entry ?? {});
  subject.value = classification.subject ?? '';
  examType.value = classification.examType ?? '';
  updateEntryFields();
  title.value = entry?.title ?? '';
  detail.value = entry?.detail ?? '';
  entryDate.value = entry?.entryDate ?? state.selected;
  eventDate.value = entry?.eventDate ?? '';
  setError(entryForm, '');
  editor.showModal();
  (category.value === 'exam' && !subject.value ? subject : title).focus();
}

function setError(form, message) {
  const feedback = form.querySelector('.form-error');
  feedback.textContent = message;
  feedback.hidden = !message;
}

function setBusy(form, busy) {
  form.setAttribute('aria-busy', String(busy));
  for (const button of form.querySelectorAll('button')) button.disabled = busy;
}

function notify(message) {
  clearTimeout(noticeTimer);
  const notice = $('#notice');
  notice.textContent = message;
  notice.hidden = false;
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 4500);
}

function showAccess(message, allowSignIn = false) {
  workspace.hidden = true;
  access.hidden = false;
  $('#access-message').textContent = message;
  signInForm.hidden = !allowSignIn;
}

function showWorkspace(role) {
  access.hidden = true;
  workspace.hidden = false;
  state.role = role;
  const mode = $('#mode');
  mode.textContent = !cloud ? '本機預覽' : role === 'teacher' ? '教師' : '唯讀';
  mode.hidden = false;
  render();
}

function handleUser(user) {
  stopRole?.();
  stopEntries?.();
  stopRole = undefined;
  stopEntries = undefined;
  state.entries = [];
  state.role = null;
  state.dataError = false;
  $('#mode').hidden = true;
  $('#sign-out').hidden = !user;

  if (!user) {
    showAccess('請使用班級帳號登入。', true);
    return;
  }

  showAccess('正在確認班級權限…');
  stopRole = cloud.onRole(user.uid, (role) => {
    if (role === state.role && stopEntries) return;
    stopEntries?.();
    stopEntries = undefined;
    state.entries = [];
    if (!role) {
      state.role = null;
      $('#mode').hidden = true;
      showAccess('此帳號尚未開通班級權限，請聯絡老師。');
      return;
    }

    state.loading = true;
    state.dataError = false;
    showWorkspace(role);
    stopEntries = cloud.onEntries((entries) => {
      state.entries = entries;
      state.loading = false;
      state.dataError = false;
      render();
    }, () => {
      state.entries = [];
      state.loading = false;
      state.dataError = true;
      render();
    });
  }, () => {
    stopEntries?.();
    stopEntries = undefined;
    state.entries = [];
    state.role = null;
    $('#mode').hidden = true;
    showAccess('無法確認班級權限，請重新登入後再試。');
  });
}

async function start() {
  $('#class-name').textContent = className;
  $('#access-title').textContent = className;
  document.title = className;
  document.querySelectorAll('[data-icon]').forEach((holder) => holder.append(icon(holder.dataset.icon)));
  for (const [category, { label }] of Object.entries(categories)) {
    const legendItem = element('li');
    legendItem.append(categoryDot(category), document.createTextNode(label));
    $('#legend').append(legendItem);
    $('#field-category').add(new Option(label, category));
  }

  addExamOptions(entryForm.elements);
  showAccess('正在連線到 Firebase…');
  try {
    const firebaseConfig = await loadFirebaseConfig();
    if (!firebaseConfig) {
      state.entries = loadPreview(state.selected);
      showWorkspace('teacher');
      return;
    }

    const { connectClassroom } = await import('./firebase.js');
    cloud = connectClassroom(firebaseConfig, useEmulators);
    cloud.onUser(handleUser);
  } catch {
    showAccess('無法連線到 Firebase，請確認網站設定及網路連線。');
  }
}

workspace.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.day) selectDate(shiftDay(state.selected, Number(button.dataset.day)));
  if (button.dataset.month) {
    state.visibleMonth = shiftMonth(state.visibleMonth, Number(button.dataset.month));
    renderCalendar(todayInTaipei());
  }
  if (button.id === 'today') selectDate(todayInTaipei());
  if (button.dataset.date) {
    selectDate(button.dataset.date);
    if (matchMedia('(max-width: 760px)').matches) $('#selected-date').focus();
  }
  if (button.id === 'add-entry') openEditor();
});

for (const dialog of [editor, deletion]) {
  dialog.querySelectorAll('[data-close]').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });
  dialog.addEventListener('cancel', (event) => {
    if (dialog.querySelector('form').getAttribute('aria-busy') === 'true') event.preventDefault();
  });
}

signInForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(signInForm);
  setBusy(signInForm, true);
  try {
    await cloud.signIn(data.get('email').trim(), data.get('password'));
    signInForm.reset();
  } catch {
    $('#access-message').textContent = '登入失敗，請確認帳號、密碼及網路連線。';
  } finally {
    setBusy(signInForm, false);
  }
});

$('#sign-out').addEventListener('click', async () => {
  try {
    await cloud.signOut();
  } catch {
    notify('登出失敗，請再試一次。');
  }
});

entryForm.elements.category.addEventListener('change', updateEntryFields);
missingDateDialog.addEventListener('close', () => entryForm.elements.eventDate.focus());

entryForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (state.role !== 'teacher') {
    setError(entryForm, '此帳號目前無法編輯事項。');
    return;
  }

  const { eventDate } = entryForm.elements;
  if (eventDate.required && !eventDate.value) {
    missingDateDialog.showModal();
    return;
  }
  if (!entryForm.reportValidity()) return;

  const fields = Object.fromEntries(new FormData(entryForm));
  fields.title = fields.title.trim();
  fields.detail = fields.detail.trim();
  fields.eventDate ||= null;
  if (!fields.title) {
    setError(entryForm, fields.category === 'exam' ? '請輸入考試項目。' : '請輸入事項名稱。');
    entryForm.elements.title.focus();
    return;
  }

  setError(entryForm, '');
  setBusy(entryForm, true);
  try {
    if (cloud) {
      await cloud.save(editingId, fields);
    } else {
      const entries = editingId
        ? state.entries.map((entry) => {
          if (entry.id !== editingId) return entry;
          const updated = { ...entry, ...fields };
          if (fields.category !== 'exam') {
            delete updated.subject;
            delete updated.examType;
          }
          return updated;
        })
        : [...state.entries, { ...fields, id: crypto.randomUUID(), createdAt: Date.now() }];
      savePreview(entries);
      state.entries = entries;
    }
    editor.close();
    if (!editingId || (fields.entryDate !== state.selected && fields.eventDate !== state.selected)) {
      selectDate(fields.entryDate);
    } else {
      render();
    }
    if (document.activeElement === document.body) $('#add-entry').focus();
    notify('已儲存事項。');
  } catch {
    setError(entryForm, '儲存失敗，請再試一次。');
  } finally {
    setBusy(entryForm, false);
  }
});

deleteForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (deleteForm.getAttribute('aria-busy') === 'true') return;
  if (state.role !== 'teacher') {
    setError(deleteForm, '此帳號目前無法刪除事項。');
    return;
  }

  setBusy(deleteForm, true);
  setError(deleteForm, '');
  try {
    if (cloud) {
      await cloud.remove(deletingId);
    } else {
      const entries = state.entries.filter((entry) => entry.id !== deletingId);
      savePreview(entries);
      state.entries = entries;
    }
    deletion.close();
    render();
    if (document.activeElement === document.body) $('#add-entry').focus();
    notify('已刪除事項。');
  } catch {
    setError(deleteForm, '刪除失敗，請再試一次。');
  } finally {
    setBusy(deleteForm, false);
  }
});

start();
