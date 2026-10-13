import { MockVehicleAdapter, VehicleStatusProvider, AutomotiveModeManager } from './services/vehicle.mjs';
import { NavigationAdapter, MOCK_DESTINATIONS } from './adapters/navigation.mjs';
import { MockMediaAdapter } from './adapters/media.mjs';
import { ParkingDesktopAdapter } from './adapters/desktop.mjs';
import { createI18n } from './i18n.mjs';
import { icon } from './components/icons.mjs';
import { renderMap } from './components/map.mjs';

const $ = id => document.getElementById(id);
const root = $('automotive-root');
const localDevelopment = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && ['http:', 'https:'].includes(location.protocol);
const PREF_KEY = 'webwindows.automotive.preferences.v1';
const DRIVE_SESSION_KEY = 'webwindows.automotive.drive-session.v1';
const read = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Private/denied storage keeps the live session usable. */ } };
const savedPrefs = read(PREF_KEY) || {};
let existingLanguage; try { existingLanguage = localStorage.getItem('lang'); } catch { /* Optional shared default. */ }
if(existingLanguage==='jp')existingLanguage='ja';
const preferences = {
  language: ['zh', 'en', 'ja'].includes(savedPrefs.language) ? savedPrefs.language : (['zh','en','ja'].includes(existingLanguage) ? existingLanguage : 'zh'),
  units: savedPrefs.units === 'imperial' ? 'imperial' : 'metric',
  driveSide: savedPrefs.driveSide === 'right' ? 'right' : 'left',
  theme: savedPrefs.theme === 'light' ? 'light' : 'dark',
};
const i18n = createI18n(preferences.language);
const t = key => i18n.t(key);
const vehicle = new MockVehicleAdapter({ initial: { speedKmh:48, gear:'D', parkingBrakeEngaged:false, connected:localDevelopment } });
const provider = new VehicleStatusProvider(vehicle, { allowMock:localDevelopment });
const modeManager = new AutomotiveModeManager(provider);
const navigation = new NavigationAdapter();
const media = new MockMediaAdapter();
let view = 'driving';
let zoom = 1;
let dialogKind = null;
let toastTimer;
let call = 'idle';
const climate = { temperature:22, fan:2, ac:true };
const dialog = $('automotive-dialog');
const desktop = new ParkingDesktopAdapter({
  frame:$('parking-desktop'),
  onReady() { $('desktop-loading').hidden = true; },
  onError(error) { $('desktop-loading').hidden = false; $('desktop-loading-note').textContent = error.message; $('desktop-retry').hidden = false; },
});

function restoreDriveSession() {
  const saved = read(DRIVE_SESSION_KEY);
  if (saved?.version !== 1) { navigation.start('harbor'); return; }
  const destination = MOCK_DESTINATIONS.some(item => item.id === saved.navigation?.destinationId) ? saved.navigation.destinationId : 'harbor';
  navigation.setDestination(destination);
  if (['NAVIGATING','PAUSED'].includes(saved.navigation?.status)) {
    navigation.start(destination);
    if (Number.isFinite(saved.navigation.progress)) navigation.advance(Math.max(0,Math.min(.999,saved.navigation.progress)) * navigation.getSnapshot().totalDurationSeconds);
    if (saved.navigation.status === 'PAUSED') navigation.pause();
  }
  if (Number.isInteger(saved.media?.trackIndex)) for (let count=0;count<Math.max(0,Math.min(2,saved.media.trackIndex));count++) media.next();
  if (Number.isFinite(saved.media?.volume)) media.setVolume(saved.media.volume);
  if (saved.media?.playing) media.toggle();
  if (Number.isFinite(saved.media?.seconds) && saved.media.seconds >= 0) {
    const playing = media.getSnapshot().playing;
    if (!playing) media.toggle();
    media.advance(Math.min(saved.media.seconds,media.getSnapshot().durationSeconds-1));
    if (!playing) media.toggle();
  }
  if (Number.isFinite(saved.climate?.temperature)) climate.temperature = Math.max(18,Math.min(28,saved.climate.temperature));
  if (Number.isInteger(saved.climate?.fan)) climate.fan = Math.max(0,Math.min(5,saved.climate.fan));
  if (typeof saved.climate?.ac === 'boolean') climate.ac = saved.climate.ac;
}
function persistDriveSession() {
  const nav = navigation.getSnapshot(), music = media.getSnapshot();
  write(DRIVE_SESSION_KEY, {version:1,navigation:{destinationId:nav.destination.id,status:nav.status,progress:nav.progress},media:{trackIndex:music.trackIndex,playing:music.playing,seconds:music.currentTimeSeconds,volume:music.volume},climate:{...climate}});
}
restoreDriveSession();

