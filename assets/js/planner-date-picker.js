(function (global) {
  'use strict';

  global.WebWindows = global.WebWindows || {};
  if (global.WebWindows.PlannerDatePicker) return;

  const document = global.document;
  const DAY = 86400000;
  const defaults = {
    chooseDate: 'Choose date', previous: 'Previous', next: 'Next',
    chooseMonthYear: 'Choose month and year', today: 'Today',
    cancel: 'Cancel', selectedDate: 'Selected: {date}'
  };
  let state = null;
  let panel = null;
  let sequence = 0;

  function calendarDate(year, month, day) {
    const date = new Date(0);
    date.setUTCHours(12, 0, 0, 0);
    date.setUTCFullYear(year, month, day);
    return date;
  }

  function dateKey(date) {
    return String(date.getUTCFullYear()).padStart(4, '0') + '-' +
      String(date.getUTCMonth() + 1).padStart(2, '0') + '-' +
      String(date.getUTCDate()).padStart(2, '0');
  }

  function parseDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    if (year < 1 || year > 9999 || month < 0 || month > 11 || day < 1 || day > 31) return null;
    const date = calendarDate(year, month, day);
    return dateKey(date) === value ? date : null;
  }

  function locale() {
    return state && state.options.locale || 'en-US';
  }

  function format(date, options) {
    try {
      return new Intl.DateTimeFormat(locale(), Object.assign({ timeZone: 'UTC' }, options)).format(date);
    } catch (_) {
      return new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: 'UTC' }, options)).format(date);
    }
  }

  function text(key, values) {
    let value;
    if (state && typeof state.options.t === 'function') value = state.options.t(key, values);
    if (!value || value === key) value = defaults[key] || key;
    return String(value).replace(/\{(\w+)\}/g, function (whole, name) {
      return values && values[name] != null ? String(values[name]) : whole;
    });
  }

  function todayKey(timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timeZone || state && state.options.timeZone || undefined,
        year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(new Date());
      const value = Object.fromEntries(parts.map(function (part) { return [part.type, part.value]; }));
      return value.year + '-' + value.month + '-' + value.day;
    } catch (_) {
      const now = new Date();
      return String(now.getFullYear()).padStart(4, '0') + '-' +
        String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    }
  }

  function button(className, label, action) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = className;
    element.textContent = label;
    element.setAttribute('data-ww-no-widget-drag', '');
    if (action) element.dataset.pickerAction = action;
    return element;
  }

  function createPanel() {
    const element = document.createElement('section');
    element.className = 'wwp-picker';
    element.dataset.i18nIgnore = '';
    element.setAttribute('role', 'dialog');
    element.setAttribute('aria-modal', 'false');
    element.setAttribute('data-ww-no-widget-drag', '');
    const labelId = 'wwp-picker-label-' + (++sequence);
    element.setAttribute('aria-labelledby', labelId);

    const top = document.createElement('div');
    top.className = 'wwp-picker-top';
    const label = document.createElement('strong');
    label.id = labelId;
    label.dataset.pickerLabel = 'chooseDate';
    const cancel = button('wwp-picker-icon', '×', 'close');
    cancel.dataset.pickerAria = 'cancel';
    top.append(label, cancel);

    const navigation = document.createElement('div');
    navigation.className = 'wwp-picker-nav';
    const previous = button('wwp-picker-icon', '‹', 'previous');
    previous.dataset.pickerAria = 'previous';
    const title = button('wwp-picker-title', '', 'level');
    title.dataset.pickerAria = 'chooseMonthYear';
    const next = button('wwp-picker-icon', '›', 'next');
    next.dataset.pickerAria = 'next';
    navigation.append(previous, title, next);

    const weekdays = document.createElement('div');
    weekdays.className = 'wwp-picker-weekdays';
    weekdays.setAttribute('aria-hidden', 'true');
    const grid = document.createElement('div');
    grid.className = 'wwp-picker-grid';

    const footer = document.createElement('div');
    footer.className = 'wwp-picker-footer';
    const today = button('', '', 'today');
    today.dataset.pickerLabel = 'today';
    const selection = document.createElement('span');
    selection.className = 'wwp-picker-selection';
    const footerCancel = button('', '', 'close');
    footerCancel.dataset.pickerLabel = 'cancel';
    footer.append(today, selection, footerCancel);
    element.append(top, navigation, weekdays, grid, footer);
    element.addEventListener('click', onClick);
    element.addEventListener('keydown', onKeyDown);
    return element;
  }

  function position() {
    if (!state || !panel || !state.options.anchor.isConnected) return;
    const coordinates = global.WebWindowsCoordinates;
    const bounds = coordinates && coordinates.rect
      ? coordinates.rect(state.options.anchor) : state.options.anchor.getBoundingClientRect();
    const viewport = coordinates && coordinates.viewport
      ? coordinates.viewport(panel) : { width: global.innerWidth, height: global.innerHeight };
    const width = Math.max(0, Math.min(288, viewport.width - 24));
    const isBody = state.portal === document.body || state.portal === document.documentElement;
    panel.style.position = isBody ? 'fixed' : 'absolute';
    panel.style.width = width + 'px';
    panel.style.maxHeight = Math.max(0, viewport.height - 24) + 'px';
    const measured = coordinates && coordinates.rect ? coordinates.rect(panel) : panel.getBoundingClientRect();
    const left = Math.max(12, Math.min(bounds.left, viewport.width - measured.width - 12));
    const below = bounds.bottom + 7;
    const above = bounds.top - measured.height - 7;
    let top = below + measured.height <= viewport.height - 12 ? below : above;
    top = Math.max(12, Math.min(top, Math.max(12, viewport.height - measured.height - 12)));
    if (isBody) {
      panel.style.left = left + 'px';
      panel.style.top = top + 'px';
    } else {
      const origin = coordinates && coordinates.rect ? coordinates.rect(state.portal) : state.portal.getBoundingClientRect();
      panel.style.left = left - origin.left + state.portal.scrollLeft - state.portal.clientLeft + 'px';
      panel.style.top = top - origin.top + state.portal.scrollTop - state.portal.clientTop + 'px';
    }
  }

  function focusCursor() {
    if (!state || !panel) return;
    let selector;
    if (state.mode === 'days') selector = '[data-date="' + state.focusedDate + '"]';
    else if (state.mode === 'months') selector = '[data-month="' + state.month + '"]';
    else selector = '[data-year="' + state.year + '"]';
    const target = panel.querySelector(selector) || panel.querySelector('.wwp-picker-title');
    if (target) target.focus({ preventScroll: true });
  }

  function render(restoreCursor) {
    if (!state || !panel) return;
    panel.querySelectorAll('[data-picker-label]').forEach(function (element) {
      element.textContent = text(element.dataset.pickerLabel);
    });
    panel.querySelectorAll('[data-picker-aria]').forEach(function (element) {
      element.setAttribute('aria-label', text(element.dataset.pickerAria));
    });
    const title = panel.querySelector('.wwp-picker-title');
    const weekdays = panel.querySelector('.wwp-picker-weekdays');
    const grid = panel.querySelector('.wwp-picker-grid');
    const selected = parseDate(state.value);
    const today = todayKey();
    const yearStart = Math.max(1, Math.floor(state.year / 12) * 12);
    title.textContent = state.mode === 'days'
      ? format(calendarDate(state.year, state.month, 1), { year: 'numeric', month: 'long' }) + ' ▾'
      : state.mode === 'months'
        ? format(calendarDate(state.year, 0, 1), { year: 'numeric' }) + ' ▾'
        : String(yearStart) + '–' + String(Math.min(9999, yearStart + 11));
    weekdays.hidden = state.mode !== 'days';
    weekdays.replaceChildren();
    for (let day = 0; day < 7; day++) {
      const heading = document.createElement('span');
      heading.textContent = format(calendarDate(2023, 0, day + 1), { weekday: 'short' });
      weekdays.appendChild(heading);
    }
    grid.classList.toggle('wwp-picker-grid--choices', state.mode !== 'days');
    grid.replaceChildren();
    if (state.mode === 'days') {
      const leading = calendarDate(state.year, state.month, 1).getUTCDay();
      const total = calendarDate(state.year, state.month + 1, 0).getUTCDate();
      for (let index = 0; index < leading; index++) {
        const blank = document.createElement('span');
        blank.setAttribute('aria-hidden', 'true');
        grid.appendChild(blank);
      }
      for (let day = 1; day <= total; day++) {
        const date = calendarDate(state.year, state.month, day);
        const key = dateKey(date);
        const item = button('wwp-picker-day', String(day));
        item.dataset.date = key;
        item.classList.toggle('is-selected', key === state.value);
        item.classList.toggle('is-today', key === today);
        item.setAttribute('aria-pressed', String(key === state.value));
        item.setAttribute('aria-label', format(date, { dateStyle: 'full' }));
        if (key === today) item.setAttribute('aria-current', 'date');
        item.tabIndex = key === state.focusedDate ? 0 : -1;
        grid.appendChild(item);
      }
      if (!grid.querySelector('[tabindex="0"]')) grid.querySelector('button').tabIndex = 0;
    } else if (state.mode === 'months') {
      for (let month = 0; month < 12; month++) {
        const item = button('wwp-picker-choice', format(calendarDate(state.year, month, 1), { month: 'long' }));
        item.dataset.month = String(month);
        const isSelected = selected.getUTCFullYear() === state.year && selected.getUTCMonth() === month;
        item.classList.toggle('is-selected', isSelected);
        item.setAttribute('aria-pressed', String(isSelected));
        item.tabIndex = month === state.month ? 0 : -1;
        grid.appendChild(item);
      }
    } else {
      for (let year = yearStart; year <= Math.min(9999, yearStart + 11); year++) {
        const item = button('wwp-picker-choice', format(calendarDate(year, 0, 1), { year: 'numeric' }));
        item.dataset.year = String(year);
        const isSelected = selected.getUTCFullYear() === year;
        item.classList.toggle('is-selected', isSelected);
        item.setAttribute('aria-pressed', String(isSelected));
        item.tabIndex = year === state.year ? 0 : -1;
        grid.appendChild(item);
      }
    }
    panel.querySelector('.wwp-picker-selection').textContent = text('selectedDate', {
      date: format(selected, { dateStyle: 'medium' })
    });
    position();
    if (restoreCursor) focusCursor();
  }

  function movePage(direction) {
    if (!state) return;
    if (state.mode === 'days') {
      const total = Math.max(12, Math.min(9999 * 12 + 11, state.year * 12 + state.month + direction));
      state.year = Math.floor(total / 12);
      state.month = total % 12;
    } else state.year = Math.max(1, Math.min(9999, state.year + direction * (state.mode === 'years' ? 12 : 1)));
    state.focusedDate = dateKey(calendarDate(state.year, state.month, 1));
    render(false);
  }

  function select(value) {
    if (!state || !parseDate(value)) return;
    const onSelect = state.options.onSelect;
    close(true);
    if (typeof onSelect === 'function') onSelect(value);
  }

  function onClick(event) {
    const target = event.target.closest('button');
    if (!state || !target || !panel.contains(target)) return;
    if (target.dataset.date) return select(target.dataset.date);
    if (target.dataset.month != null) {
      state.month = Number(target.dataset.month);
      state.mode = 'days';
      state.focusedDate = dateKey(calendarDate(state.year, state.month, 1));
      return render(true);
    }
    if (target.dataset.year) {
      state.year = Number(target.dataset.year);
      state.mode = 'months';
      return render(true);
    }
    switch (target.dataset.pickerAction) {
      case 'previous': movePage(-1); break;
      case 'next': movePage(1); break;
      case 'level':
        state.mode = state.mode === 'days' ? 'months' : state.mode === 'months' ? 'years' : 'months';
        render(true);
        break;
      case 'today': select(todayKey()); break;
      case 'close': close(true); break;
    }
  }

  function onKeyDown(event) {
    if (!state || !panel) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      return close(true);
    }
    const target = event.target.closest('button');
    if (!target) return;
    const direction = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (target.dataset.date && direction) {
      event.preventDefault();
      const at = new Date(parseDate(target.dataset.date).getTime() + direction * DAY);
      if (at.getUTCFullYear() < 1 || at.getUTCFullYear() > 9999) return;
      state.year = at.getUTCFullYear();
      state.month = at.getUTCMonth();
      state.focusedDate = dateKey(at);
      return render(true);
    }
    if ((event.key === 'PageUp' || event.key === 'PageDown') && target.dataset.date) {
      event.preventDefault();
      movePage(event.key === 'PageUp' ? -1 : 1);
      return focusCursor();
    }
    if (target.classList.contains('wwp-picker-choice') && direction) {
      event.preventDefault();
      const items = Array.from(panel.querySelectorAll('.wwp-picker-choice'));
      const index = items.indexOf(target);
      const step = event.key === 'ArrowUp' ? -3 : event.key === 'ArrowDown' ? 3 : direction;
      const next = items[Math.max(0, Math.min(items.length - 1, index + step))];
      items.forEach(function (item) { item.tabIndex = item === next ? 0 : -1; });
      next.focus({ preventScroll: true });
    }
  }

  function outsidePointer(event) {
    if (!state || !panel || panel.contains(event.target) || state.options.anchor.contains(event.target)) return;
    close(false);
  }

  function close(restoreFocus) {
    if (!state) return;
    const previous = state;
    state = null;
    document.removeEventListener('pointerdown', outsidePointer, true);
    global.removeEventListener('resize', position);
    global.removeEventListener('scroll', position, true);
    global.visualViewport?.removeEventListener('resize', position);
    global.visualViewport?.removeEventListener('scroll', position);
    panel?.remove();
    panel = null;
    previous.options.anchor.setAttribute('aria-expanded', 'false');
    if (restoreFocus !== false && previous.options.anchor.isConnected) {
      previous.options.anchor.focus({ preventScroll: true });
    }
    if (typeof previous.options.onClose === 'function') previous.options.onClose();
  }

  function open(options) {
    if (!options || !options.anchor || !options.anchor.isConnected || !document.body) return false;
    close(false);
    const current = parseDate(options.value) || parseDate(todayKey(options.timeZone));
    state = {
      options: Object.assign({}, options),
      portal: options.container && options.container.nodeType === 1 ? options.container : document.body,
      value: dateKey(current), focusedDate: dateKey(current),
      year: current.getUTCFullYear(), month: current.getUTCMonth(), mode: 'days'
    };
    panel = createPanel();
    state.portal.appendChild(panel);
    options.anchor.setAttribute('aria-haspopup', 'dialog');
    options.anchor.setAttribute('aria-expanded', 'true');
    render(true);
    document.addEventListener('pointerdown', outsidePointer, true);
    global.addEventListener('resize', position);
    global.addEventListener('scroll', position, true);
    global.visualViewport?.addEventListener('resize', position);
    global.visualViewport?.addEventListener('scroll', position);
    return true;
  }

  function refresh(options) {
    if (!state) return;
    const focused = document.activeElement;
    const restoreCursor = panel.contains(focused) && focused.matches('.wwp-picker-day, .wwp-picker-choice');
    if (focused?.dataset.date) state.focusedDate = focused.dataset.date;
    if (options && options.locale) state.options.locale = options.locale;
    if (options && typeof options.t === 'function') state.options.t = options.t;
    if (options && options.timeZone) state.options.timeZone = options.timeZone;
    render(restoreCursor);
  }

  global.WebWindows.PlannerDatePicker = Object.freeze({
    open: open, close: close, refresh: refresh,
    isOpen: function () { return Boolean(state); }
  });
})(window);
