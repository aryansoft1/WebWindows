(function () {
  'use strict';
  var section, host, controls = {}, listeners = [];

  function desktop() {
    try { if (window.parent !== window && window.parent.location.origin === window.location.origin) return window.parent; } catch (_) {}
    return window;
  }
  function api() { try { return host.WebWindows && host.WebWindows.Planner; } catch (_) { return null; } }
  function i18n() { return window.WebWindows && window.WebWindows.PlannerI18n; }
  function translated(element, key) { element.dataset.wwpKey = key; element.textContent = i18n().t(key); return element; }
  function row(id, labelKey, helpKey) {
    var label = document.createElement('label');
    label.className = 'settings-switch-row';
    label.htmlFor = id;
    var words = document.createElement('span');
    words.appendChild(translated(document.createElement('span'), labelKey));
    var help = translated(document.createElement('span'), helpKey);
    help.className = 'settings-help';
    words.appendChild(help);
    var toggle = document.createElement('input');
    toggle.id = id;
    toggle.type = 'checkbox';
    toggle.className = 'settings-switch';
    label.append(words, toggle);
    section.appendChild(label);
    return toggle;
  }
  function translate() {
    if (!section || !i18n()) return;
    section.querySelectorAll('[data-wwp-key]').forEach(function (element) { element.textContent = i18n().t(element.dataset.wwpKey); });
  }
  function sync() {
    if (!section) return;
    translate();
    var service = api(), settings = null;
    try { if (service && typeof service.getSettings === 'function') settings = service.getSettings(); } catch (_) {}
    var available = Boolean(settings && typeof service.setVisible === 'function' && typeof service.setPreferences === 'function');
    controls.visible.disabled = !available;
    controls.enabled.disabled = !available;
    controls.sound.disabled = !available;
    controls.plans.disabled = !available || typeof service.openPlans !== 'function';
    if (available) {
      controls.visible.checked = settings.visible !== false;
      controls.enabled.checked = settings.enabled !== false;
      controls.sound.checked = settings.sound === true;
    }
    controls.unavailable.hidden = available;
    controls.unavailable.dataset.wwpKey = host === window ? 'standaloneSettingsHelp' : 'settingsUnavailable';
    controls.unavailable.textContent = i18n().t(controls.unavailable.dataset.wwpKey);
  }
  function listen(target, name, callback) {
    target.addEventListener(name, callback);
    listeners.push(function () { target.removeEventListener(name, callback); });
  }
  function change(operation) {
    function failed() {
      sync();
      controls.unavailable.dataset.wwpKey = 'savingFailed';
      controls.unavailable.textContent = i18n().t('savingFailed');
      controls.unavailable.hidden = false;
    }
    try {
      var service = api();
      var result = service ? operation(service) : false;
      if (result && typeof result.then === 'function') { result.then(sync, failed); return; }
      if (result === false) { failed(); return; }
      sync();
    } catch (_) { failed(); }
  }
  function mount() {
    if (document.getElementById('plannerSettings') || !i18n()) return;
    var container = document.querySelector('#personalizationTab .settings-section');
    if (!container) return;
    host = desktop();
    section = document.createElement('section');
    section.id = 'plannerSettings';
    section.className = 'settings-card ww-planner-preferences';
    section.dataset.wwPlannerSettings = '';
    section.dataset.i18nIgnore = '';
    section.setAttribute('aria-labelledby', 'plannerSettingsHeading');
    var heading = translated(document.createElement('h4'), 'settingsHeading');
    heading.id = 'plannerSettingsHeading';
    section.appendChild(heading);
    controls.visible = row('plannerWidgetToggle', 'showWidget', 'showWidgetHelp');
    controls.enabled = row('plannerRemindersToggle', 'remindersEnabled', 'remindersHelp');
    controls.sound = row('plannerSoundToggle', 'sound', 'soundHelp');
    controls.plans = translated(document.createElement('button'), 'allPlans');
    controls.plans.id = 'plannerAllPlansButton';
    controls.plans.type = 'button';
    section.appendChild(controls.plans);
    var local = translated(document.createElement('p'), 'localOnly');
    local.className = 'settings-help';
    section.appendChild(local);
    controls.unavailable = document.createElement('p');
    controls.unavailable.className = 'settings-help';
    controls.unavailable.setAttribute('role', 'status');
    section.appendChild(controls.unavailable);
    var weather = document.getElementById('weatherWidgetToggle');
    var weatherCard = weather && weather.closest('.settings-card');
    if (weatherCard && weatherCard.parentNode === container) weatherCard.insertAdjacentElement('afterend', section);
    else container.appendChild(section);
    controls.visible.addEventListener('change', function () { change(function (service) { service.setVisible(controls.visible.checked); }); });
    controls.enabled.addEventListener('change', function () { change(function (service) { service.setPreferences({ enabled: controls.enabled.checked }); }); });
    controls.sound.addEventListener('change', function () { change(function (service) { service.setPreferences({ sound: controls.sound.checked }); }); });
    controls.plans.addEventListener('click', function () { change(function (service) { service.openPlans(); }); });
    ['webwindows:language-changed', 'webwindows:planner-changed', 'webwindows:workspace-changed', 'webwindows:workspace-switched', 'storage', 'focus'].forEach(function (name) {
      listen(window, name, sync);
      if (host !== window) listen(host, name, sync);
    });
    listen(document, 'visibilitychange', sync);
    listen(window, 'pagehide', function (event) { if (!event.persisted) listeners.splice(0).forEach(function (remove) { remove(); }); });
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