const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const fmt = value => new Intl.NumberFormat(i18n.locale,{maximumFractionDigits:1}).format(value);
function distance(meters, forceLong = false) {
  if (preferences.units === 'imperial') return meters < 160.9344 && !forceLong ? `${Math.round(meters / .3048)} ft` : `${fmt(meters / 1609.344)} mi`;
  return meters < 1000 && !forceLong ? `${Math.round(meters)} m` : `${fmt(meters/1000)} km`;
}
const clock = date => new Intl.DateTimeFormat(i18n.locale,{hour:'2-digit',minute:'2-digit',hour12:false}).format(date);
const seconds = value => `${Math.floor(value/60)}:${String(Math.floor(value%60)).padStart(2,'0')}`;
function toast(message) { clearTimeout(toastTimer); $('toast').textContent=message; $('toast').hidden=false; toastTimer=setTimeout(() => {$('toast').hidden=true;},3200); }
function reasonText(reason) {
  if (reason === 'DISCONNECTED') return t('disconnectedReason');
  if (reason === 'STALE') return t('staleReason');
  if (['MOCK_NOT_ALLOWED','NATIVE_UNSUPPORTED'].includes(reason)) return t('untrustedReason');
  return t('invalidReason');
}

function renderStatic() {
  document.documentElement.lang = i18n.locale;
  document.title = `WebWindows Automotive · ${t('wendao')}`;
  root.dataset.theme=preferences.theme; root.dataset.driveSide=preferences.driveSide;
  document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent=t(element.dataset.i18n); });
  $('simulator-button').innerHTML=`${icon('sliders')}<span>${t('simulator')}</span>`;
  $('simulator-button').setAttribute('aria-label',t('simulator'));
  $('simulator-button').hidden=!localDevelopment;
  $('dialog-close').innerHTML=icon('close'); $('dialog-close').setAttribute('aria-label',t('close'));
  for (const [id,name,label] of [['nav-zoom-in','plus','+'],['nav-zoom-out','minus','−'],['nav-recenter','gps',t('gps')],['media-prev','previous',t('previous')],['media-next','next',t('next')]]) {
    $(id).innerHTML=icon(name); $(id).setAttribute('aria-label',label);
  }
  $('north-label').textContent=t('north'); $('destination-chevron').innerHTML=icon('chevron');
  $('dock-climate-icon').innerHTML=icon('climate');
  renderDock();renderMode();renderVehicle();renderNavigation();renderMedia();renderDynamic();renderClock();renderDialogState();
}
function renderDock() {
  $('dock-apps').innerHTML=['navigation','music','phone','voice','climate','settings'].map(key => `<button type="button" class="dock-app ${key==='navigation'&&view==='driving'?'active':''}" data-action="dock" data-target="${key}" aria-label="${t(key)}">${icon(key==='voice'?'mic':key)}<span>${t(key)}</span></button>`).join('');
  const target=view==='parking'?'drivingView':'desktop';
  $('desktop-switch').innerHTML=`${icon(view==='parking'?'car':'desktop')}<span>${t(target)}</span>`;
  $('desktop-switch').setAttribute('aria-label',t(target));
  $('desktop-switch').setAttribute('aria-disabled',String(modeManager.getSnapshot().mode!=='PARKING' && view!=='parking'));
  $('dock-temperature').textContent=`${climate.temperature}°`;
}
function renderClock() {
  $('system-clock').textContent=clock(new Date());
  $('network-status').innerHTML=`${icon('wifi')}${t(navigator.onLine?'online':'offline')}`;
  const available=navigation.getSnapshot().status!=='LOCATION_UNAVAILABLE';
  $('gps-status').innerHTML=`${icon('gps')}${t(available?'gps':'gpsLost')}`;
}
function renderMode() {
  const state=modeManager.getSnapshot();
  root.dataset.mode=state.mode;
  $('mode-label').textContent=t({DRIVING:'driving',PARKING:'parking',RESTRICTED:'restricted'}[state.mode]);
  $('restricted-banner').hidden=state.mode!=='RESTRICTED';
  $('restricted-banner').innerHTML=`${icon('warning')}<strong>${escape(reasonText(state.reason))}</strong><span> · ${t('safetyNote')}</span>`;
  renderSimulatorState();
}
function renderVehicle() {
  const {status,reason}=provider.getSnapshot();
  $('vehicle-speed').textContent=status.speedKmh===null?'—':Math.round(status.speedKmh*(preferences.units==='imperial'?.621371:1));
  $('speed-unit').textContent=preferences.units==='imperial'?'mph':'km/h';
  $('vehicle-gear').textContent=status.gear==='UNKNOWN'?'—':status.gear;
  $('vehicle-ready').textContent=t(status.ignitionOn?'ready':'ignitionOff');
  $('vehicle-battery').innerHTML=`${icon('battery')}<span>${status.batteryPercent===null?'—':Math.round(status.batteryPercent)}%</span>`;
  $('battery-fill').style.width=`${status.batteryPercent??0}%`;
  $('vehicle-range').innerHTML=`${status.rangeKm===null?'—':distance(status.rangeKm*1000,true)}<small>${t('range')}</small>`;
  $('brake-status').textContent=t(status.parkingBrakeEngaged?'brakeOn':'brakeOff');
  $('vehicle-connection').textContent=reason==='OK'?t('simulatedVehicle'):reasonText(reason);
  renderSimulatorState();
}
function renderNavigation() {
  const nav=navigation.getSnapshot();
  const fault=['LOCATION_UNAVAILABLE','ROUTE_UNAVAILABLE'].includes(nav.status);
  const active=nav.status==='NAVIGATING';
  $('nav-status').textContent=t(fault?(nav.status==='LOCATION_UNAVAILABLE'?'locationUnavailable':'routeUnavailable'):nav.arrived?'routeArrived':active?'navigating':nav.status==='PAUSED'?'paused':'routePreview');
  $('turn-card').hidden=fault||nav.status==='IDLE';
  $('turn-symbol').innerHTML=icon(nav.nextTurn.direction);
  $('turn-distance').textContent=distance(nav.nextTurn.distanceMeters);
  const turnKey={right:'rightTurn',left:'leftTurn',straight:'straightTurn'}[nav.nextTurn.direction];
  $('turn-instruction').textContent=`${t(turnKey)}${nav.nextTurn.direction==='straight'?'':` ${t(nav.nextTurn.roadKey)}`}`;
  $('nav-fault').hidden=!fault;
  $('nav-fault').innerHTML=`${icon('warning')}<strong>${t(nav.status==='LOCATION_UNAVAILABLE'?'locationUnavailable':'routeUnavailable')}</strong><small>${t('navRecovery')}</small>`;
  $('destination-name').textContent=t(nav.destination.nameKey);
  $('trip-arrival').textContent=clock(new Date(Date.now()+nav.durationSeconds*1000));
  $('trip-distance').textContent=distance(nav.remainingMeters,true);
  $('trip-duration').textContent=`${Math.ceil(nav.durationSeconds/60)} ${t('minutes')}`;
  $('nav-primary').innerHTML=icon(active?'pause':'play');
  $('nav-primary').disabled=fault;
  $('nav-primary').setAttribute('aria-label',t(active?'pause':nav.status==='PAUSED'?'resume':'startNavigation'));
  const mapElement=$('navigation-map'),mapBounds=mapElement.getBoundingClientRect();
  const occlusions=[...document.querySelectorAll('.navigation-brand,#turn-card,#trip-summary,.map-controls,#nav-fault')].filter(element=>!element.hidden).map(element=>{
    const box=element.getBoundingClientRect();
    return {x:box.left-mapBounds.left,y:box.top-mapBounds.top,width:box.width,height:box.height};
  }).filter(box=>box.width>0&&box.height>0);
  mapElement.innerHTML=renderMap(nav,{t,zoom,viewportWidth:mapBounds.width,viewportHeight:mapBounds.height,occlusions});mapElement.dataset.zoom=String(zoom);
  renderDynamic();renderClock();
}
function renderMedia() {
  const value=media.getSnapshot();
  $('media-title').textContent=t(value.track.titleKey); $('media-artist').textContent=t(value.track.artistKey);
  $('media-status').textContent=t(value.playing?'mediaPlaying':'mediaPaused');
  $('album-art').dataset.track=value.track.id;
  $('media-play').innerHTML=icon(value.playing?'pause':'play'); $('media-play').setAttribute('aria-label',t(value.playing?'pause':'play'));
  $('media-fill').style.width=`${value.progress*100}%`;
  $('media-elapsed').textContent=seconds(value.currentTimeSeconds); $('media-duration').textContent=seconds(value.durationSeconds);
  if ($('dialog-media-play')) { $('dialog-media-play').innerHTML=`${icon(value.playing?'pause':'play')}${t(value.playing?'pause':'play')}`; $('dialog-track-title').textContent=t(value.track.titleKey); $('dialog-track-time').textContent=`${seconds(value.currentTimeSeconds)} / ${seconds(value.durationSeconds)}`; }
}
function renderDynamic() {
  const state=modeManager.getSnapshot(),nav=navigation.getSnapshot();
  let content;
  if (state.mode==='RESTRICTED') content=`<span class="weather-symbol">${icon('warning')}</span><div class="dynamic-content"><small>${t('restricted')}</small><strong>${escape(reasonText(state.reason))}</strong><p>${t('safetyTitle')}</p></div>${localDevelopment?`<div class="dynamic-actions"><button data-action="simulator" aria-label="${t('simulator')}">${icon('sliders')}</button></div>`:''}`;
  else if (call!=='idle') content=`<span class="weather-symbol">${icon('phone')}</span><div class="dynamic-content"><small>${t(call==='incoming'?'callIncoming':'callActive')}</small><strong>${t('callName')}</strong></div><div class="dynamic-actions">${call==='incoming'?`<button class="accept" data-action="call-accept" aria-label="${t('accept')}">${icon('phone')}</button>`:''}<button class="decline" data-action="call-end" aria-label="${t(call==='incoming'?'decline':'hangup')}">${icon('close')}</button></div>`;
  else if (['LOCATION_UNAVAILABLE','ROUTE_UNAVAILABLE'].includes(nav.status)) content=`<span class="weather-symbol">${icon('gps')}</span><div class="dynamic-content"><small>${t('navigation')}</small><strong>${t(nav.status==='LOCATION_UNAVAILABLE'?'locationUnavailable':'routeUnavailable')}</strong><p>${t('navRecovery')}</p></div>`;
  else content=`<span class="weather-symbol">${icon('sun')}</span><div class="dynamic-content"><small>${t('weather')} · ${t('sunny')}</small><strong>${t('weatherSummary')}</strong><p>${t('weatherDetail')}</p></div><strong class="weather-temp">24°</strong><div class="dynamic-actions"><button data-action="weather" aria-label="${t('weather')}">${icon('chevron')}</button></div>`;
  const card=$('dynamic-card'); if(card.innerHTML!==content) card.innerHTML=content;
}

