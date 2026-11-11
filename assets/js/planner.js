(function (global) {
  'use strict';

  const WW = global.WebWindows = global.WebWindows || {};
  if (WW.Planner) return;
  const I = WW.PlannerI18n, Core = WW.PlannerStore, Picker = WW.PlannerDatePicker;
  if (!I || !Core || !Picker) return;
  const ID = 'plannerWidget';
  let widget, layer, modal, editor, store, unsubscribe, currentScope, selectedDate, sessionReady = false;
  let returnFocus, statusKey = '', noticeRoot, notices = [], audioContext;
  const watchedNotifications = new WeakSet();
  const t = (key, values) => I.t(key, values);
  const manager = () => WW.workspaces;
  const zone = () => global.WebWindowsLocale?.getRegion?.().timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const today = () => Core.dateKey(Date.now(), zone());

  function node(tag, className, text) {
    const value = document.createElement(tag);
    if (className) value.className = className;
    if (text != null) value.textContent = text;
    return value;
  }
  function label(key, tag = 'span', className = '') {
    const value = node(tag, className, t(key));
    value.dataset.wwpKey = key;
    return value;
  }
  function button(key, action, className = 'wwp-button', symbol) {
    const value = node('button', className, symbol ?? t(key));
    value.type = 'button';
    value.dataset.wwNoWidgetDrag = '';
    if (action) value.dataset.wwpAction = action;
    if (symbol != null) value.dataset.wwpAria = key;
    else value.dataset.wwpKey = key;
    value.setAttribute('aria-label', t(key));
    return value;
  }
  function emitChange() { global.dispatchEvent(new CustomEvent('webwindows:planner-changed')); }
  function events() {
    try { return store?.list() || []; } catch (_) { return []; }
  }
  function preferences() {
    try { return store?.getPreferences() || { enabled: true, sound: false }; }
    catch (_) { return { enabled: false, sound: false }; }
  }
  function getSettings() {
    const saved = manager()?.getActiveWorkspace?.()?.widgets?.find(item => item.id === ID);
    return { visible: saved ? saved.visible !== false : widget ? !widget.classList.contains('ww-workspace-widget-hidden') : true, ...preferences() };
  }
  function showStatus(key) { statusKey = key; if (widget) renderWidget(); }
  function showStorageError() {
    statusKey = 'storageUnavailable';
    const status = widget?.querySelector('.wwp-status');
    if (status) { status.textContent = t(statusKey); status.hidden = false; }
  }
  function setVisible(visible) {
    if (!widget) return false;
    if (!visible) Picker.close();
    if (!visible && widget.contains(document.activeElement)) document.activeElement.blur();
    const changed = manager()?.setDesktopWidgetVisibility?.(ID, Boolean(visible));
    if (!changed) {
      widget.classList.toggle('ww-workspace-widget-hidden', !visible);
      widget.inert = !visible;
      widget.setAttribute('aria-hidden', String(!visible));
      try { localStorage.setItem('webwindows.planner.widget-visible', String(Boolean(visible))); } catch (_) {}
    }
    emitChange();
    return true;
  }
  function setPreferences(value) {
    try {
      store?.setPreferences(value);
      if (!preferences().enabled) { notices = []; renderNotices(); }
      if (value.sound) unlockSound();
      syncSettings(); emitChange();
      return true;
    } catch (_) { showStatus('storageUnavailable'); return false; }
  }
  function getScope() {
    try {
      if (document.documentElement.getAttribute('data-auth-state') === 'authenticated') {
        const user = JSON.parse(sessionStorage.getItem('webwindows_user') || 'null');
        const id = user?.id || user?.uid || user?.username;
        if (id) return 'user:' + String(id);
      }
    } catch (_) {}
    return 'guest';
  }
  function connectStore() {
    const next = getScope();
    if (store && next === currentScope) return;
    store?.stop(); unsubscribe?.(); closeModal(); notices = []; renderNotices();
    currentScope = next;
    statusKey = '';
    store = Core.createStore({ scope: next, onDue: onDue, onError: showStorageError });
    unsubscribe = store.subscribe(() => {
      if (!preferences().enabled) notices = [];
      const current = events();
      notices = notices.filter(item => current.some(event => event.id === item.event.id && event.revision === item.event.revision));
      renderWidget(); renderList(); syncSettings(); renderNotices(); emitChange();
    });
    store.start();
    renderWidget(); emitChange();
  }
  function localParts(value, timeZone) { return Core.localParts(value, timeZone); }
  function partsFor(value, timeZone) {
    const parts = localParts(value, timeZone);
    return { date: String(parts.year).padStart(4, '0') + '-' + String(parts.month).padStart(2, '0') + '-' + String(parts.day).padStart(2, '0'), time: String(parts.hour).padStart(2, '0') + ':' + String(parts.minute).padStart(2, '0') };
  }
  function dateEvents(date) {
    return events().filter(event => Core.dateKey(event.startAt, zone()) <= date && Core.dateKey(Date.parse(event.endAt) - 1, zone()) >= date).sort((a, b) => a.startAt.localeCompare(b.startAt));
  }
  function eventState(event) {
    const now = Date.now();
    return now < Date.parse(event.startAt) ? 'upcoming' : now < Date.parse(event.endAt) ? 'inProgress' : 'ended';
  }
  function timeLine(event) {
    const startDate = Core.dateKey(event.startAt, zone()), endDate = Core.dateKey(event.endAt, zone());
    return I.formatTime(event.startAt, zone()) + '–' + (startDate !== endDate ? I.formatDate(endDate) + ' ' : '') + I.formatTime(event.endAt, zone()) + ' · ' + I.duration((Date.parse(event.endAt) - Date.parse(event.startAt)) / 60000);
  }
  function leadText(event) {
    const minutes = Math.ceil((Date.parse(event.startAt) - Date.now()) / 60000);
    return minutes > 0 && minutes < 1440 ? t('inMinutes', { minutes }) : t(eventState(event));
  }
  function dateText(value) { return I.formatDate(value, { weekday: false }) + ' ▾'; }
  function translateTree(root) {
    if (!root) return;
    root.querySelectorAll('[data-wwp-key]').forEach(element => {
      element.textContent = t(element.dataset.wwpKey);
      if (element.tagName === 'BUTTON') element.setAttribute('aria-label', element.textContent);
    });
    root.querySelectorAll('[data-wwp-aria]').forEach(element => element.setAttribute('aria-label', t(element.dataset.wwpAria)));
  }
  function renderWidget() {
    if (!widget || !store) return;
    widget.setAttribute('aria-label', t('planner'));
    translateTree(widget);
    const dateButton = widget.querySelector('[data-wwp-action="date"]');
    dateButton.textContent = dateText(selectedDate); dateButton.value = selectedDate;
    const all = dateEvents(selectedDate);
    const items = selectedDate === today() ? all.filter(event => eventState(event) !== 'ended') : all;
    widget.querySelector('.wwp-day-label').textContent = (selectedDate === today() ? t('today') : I.formatDate(selectedDate)) + ' · ' + t('dayCount', { count: all.length });
    const body = widget.querySelector('.wwp-events'); body.replaceChildren();
    if (!items.length) {
      const empty = node('div', 'wwp-empty', t('noEvents'));
      empty.append(button('addPlan', 'new', 'wwp-link')); body.append(empty);
    } else {
      const first = items[0], header = node('div', 'wwp-next');
      header.append(node('span', '', t(selectedDate === today() ? 'nextEvent' : eventState(first))), node('span', '', leadText(first)));
      const title = button('', '', 'wwp-event-title'); delete title.dataset.wwpKey; title.textContent = first.title; title.setAttribute('aria-label', first.title); title.dataset.wwpEdit = first.id;
      body.append(header, title, node('div', 'wwp-time', timeLine(first)));
      items.slice(1, 3).forEach(event => {
        const row = node('div', 'wwp-following'), titleButton = button('', '', '');
        delete titleButton.dataset.wwpKey; titleButton.textContent = event.title; titleButton.setAttribute('aria-label', event.title); titleButton.dataset.wwpEdit = event.id;
        row.append(node('span', '', I.formatTime(event.startAt, zone())), titleButton); body.append(row);
      });
    }
    widget.querySelector('.wwp-workspace-name').textContent = manager()?.getActiveWorkspace?.()?.name || '';
    const status = widget.querySelector('.wwp-status');
    status.textContent = store.getError?.() ? t('storageUnavailable') : statusKey ? t(statusKey) : '';
    status.hidden = !status.textContent;
    widget.querySelectorAll('[data-wwp-action="new"]').forEach(control => {
      control.disabled = ['corrupt-storage', 'storage-unavailable'].includes(store.getError?.()?.code);
    });
  }
  function openDate(anchor, value, onSelect) {
    Picker.open({ anchor, value, onSelect, locale: I.locale(), timeZone: zone(), t });
  }
  function changeDay(offset) {
    const date = new Date(selectedDate + 'T12:00:00Z'); date.setUTCDate(date.getUTCDate() + offset);
    selectedDate = date.toISOString().slice(0, 10); renderWidget();
  }
  function mountWidget() {
    widget = node('section', 'wwp-widget'); widget.id = ID;
    widget.dataset.wwWorkspaceWidget = ID; widget.dataset.i18nIgnore = '';
    widget.setAttribute('aria-label', t('planner'));
    const header = node('header', 'wwp-header'), heading = node('div', 'wwp-header-title'), actions = node('div', 'wwp-actions');
    const icon = node('span', 'wwp-icon-calendar'); icon.setAttribute('aria-hidden', 'true');
    heading.append(icon, label('planner'));
    const grip = button('dragHandle', '', 'wwp-grip', '⠿'); grip.dataset.wwCursor = 'move';
    actions.append(grip, button('newPlan', 'new', 'wwp-icon-button', '+'), button('hideWidget', 'hide', 'wwp-icon-button', '×'));
    header.append(heading, actions);
    const body = node('div', 'wwp-body'); body.dataset.wwNoWidgetDrag = '';
    const datebar = node('div', 'wwp-datebar');
    datebar.append(button('previous', 'previous-day', 'wwp-icon-button', '‹'), button('chooseDate', 'date', 'wwp-date-button'), button('next', 'next-day', 'wwp-icon-button', '›'), button('today', 'today', 'wwp-link'));
    datebar.querySelector('[data-wwp-action="date"]').setAttribute('aria-haspopup', 'dialog');
    delete datebar.querySelector('[data-wwp-action="date"]').dataset.wwpKey;
    datebar.querySelector('[data-wwp-action="date"]').dataset.wwpAria = 'chooseDate';
    body.append(datebar, node('div', 'wwp-day-label'), node('div', 'wwp-events'));
    const footer = node('footer', 'wwp-footer'), footerActions = node('div', 'wwp-actions');
    footerActions.append(button('allPlans', 'plans', 'wwp-link'), button('settings', 'settings', 'wwp-icon-button', '⚙'));
    footer.append(footerActions, node('span', 'wwp-workspace-name'));
    const status = node('div', 'wwp-status'); status.setAttribute('role', 'status'); status.hidden = true;
    widget.append(header, body, footer, status);
    widget.addEventListener('webwindows:desktop-widget-visibility', event => {
      if (event.detail?.visible === false) Picker.close();
      if (!event.detail?.visible && widget.contains(document.activeElement)) document.activeElement.blur();
      if (!event.detail?.geometry) { widget.style.removeProperty('left'); widget.style.removeProperty('top'); widget.style.removeProperty('right'); }
      emitChange();
    });
    document.body.append(widget);
    if (!manager()) {
      try { if (localStorage.getItem('webwindows.planner.widget-visible') === 'false') setVisible(false); } catch (_) {}
    }
    bindDrag(grip);
    renderWidget();
  }
  function bindDrag(grip) {
    let dragging;
    grip.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const point = global.WebWindowsCoordinates?.point?.(event) || { x: event.clientX, y: event.clientY };
      const rect = global.WebWindowsCoordinates?.rect?.(widget) || widget.getBoundingClientRect();
      dragging = { id: event.pointerId, point, left: rect.left, top: rect.top };
      grip.setPointerCapture?.(event.pointerId); event.preventDefault();
    });
    grip.addEventListener('pointermove', event => {
      if (!dragging || event.pointerId !== dragging.id) return;
      const point = global.WebWindowsCoordinates?.point?.(event) || { x: event.clientX, y: event.clientY };
      const viewport = global.WebWindowsCoordinates?.viewport?.(widget) || { width: innerWidth, height: innerHeight };
      widget.classList.remove('ww-workspace-widget-positioned');
      widget.style.left = Math.max(0, Math.min(viewport.width - widget.offsetWidth, dragging.left + point.x - dragging.point.x)) + 'px';
      widget.style.top = Math.max(0, Math.min(viewport.height - widget.offsetHeight - 45, dragging.top + point.y - dragging.point.y)) + 'px';
      widget.style.right = 'auto';
    });
    const finish = event => {
      if (!dragging || event.pointerId !== dragging.id) return;
      dragging = null;
      manager()?.captureWorkspaceScene?.();
      manager()?.setDesktopWidgetVisibility?.(ID, true);
    };
    grip.addEventListener('pointerup', finish); grip.addEventListener('pointercancel', finish);
  }
  function closeModal() {
    Picker.close();
    if (!layer) return;
    const old = layer; layer = null; modal = null; editor = null; old.remove();
    if (returnFocus?.isConnected && !returnFocus.closest('[inert]')) returnFocus.focus();
    returnFocus = null;
  }
  function createModal(key, kind) {
    closeModal(); returnFocus = document.activeElement;
    layer = node('div', 'wwp-modal-layer'); layer.dataset.i18nIgnore = '';
    modal = node('section', 'wwp-modal'); modal.dataset.wwpModal = kind;
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
    const header = node('header', 'wwp-modal-header'), title = label(key, 'h2');
    title.id = 'wwp-modal-heading'; modal.setAttribute('aria-labelledby', title.id);
    header.append(title, button('close', 'close-modal', 'wwp-icon-button', '×')); modal.append(header); layer.append(modal);
    layer.addEventListener('keydown', event => {
      if (Picker.isOpen()) return;
      if (event.key === 'Escape') { event.preventDefault(); closeModal(); return; }
      if (event.key !== 'Tab') return;
      const elements = [...modal.querySelectorAll('button,input,select,textarea,a[href]')].filter(element => !element.disabled && element.getClientRects().length);
      const first = elements[0], last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    });
    document.body.append(layer);
    header.querySelector('button').focus();
    return modal;
  }
  function openPlans() {
    if (!store) return false;
    const panel = createModal('allPlans', 'plans');
    const actions = node('div', 'wwp-actions'); actions.append(button('newPlan', 'new', 'wwp-button wwp-primary'));
    panel.querySelector('.wwp-modal-header').append(actions);
    panel.append(node('div', 'wwp-plan-list'));
    renderList(); return true;
  }
  function renderList() {
    if (!modal || modal.dataset.wwpModal !== 'plans') return;
    translateTree(modal);
    const list = modal.querySelector('.wwp-plan-list'); list.replaceChildren();
    const records = events().sort((a, b) => a.startAt.localeCompare(b.startAt));
    if (!records.length) { list.append(node('div', 'wwp-empty', t(store.getError?.() ? 'storageUnavailable' : 'noEvents'))); return; }
    let group;
    records.forEach(event => {
      const date = Core.dateKey(event.startAt, zone());
      if (date !== group) { list.append(node('h3', '', I.formatDate(date))); group = date; }
      const row = node('button', 'wwp-list-row'); row.type = 'button'; row.dataset.wwpEdit = event.id;
      row.append(node('span', '', I.formatTime(event.startAt, zone())), node('strong', '', event.title), node('small', '', timeLine(event) + ' · ' + t(eventState(event)))); list.append(row);
    });
  }
  function formField(key, field, type = 'text') {
    const wrapper = node('label', 'wwp-field'); wrapper.append(label(key));
    const input = node(type === 'textarea' ? 'textarea' : type === 'select' ? 'select' : 'input');
    if (input.tagName === 'INPUT') input.type = type;
    input.dataset.wwpField = field; input.name = field;
    wrapper.append(input); return wrapper;
  }
  function dateField(key, field) {
    const wrapper = node('div', 'wwp-field'), id = 'wwp-' + field + '-label';
    const text = label(key); text.id = id;
    const trigger = button('chooseDate', 'form-date', 'wwp-date-button'); trigger.dataset.wwpField = field;
    delete trigger.dataset.wwpKey; trigger.dataset.wwpAria = 'chooseDate';
    trigger.setAttribute('aria-labelledby', id); trigger.setAttribute('aria-haspopup', 'dialog'); wrapper.append(text, trigger); return wrapper;
  }
  function editorField(name) { return modal?.querySelector('[data-wwp-field="' + name + '"]'); }
  function reminderOptions() {
    const select = editorField('reminder'); if (!select) return;
    const value = select.value;
    select.replaceChildren();
    [null, 0, 5, 10, 15, 30].forEach(minutes => {
      const option = node('option', '', minutes == null ? t('noReminder') : minutes === 0 ? t('atTime') : t('minutesBefore', { minutes }));
      option.value = minutes == null ? 'none' : String(minutes); select.append(option);
    });
    select.value = value || '15';
  }
  function foldOptions(field) {
    const value = field.value; field.replaceChildren();
    [['', 'ambiguousTime'], ['0', 'earlierTime'], ['1', 'laterTime']].forEach(([key, text]) => { const option = node('option', '', t(text)); option.value = key; field.append(option); });
    field.value = value;
  }
  function updateEditorLanguage() {
    if (!editor || !modal) return;
    translateTree(modal);
    for (const name of ['startDate', 'endDate']) editorField(name).textContent = dateText(editorField(name).value);
    reminderOptions();
    foldOptions(editorField('startFold')); foldOptions(editorField('endFold'));
    modal.querySelector('.wwp-zone').textContent = t('timeZone') + ' · ' + editor.timeZone;
    updateDuration();
  }
  function normalizeClock(value) {
    if (!/^\d{3,4}$/.test(value)) return value;
    const digits = value.padStart(4, '0');
    return digits.slice(0, 2) + ':' + digits.slice(2);
  }
  function resolveEditor(showError = false) {
    if (!editor) return null;
    const results = {}, values = {};
    for (const part of ['start', 'end']) {
      results[part] = Core.resolveLocal(editorField(part + 'Date').value, normalizeClock(editorField(part + 'Time').value), editor.timeZone);
      const fold = editorField(part + 'Fold'), ambiguous = results[part].kind === 'ambiguous';
      fold.closest('.wwp-field').hidden = !ambiguous;
      if (results[part].kind === 'invalid' || (ambiguous && fold.value === '')) {
        if (showError) formError(ambiguous ? 'ambiguousTime' : 'invalidTime');
        return null;
      }
      values[part] = results[part].instants[ambiguous ? Number(fold.value) : 0];
    }
    if (Date.parse(values.end) <= Date.parse(values.start)) { if (showError) formError('invalidRange'); return null; }
    return values;
  }
  function updateDuration() {
    if (!editor || !modal) return;
    try {
      const values = resolveEditor();
      modal.querySelector('.wwp-duration').textContent = t('duration') + (values ? ' · ' + I.duration((Date.parse(values.end) - Date.parse(values.start)) / 60000) : ' · —');
    } catch (_) { modal.querySelector('.wwp-duration').textContent = t('duration') + ' · —'; }
  }
  function formError(key) {
    if (!modal) return;
    editor.errorKey = key;
    const error = modal.querySelector('.wwp-error'); error.textContent = t(key); error.hidden = false;
  }
  function openEditor(id) {
    if (!store) return false;
    const existing = events().find(event => event.id === id);
    if (['corrupt-storage', 'storage-unavailable'].includes(store.getError?.()?.code)) { showStorageError(); return false; }
    const timeZone = existing?.timeZone || zone();
    const now = Date.now(), next = new Date(Math.ceil((now + 60000) / 1800000) * 1800000);
    const nextParts = partsFor(next, timeZone);
    const start = existing ? partsFor(existing.startAt, timeZone) : { date: selectedDate === today() ? nextParts.date : selectedDate, time: nextParts.time };
    const end = existing ? partsFor(existing.endAt, timeZone) : { date: start.date, time: '00:00' };
    if (!existing) {
      const [hour, minute] = start.time.split(':').map(Number), total = hour * 60 + minute + 60;
      end.time = String(Math.floor(total / 60) % 24).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
      if (total >= 1440) { const date = new Date(start.date + 'T12:00:00Z'); date.setUTCDate(date.getUTCDate() + 1); end.date = date.toISOString().slice(0, 10); }
    }
    const panel = createModal(existing ? 'editPlan' : 'newPlan', 'editor');
    editor = { id: existing?.id, timeZone, errorKey: '' };
    const form = node('form', 'wwp-event-form'); form.noValidate = true;
    form.append(formField('title', 'title'));
    const dates = node('div', 'wwp-grid-two'); dates.append(dateField('startDate', 'startDate'), dateField('endDate', 'endDate'));
    const times = node('div', 'wwp-grid-two'); times.append(formField('startTime', 'startTime'), formField('endTime', 'endTime'));
    const folds = node('div', 'wwp-grid-two'); folds.append(formField('startTime', 'startFold', 'select'), formField('endTime', 'endFold', 'select'));
    folds.querySelectorAll('.wwp-field').forEach(element => { element.hidden = true; });
    const context = node('div', 'wwp-context'); context.append(node('span', 'wwp-duration'), node('span', 'wwp-zone'));
    form.append(dates, times, folds, context, formField('reminder', 'reminder', 'select'), formField('note', 'note', 'textarea'));
    const error = node('div', 'wwp-error'); error.hidden = true; error.setAttribute('role', 'alert'); form.append(error);
    const footer = node('footer', 'wwp-modal-footer');
    if (existing) footer.append(button('delete', 'delete', 'wwp-button wwp-danger'));
    footer.append(node('span', 'wwp-spacer'), button('cancel', 'close-modal'), button('save', 'save', 'wwp-button wwp-primary')); form.append(footer); panel.append(form);
    editorField('title').value = existing?.title || ''; editorField('title').maxLength = 200;
    editorField('note').value = existing?.note || ''; editorField('note').maxLength = 4000;
    for (const part of ['start', 'end']) {
      const value = part === 'start' ? start : end;
      editorField(part + 'Date').value = value.date; editorField(part + 'Time').value = value.time;
      editorField(part + 'Time').inputMode = 'numeric'; editorField(part + 'Time').placeholder = 'HH:mm'; editorField(part + 'Time').maxLength = 5;
    }
    updateEditorLanguage(); editorField('reminder').value = existing?.reminderMinutesBefore === null ? 'none' : String(existing?.reminderMinutesBefore ?? 15);
    if (existing) {
      for (const part of ['start', 'end']) {
        const value = part === 'start' ? start : end;
        const resolved = Core.resolveLocal(value.date, value.time, timeZone);
        const fold = resolved.instants.indexOf(existing[part + 'At']);
        editorField(part + 'Fold').value = resolved.kind === 'ambiguous' && fold >= 0 ? String(fold) : '';
      }
      updateDuration();
    }
    form.addEventListener('submit', event => { event.preventDefault(); saveEvent(); });
    form.addEventListener('input', event => {
      const name = event.target.dataset.wwpField;
      if (name !== 'startTime' && name !== 'endTime') return;
      editorField(name.replace('Time', 'Fold')).value = '';
      updateDuration();
    });
    form.addEventListener('change', event => {
      const field = event.target;
      const name = field.dataset.wwpField;
      if (name === 'startTime' || name === 'endTime') field.value = normalizeClock(field.value);
      updateDuration();
    });
    form.addEventListener('keydown', event => { if (event.key === 'Enter' && event.target.tagName === 'INPUT') { event.preventDefault(); saveEvent(); } });
    editorField('title').focus(); return true;
  }
  function saveEvent() {
    if (!editor) return;
    const title = editorField('title').value.trim(); if (!title) { formError('invalidTitle'); return; }
    try {
      const times = resolveEditor(true); if (!times) return;
      const data = { title, startAt: times.start, endAt: times.end, timeZone: editor.timeZone, reminderMinutesBefore: editorField('reminder').value === 'none' ? null : Number(editorField('reminder').value), note: editorField('note').value };
      const event = editor.id ? store.update(editor.id, data) : store.create(data);
      selectedDate = Core.dateKey(event.startAt, zone()); closeModal(); showStatus('eventSaved'); renderWidget();
    } catch (_) { formError('savingFailed'); }
  }
  async function deleteEvent() {
    const id = editor?.id, event = events().find(item => item.id === id); if (!event) return;
    if (!WW.dialog?.confirm) { formError('settingsUnavailable'); return; }
    const accepted = await WW.dialog.confirm(t('deleteConfirm', { title: event.title }), { title: t('deleteTitle'), confirmLabel: t('delete'), cancelLabel: t('cancel') });
    if (!accepted || editor?.id !== id) return;
    try { store.remove(id); closeModal(); showStatus('eventDeleted'); } catch (_) { formError('savingFailed'); }
  }
  function settingRow(key, help, name) {
    const row = node('label', 'wwp-setting'), text = node('span'); text.append(label(key, 'strong'), label(help, 'small'));
    const input = node('input'); input.type = 'checkbox'; input.dataset.wwpSetting = name;
    input.addEventListener('change', () => name === 'visible' ? setVisible(input.checked) : setPreferences({ [name]: input.checked }));
    row.append(text, input); return row;
  }
  function openSettings() {
    const panel = createModal('settingsHeading', 'settings');
    panel.append(settingRow('showWidget', 'showWidgetHelp', 'visible'), settingRow('remindersEnabled', 'remindersHelp', 'enabled'), settingRow('sound', 'soundHelp', 'sound'), label('localOnly', 'p', 'wwp-limits'), label('noticeLimits', 'p', 'wwp-limits'));
    syncSettings();
  }
  function syncSettings() {
    if (!modal || modal.dataset.wwpModal !== 'settings') return;
    translateTree(modal); const values = getSettings();
    modal.querySelectorAll('[data-wwp-setting]').forEach(input => { input.checked = Boolean(values[input.dataset.wwpSetting]); });
  }
  function onDue(event, meta) {
    if (!preferences().enabled) return;
    if (!notices.some(item => item.event.id === event.id)) notices.push({ event, late: meta.late, played: false });
    renderNotices();
  }
  function blockedByOtherNotice() {
    if (document.querySelector('#ww-disaster-alerts .ww-disaster-alert')) return true;
    const chat = document.getElementById('ww-island');
    return chat && getComputedStyle(chat).display !== 'none' && getComputedStyle(chat).visibility !== 'hidden';
  }
  function unlockSound() {
    if (!preferences().sound) return;
    try { const Audio = global.AudioContext || global.webkitAudioContext; if (!Audio) return; audioContext ||= new Audio(); audioContext.resume()?.catch(() => {}); } catch (_) {}
  }
  function playSound() {
    if (document.visibilityState === 'hidden' || !audioContext || audioContext.state !== 'running') return;
    try {
      const now = audioContext.currentTime;
      [660, 880].forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator(), gain = audioContext.createGain(), start = now + index * .16;
        oscillator.frequency.value = frequency; gain.gain.setValueAtTime(0, start); gain.gain.linearRampToValueAtTime(.045, start + .02); gain.gain.exponentialRampToValueAtTime(.001, start + .13);
        oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(start); oscillator.stop(start + .15);
      });
    } catch (_) {}
  }
  function renderNotices() {
    if (!noticeRoot) return;
    const first = notices[0]; noticeRoot.hidden = !first || blockedByOtherNotice() || !sessionReady;
    if (!first) { noticeRoot.replaceChildren(); return; }
    const icon = node('span', 'wwp-icon-calendar'); icon.setAttribute('aria-hidden', 'true');
    const content = node('div', 'wwp-island-content'), meta = node('div', 'wwp-island-meta');
    meta.append(node('span', '', t('reminderHeading')), node('span', '', first.late ? t('alreadyStarted') : leadText(first.event)));
    content.append(meta, node('strong', '', first.event.title), node('div', 'wwp-time', timeLine(first.event)));
    if (notices.length > 1) content.append(node('div', 'wwp-time', t('moreEvents', { count: notices.length - 1 })));
    const actions = node('div', 'wwp-island-actions'); actions.append(button('snooze', 'snooze'), button('close', 'dismiss')); content.append(actions); noticeRoot.replaceChildren(icon, content);
    if (!noticeRoot.hidden && !first.played) { first.played = true; if (!first.late && preferences().sound) playSound(); }
  }
  function watchNotices() {
    for (const element of [document.getElementById('ww-island'), document.getElementById('ww-disaster-alerts')]) {
      if (element && !watchedNotifications.has(element)) {
        watchedNotifications.add(element); new MutationObserver(renderNotices).observe(element, { childList: true, attributes: true, attributeFilter: ['style', 'class'] });
      }
    }
  }
  function languageChanged() {
    renderWidget(); renderList(); updateEditorLanguage(); syncSettings(); renderNotices();
    if (editor?.errorKey && modal) modal.querySelector('.wwp-error').textContent = t(editor.errorKey);
    Picker.refresh({ locale: I.locale(), timeZone: zone(), t });
  }
  function start() {
    if (widget) return;
    sessionReady = true; selectedDate = today();
    noticeRoot = node('section', 'wwp-island'); noticeRoot.id = 'ww-planner-island'; noticeRoot.hidden = true;
    noticeRoot.dataset.i18nIgnore = ''; noticeRoot.setAttribute('role', 'status'); noticeRoot.setAttribute('aria-live', 'polite'); document.body.append(noticeRoot);
    connectStore(); mountWidget();
    watchNotices(); new MutationObserver(watchNotices).observe(document.body, { childList: true });
    global.setInterval(() => { renderWidget(); renderList(); renderNotices(); }, 60000);
  }
  document.addEventListener('click', event => {
    const trigger = event.target.closest?.('[data-wwp-action], [data-wwp-edit]');
    if (!trigger || !trigger.closest('.wwp-widget,.wwp-modal,.wwp-island')) return;
    unlockSound();
    if (trigger.dataset.wwpEdit) { openEditor(trigger.dataset.wwpEdit); return; }
    const action = trigger.dataset.wwpAction;
    if (action === 'date') openDate(trigger, selectedDate, value => { selectedDate = value; renderWidget(); });
    if (action === 'form-date' && editor) openDate(trigger, trigger.value, value => {
      if (trigger.value !== value) editorField(trigger.dataset.wwpField.replace('Date', 'Fold')).value = '';
      trigger.value = value; trigger.textContent = dateText(value); updateDuration();
    });
    if (action === 'new') openEditor();
    if (action === 'plans') openPlans();
    if (action === 'settings') openSettings();
    if (action === 'hide') setVisible(false);
    if (action === 'previous-day') changeDay(-1);
    if (action === 'next-day') changeDay(1);
    if (action === 'today') { selectedDate = today(); renderWidget(); }
    if (action === 'save') saveEvent();
    if (action === 'delete') deleteEvent();
    if (action === 'close-modal') closeModal();
    if (action === 'dismiss' || action === 'snooze') {
      const item = notices.shift(); if (!item) return;
      try { action === 'snooze' ? store.snooze(item.event.id, 10) : store.dismiss(item.event.id); } catch (_) { showStatus('storageUnavailable'); }
      renderNotices();
    }
  });
  global.addEventListener('webwindows:session-ready', start);
  global.addEventListener('webwindows:auth-state', () => { if (sessionReady) connectStore(); });
  global.addEventListener('webwindows:language-changed', languageChanged);
  global.addEventListener('webwindows:region-changed', () => { selectedDate = today(); languageChanged(); });
  global.addEventListener('webwindows:workspace-changed', () => { if (!widget) return; closeModal(); renderWidget(); emitChange(); });
  global.addEventListener('storage', event => { if (['lang', 'webwindows.taskbar.clock12', 'webwindows.region', 'webwindows.timeZone'].includes(event.key)) languageChanged(); });
  global.addEventListener('focus', () => { if (widget) { renderWidget(); renderNotices(); } });
  global.addEventListener('pagehide', () => store?.stop());
  global.addEventListener('pageshow', () => { if (sessionReady) store?.start(); });
  document.addEventListener('pointerdown', unlockSound, { passive: true });
  const maybeStart = () => { if (!document.documentElement.classList.contains('ww-boot-pending') && !document.getElementById('boot-loader')) start(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maybeStart, { once: true }); else maybeStart();
  WW.Planner = Object.freeze({ getSettings, setVisible, setPreferences, openPlans, openEditor, openSettings, getStore: () => store, getSelectedDate: () => selectedDate, checkReminders: now => store?.check(now) });
})(window);