function setView(next) {
  if(next==='parking' && modeManager.getSnapshot().mode!=='PARKING') { toast(t('parkingRequired'));return; }
  view=next;root.dataset.view=next;
  const parking=next==='parking';
  $('parking-shell').hidden=!parking; $('parking-shell').inert=!parking;
  $('driving-shell').hidden=parking; $('driving-shell').inert=parking;
  if(parking) {
    $('desktop-loading').hidden=desktop.ready;
    void desktop.show().catch(() => { /* onError provides a retry action. */ });
  } else { void desktop.hide(); }
  renderDock();
}
function applyMode(state) {
  // The interaction boundary changes synchronously, before desktop loading or capture.
  if(state.mode!=='PARKING') {
    if(dialog.open && dialogKind!=='simulator') closeDialog();
    setView('driving');
  } else setView('parking');
  renderMode();renderDynamic();
}

function options(entries, value) {return entries.map(([key,label])=>`<option value="${key}" ${key===value?'selected':''}>${escape(label)}</option>`).join('');}
function preferenceFields(disabled=false) {
  const blocked=disabled?'disabled':'';
  return `<div class="two-columns"><div class="field"><label for="pref-language">${t('language')}</label><select id="pref-language" ${blocked}>${options([['zh','中文'],['en','English'],['ja','日本語']],preferences.language)}</select></div><div class="field"><label for="pref-units">${t('units')}</label><select id="pref-units" ${blocked}>${options([['metric',t('metric')],['imperial',t('imperial')]],preferences.units)}</select></div><div class="field"><label for="pref-drive-side">${t('driveSide')}</label><select id="pref-drive-side" ${blocked}>${options([['left',t('leftHand')],['right',t('rightHand')]],preferences.driveSide)}</select></div><div class="field"><label for="pref-theme">${t('appearance')}</label><select id="pref-theme">${options([['dark',t('dark')],['light',t('light')]],preferences.theme)}</select></div></div>`;
}
function simulatorContent() {
  if(!localDevelopment) return `<p>${t('simLocalOnly')}</p>`;
  return `<div class="sim-mode"><span class="status-dot"></span><strong id="sim-mode-value"></strong><span id="sim-status-age"></span></div><h2 class="section-label">${t('scenarios')}</h2><div class="scenario-grid">${[['parked','safePark'],['driving','driveScenario'],['redlight','redLight'],['reverse','reverse'],['disconnected','disconnected'],['stale','stale'],['invalid','invalid'],['recover','recover']].map(([value,key])=>`<button type="button" data-scenario="${value}" data-action="scenario">${t(key)}</button>`).join('')}</div><h2 class="section-label">${t('vehicleControls')}</h2><div class="two-columns"><div class="field"><label for="sim-gear">${t('gear')}</label><select id="sim-gear">${options(['P','R','N','D'].map(key=>[key,key]),vehicle.getStatus().gear)}</select></div><div class="field"><label class="field-label" for="sim-speed">${t('speed')}<strong id="sim-speed-value"></strong></label><input id="sim-speed" type="range" min="0" max="140" step="1"></div><label class="toggle-field">${t('parkingBrake')}<input id="sim-brake" type="checkbox"></label><label class="toggle-field">${t('ignition')}<input id="sim-ignition" type="checkbox"></label><label class="toggle-field">${t('connected')}<input id="sim-connected" type="checkbox"></label><div class="field"><label class="field-label" for="sim-battery">${t('battery')}<strong id="sim-battery-value"></strong></label><input id="sim-battery" type="range" min="0" max="100" step="1"></div></div><p class="sim-rule">${t('modeRule')}</p><h2 class="section-label">${t('navScenarios')}</h2><div class="scenario-grid">${[['normal','navNormal'],['location-unavailable','navLocationLost'],['route-unavailable','navRouteLost']].map(([value,key])=>`<button type="button" data-action="nav-scenario" data-nav-scenario="${value}">${t(key)}</button>`).join('')}</div><h2 class="section-label">${t('displayPreferences')}</h2>${preferenceFields()}<button class="button secondary" data-action="fullscreen" type="button">${icon('expand')}${t('fullscreen')}</button>`;
}
function dialogContent(kind) {
  if(kind==='simulator') return simulatorContent();
  if(kind==='navigation') return `<p>${t('noRealNavigation')}</p><div class="destination-list">${MOCK_DESTINATIONS.map(item=>`<button type="button" class="destination-option" data-action="destination" data-destination="${item.id}">${icon({harbor:'pin',park:'park',station:'station'}[item.id])}<span><strong>${t(item.nameKey)}</strong><small>${t('demoCity')} · ${t('mockMap')}</small></span>${navigation.getSnapshot().destination.id===item.id?'<i class="selected-dot"></i>':''}</button>`).join('')}</div><button type="button" class="button secondary" data-action="launch-wendao" ${modeManager.getSnapshot().mode!=='PARKING'?'disabled':''}>${icon('desktop')}${t('openWendao')}</button>`;
  if(kind==='music') return `<div class="centered"><h2 id="dialog-track-title">${t(media.getSnapshot().track.titleKey)}</h2><p>${t('mockMedia')}</p><p id="dialog-track-time">${seconds(media.getSnapshot().currentTimeSeconds)} / ${seconds(media.getSnapshot().durationSeconds)}</p></div><div class="two-columns"><button type="button" class="button secondary" data-action="media-prev">${icon('previous')}${t('previous')}</button><button type="button" class="button secondary" data-action="media-next">${icon('next')}${t('next')}</button></div><button type="button" class="button" data-action="media-play" id="dialog-media-play">${icon(media.getSnapshot().playing?'pause':'play')}${t(media.getSnapshot().playing?'pause':'play')}</button><div class="field"><label for="media-volume">${t('volume')}</label><input type="range" id="media-volume" min="0" max="100" value="${media.getSnapshot().volume}"></div>`;
  if(kind==='phone') return `<div class="phone-avatar">A</div><p class="centered">${t(call==='idle'?'phoneDisconnected':call==='incoming'?'callIncoming':'callActive')}</p><p>${t('phoneNote')}</p><button type="button" class="button" data-action="${call==='idle'?'call-simulate':'call-end'}">${icon('phone')}${t(call==='idle'?'simulateCall':'hangup')}</button>`;
  if(kind==='voice') return `<div class="voice-orb">${icon('mic')}</div><p class="centered">${t('voiceNote')}</p><button type="button" class="button secondary" data-action="voice-nav">${icon('navigation')}${t('voiceNavigate')}</button><button type="button" class="button secondary" data-action="voice-music">${icon('music')}${t('voiceMusic')}</button><button type="button" class="button secondary" data-action="voice-status">${icon('car')}${t('voiceStatus')}</button>`;
  if(kind==='climate') return `<p class="centered">${t('simulatedClimate')}</p><div class="climate-display"><button type="button" data-action="climate-minus" aria-label="−">${icon('minus')}</button><strong id="climate-temp">${climate.temperature}°</strong><button type="button" data-action="climate-plus" aria-label="+">${icon('plus')}</button></div><div class="field"><label class="field-label" for="climate-fan">${t('fan')}<strong id="climate-fan-value">${climate.fan}</strong></label><input type="range" id="climate-fan" min="0" max="5" value="${climate.fan}"></div><button type="button" class="button secondary" data-action="climate-ac" id="climate-ac">${t('ac')} · ${t(climate.ac?'on':'off')}</button>`;
  if(kind==='settings') return `${preferenceFields(modeManager.getSnapshot().mode!=='PARKING')}<p>${t('fullSettingsParked')}</p><p>${t('demoOnly')}</p>`;
  if(kind==='weather') return `<div class="voice-orb">${icon('sun')}</div><h2 class="centered">24° · ${t('sunny')}</h2><p>${t('weatherDetail')}</p><p>${t('weatherNote')}</p>`;
  return '';
}
function openDialog(kind, rebuilding=false) {
  dialogKind=kind;dialog.dataset.kind=kind;
  $('dialog-title').textContent=t({navigation:'destinations',voice:'voiceTitle',climate:'climateTitle',simulator:'simTitle'}[kind]||kind);
  $('dialog-eyebrow').textContent=t(kind==='simulator'?'simSubtitle':kind==='voice'?'voiceDemo':'prototype');
  $('dialog-body').innerHTML=dialogContent(kind);renderDialogState();
  if(!dialog.open) dialog.showModal();
  if(!rebuilding) $('dialog-close').focus();
}
function closeDialog() { if(dialog.open) dialog.close();dialogKind=null; }
dialog.addEventListener('close',()=>{dialogKind=null;});
dialog.addEventListener('click',event=>{const box=dialog.getBoundingClientRect();if(event.target===dialog&&(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom))closeDialog();});
function renderSimulatorState() {
  if(dialogKind!=='simulator')return;
  const value=provider.getSnapshot(),mode=modeManager.getSnapshot();
  if($('sim-mode-value'))$('sim-mode-value').textContent=t({PARKING:'parking',DRIVING:'driving',RESTRICTED:'restricted'}[mode.mode]);
  if($('sim-status-age'))$('sim-status-age').textContent=`${t('statusAge')} ${Math.max(0,Date.now()-(value.status.timestamp||0))} ms`;
  const set=(id,value,checked=false)=>{const field=$(id);if(!field||document.activeElement===field)return;if(checked)field.checked=Boolean(value);else field.value=String(value??0);};
  set('sim-speed',value.status.speedKmh);set('sim-gear',value.status.gear);set('sim-battery',value.status.batteryPercent);set('sim-brake',value.status.parkingBrakeEngaged,true);set('sim-ignition',value.status.ignitionOn,true);set('sim-connected',value.status.connected,true);
  if($('sim-speed-value'))$('sim-speed-value').textContent=`${value.status.speedKmh??'—'} km/h`;
  if($('sim-battery-value'))$('sim-battery-value').textContent=`${value.status.batteryPercent??'—'}%`;
}
function renderDialogState() {
  renderSimulatorState();
  if($('climate-temp'))$('climate-temp').textContent=`${climate.temperature}°`;
  if($('climate-fan-value'))$('climate-fan-value').textContent=climate.fan;
  if($('climate-ac'))$('climate-ac').textContent=`${t('ac')} · ${t(climate.ac?'on':'off')}`;
}
async function launchWendao() {
  if(modeManager.getSnapshot().mode!=='PARKING')return toast(t('parkingRequired'));
  closeDialog();setView('parking');
  try {await desktop.ensureLoaded();if(modeManager.getSnapshot().mode==='PARKING')await desktop.launch('webwindows.system.navigation');}
  catch {toast(t('desktopError'));}
}
root.addEventListener('click',event=>{
  const button=event.target.closest('button[data-action]');if(!button||button.disabled)return;
  const action=button.dataset.action;
  switch(action) {
    case 'simulator':if(localDevelopment)openDialog('simulator');break;
    case 'close-dialog':closeDialog();break;
    case 'dock':if(button.dataset.target==='navigation'&&view==='parking')setView('driving');openDialog(button.dataset.target);break;
    case 'switch-view':if(view==='parking')setView('driving');else setView('parking');break;
    case 'destinations':openDialog('navigation');break;
    case 'destination':navigation.start(button.dataset.destination);closeDialog();persistDriveSession();break;
    case 'nav-primary':{const status=navigation.getSnapshot().status;if(status==='NAVIGATING')navigation.pause();else if(status==='PAUSED')navigation.resume();else navigation.start();persistDriveSession();break;}
    case 'zoom-in':zoom=Math.min(1.6,+(zoom+.2).toFixed(1));renderNavigation();break;
    case 'zoom-out':zoom=Math.max(1,+(zoom-.2).toFixed(1));renderNavigation();break;
    case 'recenter':zoom=1;renderNavigation();break;
    case 'media-play':media.toggle();persistDriveSession();break;
    case 'media-prev':media.previous();persistDriveSession();break;
    case 'media-next':media.next();persistDriveSession();break;
    case 'call-simulate':call='incoming';closeDialog();renderDynamic();break;
    case 'call-accept':call='active';renderDynamic();break;
    case 'call-end':call='idle';closeDialog();renderDynamic();break;
    case 'voice-nav':navigation.start('harbor');closeDialog();toast(t('navigating'));persistDriveSession();break;
    case 'voice-music':if(!media.getSnapshot().playing)media.toggle();closeDialog();toast(t('mediaPlaying'));persistDriveSession();break;
    case 'voice-status':closeDialog();toast(`${t('vehicle')} · ${$('vehicle-speed').textContent} ${$('speed-unit').textContent} · ${$('vehicle-battery').textContent}`);break;
    case 'climate-plus':climate.temperature=Math.min(28,climate.temperature+1);renderDock();renderDialogState();persistDriveSession();break;
    case 'climate-minus':climate.temperature=Math.max(18,climate.temperature-1);renderDock();renderDialogState();persistDriveSession();break;
    case 'climate-ac':climate.ac=!climate.ac;renderDialogState();persistDriveSession();break;
    case 'scenario':if(localDevelopment){vehicle.setScenario(button.dataset.scenario);renderSimulatorState();}break;
    case 'nav-scenario':if(localDevelopment)navigation.setScenario(button.dataset.navScenario);break;
    case 'weather':openDialog('weather');break;
    case 'climate-quick':openDialog('climate');break;
    case 'desktop-retry':$('desktop-retry').hidden=true;$('desktop-loading-note').textContent='';void desktop.retry().catch(()=>{});break;
    case 'launch-wendao':void launchWendao();break;
    case 'fullscreen':if(document.fullscreenElement)void document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>toast(t('fullscreen')));break;
  }
});
root.addEventListener('input',event=>{
  const {id,value,checked}=event.target;
  if(id==='sim-speed'&&localDevelopment)vehicle.update({speedKmh:Number(value)});
  if(id==='sim-battery'&&localDevelopment)vehicle.update({batteryPercent:Number(value)});
  if(id==='media-volume')media.setVolume(Number(value));
  if(id==='climate-fan'){climate.fan=Number(value);renderDialogState();persistDriveSession();}
});
root.addEventListener('change',event=>{
  const {id,value,checked}=event.target;
  if(localDevelopment) {
    if(id==='sim-gear')vehicle.update({gear:value});
    if(id==='sim-brake')vehicle.update({parkingBrakeEngaged:checked});
    if(id==='sim-ignition')vehicle.update({ignitionOn:checked});
    if(id==='sim-connected')vehicle.update({connected:checked});
  }
  const pref={ 'pref-language':'language','pref-units':'units','pref-drive-side':'driveSide','pref-theme':'theme' }[id];
  if(pref) {
    if(pref!=='theme'&&modeManager.getSnapshot().mode!=='PARKING'&&!(localDevelopment&&dialogKind==='simulator')) {
      toast(t('parkingRequired'));return;
    }
    const allowed={language:['zh','en','ja'],units:['metric','imperial'],driveSide:['left','right'],theme:['dark','light']}[pref];
    if(!allowed.includes(value))return;
    preferences[pref]=value;i18n.setLanguage(preferences.language);write(PREF_KEY,preferences);renderStatic();
    if(dialog.open&&dialogKind)openDialog(dialogKind,true);
  }
});

provider.subscribe(()=>{renderVehicle();});
modeManager.subscribe(applyMode);
navigation.subscribe(renderNavigation);
media.subscribe(renderMedia);
renderStatic();applyMode(modeManager.getSnapshot());
const mapResizeObserver=new ResizeObserver(()=>{if($('navigation-map').clientWidth>0)renderNavigation();});
mapResizeObserver.observe($('navigation-map'));
let ticks=0,tick=null;
function advanceTick() {
  if(localDevelopment)vehicle.heartbeat();provider.refresh();renderClock();
  const status=provider.getSnapshot(),mode=modeManager.getSnapshot();
  if(mode.mode==='DRIVING'&&status.valid&&status.status.speedKmh>0)navigation.advance(Math.min(2,status.status.speedKmh/48));
  media.advance(1);
  if(++ticks%5===0)persistDriveSession();
}
function startTicker() { if(tick===null)tick=setInterval(advanceTick,1000); }
function stopTicker() { if(tick!==null){clearInterval(tick);tick=null;} }
startTicker();
window.addEventListener('online',renderClock);window.addEventListener('offline',renderClock);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')provider.refresh();});
window.addEventListener('pagehide',()=>{stopTicker();clearTimeout(toastTimer);persistDriveSession();void desktop.capture();});
window.addEventListener('pageshow',()=>{
  // A BFCache restore resumes this module, rather than evaluating it again.
  // Refresh the signal without advancing travel, then restart exactly one tick.
  if(localDevelopment)vehicle.heartbeat();provider.refresh();renderClock();startTicker();
});
// Only the loopback development simulator gets mutation handles. Production
// vehicle trust must be supplied and enforced by a verified native host.
if(localDevelopment) window.AutomotiveDev=Object.freeze({vehicle,provider,mode:modeManager,navigation,media,desktop,getState:()=>({mode:modeManager.getSnapshot().mode,view,preferences:{...preferences},climate:{...climate},call})});
