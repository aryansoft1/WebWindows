/* ===== 工具 ===== */
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.from((r||document).querySelectorAll(s))};
function statusDot(s){ return s==='online' ? '#22c55e' : '#f59e0b' }
function tint(hex,a){ a=(typeof a==='number')?a:.12; var h=String(hex||'').replace('#',''); if(h.length===3) h=h.split('').map(function(x){return x+x}).join(''); var r=parseInt(h.slice(0,2),16)||0,g=parseInt(h.slice(2,4),16)||0,b=parseInt(h.slice(4,6),16)||0; return 'rgba('+r+','+g+','+b+','+a+')' }
function randColor(){ return '#'+(Math.random()*0xffffff|0).toString(16).padStart(6,'0') }

/* ===== HUD + Alerter ===== */
var Overlay=(function(){var el=$('#hud'),txt=$('#hud-text'),undo=$('#hud-undo'),x=$('#hud-close');var t=null,fn=null;x&&(x.onclick=function(){h()});function s(m,k,u){if(!el)return;el.dataset.kind=k||'info';txt.textContent=m||'';fn=typeof u==='function'?u:null;undo.hidden=!fn;undo.onclick=function(){try{fn&&fn()}finally{h()}};el.classList.add('show');clearTimeout(t);t=setTimeout(h,3000)}function h(){el&&el.classList.remove('show');clearTimeout(t)}var ins=false,o=window.alert;function i(){if(ins)return;window.alert=function(m,k){s(String(m),k)};ins=true;s('Alerter 已接管 alert()','ok',function(){u();s('已撤销接管 alert()','info')})}function u(){if(ins){window.alert=o;ins=false}}return{HUD:{show:s,hide:h},Alerter:{install:i,uninstall:u}}})();window.Overlay=Overlay;

/* ===== 本地档案（“我”） ===== */
var PROFILE_KEY='ww_profile';
/* ===== DeskTalk: 聊天窗 居中 & 拖动（复用 openwindow 的思路） ===== */
(function(){
  function $(s, r){ return (r||document).querySelector(s); }

  // 默认居中（把 inline 的 inset/left/right 清掉）
  window.DT_centerChat = function(){
    var chat = document.getElementById('chat');
    if (!chat) return;
    var viewport = window.WebWindowsCoordinates.viewport();

    // 1) 清除所有会干扰居中的 inline 定位（尤其是 inset）
    chat.style.inset = '';
    chat.style.right = 'auto';
    chat.style.bottom = 'auto';
    chat.style.transform = '';
    chat.classList.remove('center'); // 若之前加过

    // 2) 确保能量到尺寸（若当前没显示，临时显示但不闪）
    var wasHidden = getComputedStyle(chat).display === 'none' || !chat.classList.contains('show');
    var prevVis = chat.style.visibility;
    if (wasHidden) {
        chat.classList.add('show');
        chat.style.visibility = 'hidden'; // 不闪屏
    }

    // 3) 量尺寸，计算像素居中
    var w = chat.offsetWidth  || Math.min(520, Math.max(360, viewport.width * 0.42));
    var h = chat.offsetHeight || 360;
    var L = Math.max(8, Math.round((viewport.width  - w) / 2));
    var T = Math.max(8, Math.round((viewport.height - h) / 2));

    // 4) 用 left/top 像素定位到正中
    chat.style.left = L + 'px';
    chat.style.top  = T + 'px';
    chat.style.right = 'auto';
    chat.style.bottom = 'auto';

    if (wasHidden) {
        chat.style.visibility = prevVis || '';
    }
  };

  // 绑定标题栏拖动（逻辑等价于 openwindow 对 .window 的拖动）
  window.DT_bindChatDrag = function(){
    var win = $('#chat'); if(!win) return;
    var header = win.querySelector('header'); if(!header) return;
    if (header.dataset.dtDragBound === '1') return; // 只绑定一次
    header.dataset.dtDragBound = '1';

    let isDragging = false, offsetX = 0, offsetY = 0;

    header.addEventListener('mousedown', e => {
      // 点击到按钮/图标不触发拖动
      if (e.target.closest('.actions,button,.icon-btn')) return;

      const rect = window.WebWindowsCoordinates.rect(win);
      const point = window.WebWindowsCoordinates.point(e);
      // 清除 inset，改用 left/top
      win.style.inset = '';
      win.style.right = 'auto';
      win.style.bottom = 'auto';
      if (!win.style.left) win.style.left = rect.left + 'px';
      if (!win.style.top ) win.style.top  = rect.top  + 'px';

      isDragging = true;
      offsetX = point.x - rect.left;
      offsetY = point.y - rect.top;
      e.preventDefault();
    });
    // 绑定拖动时，加一条标题栏点击拦截
    header.addEventListener('click', function(e){
        const isBtn = e.target.closest('button');
        const inActions = e.target.closest('.actions');
        if (!isBtn && !inActions && e.currentTarget === header) {
            e.stopPropagation();
        }
e.stopPropagation(); }, true); // 注意第三个参数 true：在捕获阶段就拦住
    document.addEventListener('mousemove', e => {
      if (!isDragging) return;
      const point = window.WebWindowsCoordinates.point(e);
      let x = point.x - offsetX;
      let y = point.y - offsetY;

      // 约束在视口内（留 8px 边距）
      const pad = 8;
      const viewport = window.WebWindowsCoordinates.viewport();
      const maxX = viewport.width  - win.offsetWidth  - pad;
      const maxY = viewport.height - win.offsetHeight - pad;
      x = Math.min(Math.max(pad, x), Math.max(pad, maxX));
      y = Math.min(Math.max(pad, y), Math.max(pad, maxY));

      win.style.left = x + 'px';
      win.style.top  = y + 'px';
      win.style.right = 'auto';
      win.style.bottom = 'auto';
    });

    document.addEventListener('mouseup', () => {
      if (!isDragging) return;
      isDragging = false;
      // 持久化位置（下次打开继续用）
      localStorage.setItem('dt.chat.left',  win.style.left  || '');
      localStorage.setItem('dt.chat.top',   win.style.top   || '');
    });

    // 窗口尺寸变化时，保证仍在可视范围
    window.addEventListener('resize', () => {
      const rect = window.WebWindowsCoordinates.rect(win);
      const viewport = window.WebWindowsCoordinates.viewport();
      let L = Math.min(rect.left, viewport.width  - win.offsetWidth  - 8);
      let T = Math.min(rect.top , viewport.height - win.offsetHeight - 8);
      L = Math.max(8, L); T = Math.max(8, T);
      win.style.left = L + 'px';
      win.style.top  = T + 'px';
      win.style.right = 'auto';
      win.style.bottom = 'auto';
    });
  };
})();
// 对外暴露，方便你在“打开聊天窗”后调用一次
// 兼容旧调用名 → 映射到实际实现
window.DT_chatCenter   = window.DT_centerChat;
window.DT_makeChatDrag = window.DT_bindChatDrag;

function ensureProfile(){
  var me = JSON.parse(localStorage.getItem(PROFILE_KEY)||'null');
  var first = !me;
  if(!me){
    var hasCrypto = typeof window !== 'undefined' && window.crypto && typeof window.crypto.getRandomValues === 'function';
    var uuid = (hasCrypto && typeof window.crypto.randomUUID === 'function')
      ? window.crypto.randomUUID()
      : (Date.now().toString(36) + Math.random().toString(36).slice(2,8));
    me = { id:'guest_'+uuid, name:'访客-'+Math.random().toString(16).slice(2,6).toUpperCase(), color:randColor() };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(me));
  }
  return { me: me, first: false };
}
function getProfile(){ return JSON.parse(localStorage.getItem(PROFILE_KEY)||'null') }
function isWebWindowsAuthenticated(){ return document.documentElement.getAttribute('data-auth-state') === 'authenticated'; }
// 在 setProfile(p) 的末尾补这一句
function setProfile(p){
  localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  updateMeUI();
  try{ refreshMeId(); }catch(_){}
}
function updateMeUI(){
  var me=getProfile(); if(!me) return;
  var pillName=$('#me-pill-name'), pillAv=$('#me-pill-av');
  if(pillName) pillName.textContent = me.name || '我';
  if(pillAv) pillAv.style.background = me.color || '#999';

  var prefName=$('#pref-name'); 
  if(prefName){ 
    prefName.value = me.name || ''; 
    prefName.disabled = !DT_canEditName();     // ← 登录用户禁用输入
  }
  var prefSaveBtn = $('#pref-name-save');
  if (prefSaveBtn) prefSaveBtn.disabled = !DT_canEditName(); // ← 登录用户禁用保存
}
/* ===== WebWindows 登录状态检测（按你工程实际存储） ===== */
function wwGetLogin(){
  var ss = window.sessionStorage;
  var user = null, nick = (ss && ss.getItem('webwindows_user_nickname')) || '';
  // 1) sessionStorage: webwindows_user (优先)
  try { user = JSON.parse((ss && ss.getItem('webwindows_user')) || 'null'); } catch(e){ user = null; }

  if (user && (user.id || user.uid || user.username)) {
    var id = String(user.id || user.uid || user.username);
    var name = (nick && nick.trim()) || user.name || user.nickname || user.username || '';
    return { loggedIn: true, id: id, name: name.trim() };
  }

  // A username cookie can outlive the ASP session; only the server-verified
  // sessionStorage identity written by auth-session.js counts as signed in.
  return { loggedIn: false };
}

/* ===== 首次启动/登录切换的档案引导 =====
   规则：
   - 已登录：强制用 WebWindows 账户昵称与 ID（覆盖本地之前填的名字）
   - 未登录：静默分配游客，不弹改名
   - 仅游客可改名；登录用户昵称不可在此修改
   - 额外：备份游客名字/颜色，登出时可恢复
*/
function bootstrapProfile(){
  var me = getProfile();
  var ww = wwGetLogin(); // {loggedIn, id, name}

  if (ww.loggedIn){
    // 备份游客信息（仅首次从游客切换到登录时）
    if (me && String(me.id||'').indexOf('guest_')===0){
      localStorage.setItem('DT_GUEST_NAME_BACKUP',  me.name  || '');
      localStorage.setItem('DT_GUEST_COLOR_BACKUP', me.color || '');
    }

    // 构建登录档案：ID 必用登录 ID；名字优先用登录昵称（覆盖任何本地名字）
    var next = {
      id   : String(ww.id),
      name : (ww.name && ww.name.trim()) ? ww.name.trim()
                                         : ((me && me.name) ? me.name : '我'),
      color: (me && me.color) || hashColor(ww.id)
    };

    setProfile(next);          // 会触发 updateMeUI()
    localStorage.setItem('DT_NO_FIRST_PROMPT','1'); // 不弹首次改名
  } else {
    // 未登录：保持/生成游客，不弹改名
    if (!me){ ensureProfile(); me = getProfile(); }

    // 如有备份游客名/色且当前确为游客，恢复之（可选）
    if (String(me.id||'').indexOf('guest_')===0){
      var bname  = localStorage.getItem('DT_GUEST_NAME_BACKUP');
      var bcolor = localStorage.getItem('DT_GUEST_COLOR_BACKUP');
      if (bname){  me.name  = bname;  }
      if (bcolor){ me.color = bcolor; }
      setProfile(me);
    }

    localStorage.setItem('DT_NO_FIRST_PROMPT','1');
  }
}


/* ===== 用户池（虚拟） ===== */
var people = [];
// 顶部增加
let PRESENCE = [];                 // 仅保存服务器 presence 的权威列表
const NAME_CACHE = new Map();      // id -> name，供显示名复用


/* ===== 偏好 & 好友 ===== */
var PREF_KEY='ww_prefs'; var prefs=Object.assign({hide_reco:false,undiscoverable:false}, JSON.parse(localStorage.getItem(PREF_KEY)||'{}'));
function savePrefs(){ localStorage.setItem(PREF_KEY,JSON.stringify(prefs)) }
var FS_KEY='ww_friends'; var friendSet=new Set(JSON.parse(localStorage.getItem(FS_KEY)||'[]'));
function saveFriends(){ localStorage.setItem(FS_KEY, JSON.stringify(Array.from(friendSet))) }
function isFriend(id){ return friendSet.has(id) }
var remoteFriendsIdentity = '';
function syncRemoteFriends(){
  if(!isWebWindowsAuthenticated()) return;
  var user = window.WebWindowsAuth && window.WebWindowsAuth.getUser ? window.WebWindowsAuth.getUser() : null;
  var identity = String((user && (user.id || user.uid || user.username)) || '');
  if(!identity || identity === remoteFriendsIdentity) return;
  remoteFriendsIdentity = identity;
  fetch('/api/dt_friends.asp',{credentials:'include',cache:'no-store'}).then(function(r){if(!r.ok)throw new Error();return r.json();}).then(function(j){if(j.ok&&Array.isArray(j.friends)){j.friends.forEach(function(id){friendSet.add(String(id));});saveFriends();renderAll();}}).catch(function(){remoteFriendsIdentity='';});
}
function addFriend(p,after){
  if(!p||!p.id)return;friendSet.add(p.id);seedInboxOne(p.id);saveFriends();renderAll();if(after)after();
  if(isWebWindowsAuthenticated()&&/^\d+$/.test(String(p.id)))fetch('/api/dt_friends.asp?action=add',{method:'POST',credentials:'include',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({friendId:p.id}).toString(),cache:'no-store'}).then(function(r){if(!r.ok)throw new Error();return r.json();}).catch(function(){Overlay.HUD.show('好友仅保存在此设备；登录服务不可用时无法同步','warn');});
}
syncRemoteFriends();

/* ===== 悬停信息卡 ===== */
var pop=$('#profile-pop'); var popTimer=null;
function showProfile(p,rect){
  if(!pop) return;
  pop.innerHTML='<div class="title">'+p.name+'</div>'
  + '<div class="muted" style="margin-top:2px">'+(p.status==='online'?'在线':p.last)+'</div>'
  + '<div class="caps">'
  + '  <span class="cap" title="文字聊天">🗨️</span>'
  + '  <span class="cap '+(isFriend(p.id)?'':'lock')+'" title="语音通话">🎤</span>'
  + '  <span class="cap '+(isFriend(p.id)?'':'lock')+'" title="视频通话">🎥</span>'
  + '  <span class="cap '+(isFriend(p.id)?'':'lock')+'" title="文件分享">📎</span>'
  + '</div>'
  + '<div class="ops">'
  + '  <button class="btn primary" id="pop-chat">立即聊天</button>'
  + (isFriend(p.id)?'':'<button class="btn" id="pop-add">加好友</button>')
  + '</div>';
  var viewport=window.WebWindowsCoordinates.viewport();
  var w=pop.offsetWidth||260,h=pop.offsetHeight||140; var x=Math.max(12,rect.right-w); var y=rect.bottom+8; if(y+h>viewport.height-12) y=rect.top-h-8;
  pop.style.left=x+'px'; pop.style.top=y+'px'; pop.style.display='block';
  $('#pop-chat').onclick=function(){ openChat(p,rect)};
  var add=$('#pop-add'); if(add){ add.onclick=function(){ addFriend(p,function(){Overlay.HUD.show('已添加「'+p.name+'」为好友','ok');showProfile(p,rect);}) } }
}
function hideProfile(){ if(pop) pop.style.display='none' }

/* ===== 列表行 ===== */
function personRow(p){
  var row=document.createElement('div');
  row.className='row';
  row.dataset.pid = p.id;  // ★ 用于快速找到该用户的DOM
  row.style.background=tint(p.color,.10);
  row.style.borderColor=tint(p.color,.25);

  var av=document.createElement('div');
  av.className='av';
  av.style.background=p.color;
  av.style.boxShadow='0 0 0 3px '+tint(p.color,.25);

  // ★ 如果当前这个人有未读，初次渲染就让头像进入闪烁态
  try{
    var cid = makeConvId(API_ME || slugId(meName()), p.id);
    if (UNREAD && UNREAD[cid] > 0) { av.classList.add('blink'); }
  }catch(_){}

  var dot=document.createElement('span'); dot.className='dot'; dot.style.background=statusDot(p.status); av.appendChild(dot);

  var main=document.createElement('div');
  main.innerHTML='<div class="name">'+p.name+'</div><div class="last">'+p.last+'</div>';

  var cta=document.createElement('div');
  var btn=document.createElement('button'); btn.className='btn'; btn.textContent=isFriend(p.id)?'已是好友':'加好友';
  btn.onclick=function(e){ e.stopPropagation(); if(isFriend(p.id)) return Overlay.HUD.show('已在你的好友列表','info'); addFriend(p,function(){Overlay.HUD.show('已添加「'+p.name+'」为好友','ok');}); };
  cta.appendChild(btn);

  row.appendChild(av); row.appendChild(main); row.appendChild(cta);

  row.onclick=function(){ openChat(p, window.WebWindowsCoordinates.rect(av)) };
  row.addEventListener('mouseenter',function(){ clearTimeout(popTimer); showProfile(p,window.WebWindowsCoordinates.rect(av)) });
  row.addEventListener('mouseleave',function(){ popTimer=setTimeout(hideProfile,150) });
  if(pop){ pop.addEventListener('mouseenter',function(){ clearTimeout(popTimer) }); pop.addEventListener('mouseleave',function(){ popTimer=setTimeout(hideProfile,120) }) }

  return row;
}


/* ===== 虚拟列表 ===== */
function VList(container, scrollEl, rowHeight, overscan, renderer){
  this.el=container; this.scrollEl=scrollEl; this.rowH=rowHeight||62; this.overscan=overscan||8; this.renderer=renderer||function(x){return x};
  this.data=[]; this.start=0; this.end=0;
  this.viewport=document.createElement('div'); this.viewport.className='vlist-viewport';
  this.phantom=document.createElement('div'); this.phantom.className='vlist-phantom';
  if(this.el){ this.el.innerHTML=''; this.el.appendChild(this.viewport); this.el.appendChild(this.phantom) }
  this.onScroll=this.onScroll.bind(this);
  if(this.scrollEl) this.scrollEl.addEventListener('scroll', this.onScroll, {passive:true});
  window.addEventListener('resize', this.onScroll);
}
VList.prototype.setData=function(arr){
  this.data=arr||[];
  if(!this.phantom) return;
  this.phantom.style.height=(this.data.length*this.rowH)+'px';
  this.onScroll(true);
}
VList.prototype.onScroll=function(force){
  if(!this.el || !this.scrollEl) return;
  var topOffset = this.el === this.scrollEl ? 0 : this.el.offsetTop - this.scrollEl.offsetTop;
  var y = this.scrollEl.scrollTop - topOffset;
  var viewH=this.scrollEl.clientHeight;
  var start=Math.max(0, Math.floor(Math.max(0,y)/this.rowH)-this.overscan);
  var end=Math.min(this.data.length, start + Math.ceil(viewH/this.rowH) + this.overscan*2);
  if(!force && start===this.start && end===this.end) return;
  this.start=start; this.end=end;
  this.viewport.style.transform='translateY('+(start*this.rowH)+'px)';
  this.viewport.innerHTML='';
  for(var i=start;i<end;i++){ var node=this.renderer(this.data[i], i); this.viewport.appendChild(node) }
}

/* ===== 实例化 ===== */
var scroller=$('#sheet-inner');
var vReco = new VList($('#reco-list'), $('#reco-list'), 62, 10, personRow);
var vFriends = new VList($('#friends-list'), $('#friends-list'), 62, 10, personRow);

/* ===== 过滤/渲染 ===== */
function renderReco(){
  var q=(($('#reco-q')||{}).value||'').toLowerCase();
  var only=(($('#reco-online')||{}).checked)||false;
  var me = (typeof getProfile === 'function' ? (getProfile()||{}) : {});

  var arr = people
    .filter(function(p){ return !isFriend(p.id) })
    .filter(function(p){ return !(only && p.status!=='online') })
    .filter(function(p){ return p.name.toLowerCase().includes(q) })
    // ← 新增这一段：排除自己
    .filter(function(p){
      // 优先按 id 排除；若服务器没回 id（id 等于 name 的回退），再按 name 排除
      if (me && me.id && String(p.id||'') === String(me.id)) return false;
      if ((!p.id || p.id === p.name) && me && me.name && p.name === me.name) return false;
      return true;
    });

  vReco.setData(arr);
}
// 只有访客（id 以 guest_ 开头）才允许改名
function DT_canEditName(){
  var me = getProfile() || {};
  var id = String(me.id || '');
  return id.indexOf('guest_') === 0;
}
function renderFriends(){
  var q=(($('#friends-q')||{}).value||'').toLowerCase(); var only=(($('#friends-online')||{}).checked)||false;
  var arr = people.filter(function(p){ return isFriend(p.id) })
                  .filter(function(p){ return !(only && p.status!=='online') })
                  .filter(function(p){ return p.name.toLowerCase().includes(q) });
  vFriends.setData(arr);
}


function renderAll(){ renderReco(); renderFriends(); reapplyUnreadFlash(); }
// 登录窗口在本页已经启动后才完成登录时，同步档案与 DeskTalk 顶栏昵称。
window.addEventListener('webwindows:login', function(event){
  var user = event && event.detail;
  if (user && (user.id || user.uid || user.username)) {
    sessionStorage.setItem('webwindows_user', JSON.stringify(user));
    sessionStorage.setItem('webwindows_user_nickname', user.nickname || user.username || '');
  }
  bootstrapProfile();
  updateMeUI();
  refreshMeId();
  renderAll();
});
window.addEventListener('webwindows:auth-state', function(event){
  var auth = event && event.detail;
  if (!auth || auth.state === 'checking') return;
  if (auth.authenticated && auth.user && auth.user.username) {
    sessionStorage.setItem('webwindows_user', JSON.stringify(auth.user));
    sessionStorage.setItem('webwindows_user_nickname', auth.user.nickname || auth.user.username);
    bootstrapProfile();
    syncRemoteFriends();
    loadRemoteDndSetting();
  } else {
    remoteFriendsIdentity = '';
    remoteDndIdentity = '';
    sessionStorage.removeItem('webwindows_user');
    sessionStorage.removeItem('webwindows_user_nickname');
    var current = getProfile();
    if (current && String(current.id || '').indexOf('guest_') !== 0) {
      var guestName = localStorage.getItem('DT_GUEST_NAME_BACKUP') || '';
      var guestColor = localStorage.getItem('DT_GUEST_COLOR_BACKUP') || '';
      localStorage.removeItem(PROFILE_KEY);
      current = ensureProfile().me;
      if (guestName) current.name = guestName;
      if (guestColor) current.color = guestColor;
      setProfile(current);
    } else {
      bootstrapProfile();
    }
  }
  updateMeUI();
  refreshMeId();
  renderAll();
});
/* ===== 面板/Tab/不打扰 ===== */
var fab=$('#fab'), sheet=$('#presence-sheet'), xBtn=$('#presence-close'), mask=$('#overlay-mask');
var tabBtnReco=$('#tab-btn-reco'), tabBtnFriends=$('#tab-btn-friends'), tabBtnAI=$('#tab-btn-ai'), tabBtnSettings=$('#tab-btn-settings');tabBtnMailbox=$('#tab-btn-mailbox');

var activeTab='reco';
function switchTab(t){
  activeTab = t;
  var a=$('#tab-reco'), b=$('#tab-friends'), c=$('#tab-ai'), d=$('#tab-mailbox');
  if(a) a.style.display = (t==='reco') ? 'flex' : 'none';
  if(b) b.style.display = (t==='friends') ? 'flex' : 'none';
  if(c) c.style.display = (t==='ai') ? 'flex' : 'none';
  if(d) d.style.display = (t==='mailbox') ? 'block' : 'none';

  var btns=[tabBtnReco,tabBtnFriends,tabBtnAI,tabBtnMailbox];
  for(var i=0;i<btns.length;i++){ if(btns[i]) btns[i].classList.remove('primary') }
  var map={reco:tabBtnReco,friends:tabBtnFriends,ai:tabBtnAI,mailbox:tabBtnMailbox};
  var act=map[t]; if(act) act.classList.add('primary');

  vReco.onScroll(true); vFriends.onScroll(true);
}
if(tabBtnReco)    tabBtnReco.onclick    = function(){ switchTab('reco') };
if(tabBtnFriends) tabBtnFriends.onclick = function(){ switchTab('friends') };
if(tabBtnAI)      tabBtnAI.onclick      = function(){ switchTab('ai') };
if(tabBtnMailbox)tabBtnMailbox.onclick= function(){ switchTab('mailbox') };

function openPanel(tab){
  tab = tab || 'reco';
  sheet.classList.add('show'); applyPrefs(true);
  if (fab) fab.setAttribute('aria-expanded', 'true');
  if(tabBtnReco && tabBtnReco.style.display==='none' && tab==='reco') tab='friends';
  switchTab(tab);
  mask.style.display='block';
  vReco.onScroll(true); vFriends.onScroll(true);
}
function closePanel(){
  sheet.classList.remove('show'); hideProfile();
  if (fab) fab.setAttribute('aria-expanded', 'false');
  if(!(chat && chat.classList.contains('show'))) mask.style.display='none';
}
// Public desktop entry point for the Start menu's 邮件 item.  Mail lives in
// DeskTalk's 讯筒 instead of the unfinished standalone mail prototype.
window.openDeskTalkMailbox = function(){
  openPanel('mailbox');
};
if(fab)  fab.onclick  = function(){ openPanel(prefs.hide_reco?'friends':'reco') };
if(xBtn) xBtn.onclick = function(){ closePanel() };

// 统一点击行为：
// - 点击聊天窗口：不隐藏右侧面板，不关闭聊天窗
// - 点击其它区域：若右侧面板打开 → 隐藏面板；聊天窗不受影响
document.addEventListener('click', function(e){
  const target   = e.target;
  const path     = (typeof e.composedPath === 'function') ? e.composedPath() : null;

  // 任务栏按钮（白名单）
  const btn      = document.querySelector('#btn-desktalk');
  const isTaskbar = !!(btn && (target === btn || (target.closest && target.closest('#btn-desktalk'))));
  const isFab = !!(fab && (target === fab || (target.closest && target.closest('#fab'))));

  // 是否在右侧面板内
  const inSheet  = !!(sheet && (sheet.contains(target) || (target.closest && target.closest('#presence-sheet'))));
  // 是否在聊天窗内
  const inChat   = !!(chat  && ((path ? path.indexOf(chat) >= 0 : chat.contains(target)) ||
                                 (target.closest && target.closest('#chat'))));

  // —— 只要点击在“非面板区域”，且不是任务栏按钮、且不在聊天窗里 → 关闭面板
  if (sheet && sheet.classList.contains('show') && !inSheet && !isTaskbar && !isFab && !inChat) {
    closePanel();
  }

  // —— 不再因为“点空白区域”关闭聊天窗（聊天窗只靠自身按钮关闭）
  //     如需“点遮罩关闭聊天窗”，可改为：
  // const maskEl = document.getElementById('overlay-mask');
  // const onMask = !!(maskEl && (target === maskEl));
  // if (chat && chat.classList.contains('show') && onMask) closeChat(true);
}, true);

if(scroller) scroller.addEventListener('scroll', function(){ hideProfile() }, {passive:true});
[vReco.scrollEl, vFriends.scrollEl].forEach(function(el){
  if(el) el.addEventListener('scroll', function(){ hideProfile() }, {passive:true});
});

var dndToggle=$('#dnd-toggle'); var DND=false;
function saveUndiscoverable(value){
  return fetch('/api/dt_presence_mem.asp?action=set-undiscoverable',{method:'POST',credentials:'include',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'value='+(value?'1':'0'),cache:'no-store'}).then(function(r){return r.json().then(function(j){if(!r.ok||!j.ok)throw new Error(j.error||'保存失败');return j;});});
}
var remoteDndIdentity = '';
function loadRemoteDndSetting(){
  if(!isWebWindowsAuthenticated()) return;
  var user = window.WebWindowsAuth && window.WebWindowsAuth.getUser ? window.WebWindowsAuth.getUser() : null;
  var identity = String((user && (user.id || user.uid || user.username)) || '');
  if(!identity || identity === remoteDndIdentity) return;
  remoteDndIdentity = identity;
  fetch('/api/dt_presence_mem.asp?action=get-undiscoverable',{credentials:'include',cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('request failed');return r.json();}).then(function(j){if(!j.ok)return;DND=!!j.undiscoverable;prefs.undiscoverable=DND;savePrefs();if(dndToggle)dndToggle.checked=DND;if(chkUndisc)chkUndisc.checked=DND;applyPrefs(false);}).catch(function(){remoteDndIdentity='';if(privacyHint)privacyHint.textContent='登录后可将“不打扰”同步为“不被推荐”。';});
}
function setDnd(value,notify){
  DND=!!value; prefs.undiscoverable=DND; savePrefs();
  if(dndToggle) dndToggle.checked=DND; if(chkUndisc) chkUndisc.checked=DND;
  applyPrefs(false);
  if(!isWebWindowsAuthenticated()){if(notify)Overlay.HUD.show('设置已保存在此设备；登录后可同步到服务器。','info');return;}
  saveUndiscoverable(DND).then(function(){if(notify) Overlay.HUD.show(DND?'已开启不打扰并从推荐中隐藏':'已允许出现在推荐中','ok');}).catch(function(){DND=!DND;prefs.undiscoverable=DND;savePrefs();if(dndToggle)dndToggle.checked=DND;if(chkUndisc)chkUndisc.checked=DND;applyPrefs(false);if(notify)Overlay.HUD.show('隐私设置未能保存，请登录后重试','warn');});
}
if(dndToggle){dndToggle.checked=!!prefs.undiscoverable;DND=dndToggle.checked;}
loadRemoteDndSetting();
if(dndToggle) dndToggle.addEventListener('change',function(){
  setDnd(dndToggle.checked,true);
});

/* ===== 设置 ===== */
var chkHideReco=$('#pref-hide-reco'); var chkUndisc=$('#pref-undiscoverable'); var privacyHint=$('#privacy-hint');
function applyPrefs(toast){
  toast = !!toast;
  if(tabBtnReco) tabBtnReco.style.display = prefs.hide_reco ? 'none' : '';
  if(prefs.hide_reco && activeTab==='reco') switchTab('friends');
  document.body.classList.toggle('undiscoverable', !!prefs.undiscoverable);
  if(privacyHint) privacyHint.textContent = prefs.undiscoverable ? '你已选择“不被推荐”，已从在线推荐列表中隐藏。' : '你目前允许出现在在线推荐列表中。';
  if(toast) Overlay.HUD.show('隐私设置已更新','ok');
}
if(chkHideReco){ chkHideReco.checked=!!prefs.hide_reco; chkHideReco.addEventListener('change',function(){ prefs.hide_reco=chkHideReco.checked; savePrefs(); applyPrefs(true) }) }
if(chkUndisc){ chkUndisc.checked=!!prefs.undiscoverable; chkUndisc.addEventListener('change',function(){ setDnd(chkUndisc.checked,true) }) }

/* ===== 昵称弹窗 ===== */
var modal=$('#profile-modal'), modalName=$('#modal-name'), modalColor=$('#modal-color');
var btnRand=$('#modal-rand'), btnSave=$('#modal-save'), btnCancel=$('#modal-cancel'), mePill=$('#me-pill'), prefSave=$('#pref-name-save');
function closeProfileModal(){
  if(modal) modal.style.display='none';
}
if(btnRand) btnRand.onclick=function(){ modalColor.style.background = randColor() };
if(btnCancel) btnCancel.onclick=closeProfileModal;
if(modal) modal.addEventListener('click',function(e){
  if(e.target===modal) closeProfileModal();
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape' && modal && modal.style.display!=='none') closeProfileModal();
});
// 弹窗保存：登录用户不能改“名”，但可以改“颜色”
if(btnSave) btnSave.onclick=function(){
  var me=getProfile(); if(!me) return;
  var allowName = DT_canEditName();
  if (allowName){
    var nv = (modalName.value || '').trim();
    if (nv) me.name = nv;
  }
  // 颜色任何人都可改（如你想登录用户也锁颜色，把下一行放进 allowName 的 if 内）
  me.color = modalColor && modalColor.style ? (modalColor.style.background || me.color) : me.color;

  setProfile(me);
  Overlay.HUD.show(allowName ? '昵称/颜色已保存' : '颜色已保存（登录账户昵称不可在此修改）', 'ok');
  closeProfileModal();
};

// 打开弹窗：根据身份禁用名称输入框
if(mePill) mePill.onclick=function(){
  var me=getProfile(); 
  if (modalName){ 
    modalName.value = (me && me.name) ? me.name : ''; 
    modalName.disabled = !DT_canEditName();      // ← 登录用户禁用编辑名字
  }
  if (modalColor) modalColor.style.background = me.color || '#999';
  modal.style.display='flex';
  if (DT_canEditName() && modalName) modalName.focus();
};

// 设置页保存：登录用户禁止改名（保留你原有 HUD）
if(prefSave) prefSave.onclick=function(){
  if (!DT_canEditName()){ 
    Overlay.HUD.show('已登录：昵称由系统账户管理，不能在此修改','warn'); 
    return; 
  }
  var me=getProfile(); var v=($('#pref-name').value||'').trim();
  if(v){ me.name=v; setProfile(me); Overlay.HUD.show('昵称已更新','ok') }
  // 立刻上报一次，避免等 30 秒
  if (typeof __hb === 'function') { setTimeout(__hb, 150); }
};


/* ===== 聊天（接入 /api/dt_get_conv.asp & /api/dt_send_link.asp & /api/dt_presence_mem.asp） ===== */
var chat=$('#chat'), chatName=$('#chat-name'), chatStatus=$('#chat-status'), chatBody=$('#chat-body'), chatInput=$('#chat-input');
var chatAdd=$('#chat-add'), btnVoice=$('#btn-voice'), btnVideo=$('#btn-video'), btnFile=$('#btn-file');
var sendBtn=$('#chat-send'), closeBtn=$('#chat-close'), minBtn=$('#chat-min');
if(sendBtn) sendBtn.onclick=sendCurrent;
if(closeBtn) closeBtn.onclick=function(){ closeChat(true) };
if(minBtn)  minBtn.onclick=function(){ closeChat(true) };

var currentPeer=null, lastAnchor=null;
/* —— 时间分组状态 —— */
var lastTimeHeaderKey = null;      // 记录上一次渲染的分钟key

// —— 保底：再次绑定聊天窗口的按钮（打开时再绑一遍）——
function wireChatControls(){
  var sendBtn = $('#chat-send');
  var closeBtn = $('#chat-close');
  var minBtn = $('#chat-min');

  if (sendBtn && !sendBtn._dtBound){
    sendBtn._dtBound = 1;
    sendBtn.addEventListener('click', sendCurrent);
  }
  if (closeBtn && !closeBtn._dtBound){
    closeBtn._dtBound = 1;
    closeBtn.addEventListener('click', function(e){
      e.stopPropagation();   // 防止被“点窗外关闭”的全局监听误判
      closeChat(true);
    });
  }
  if (minBtn && !minBtn._dtBound){
    minBtn._dtBound = 1;
    minBtn.addEventListener('click', function(e){
      e.stopPropagation();
      closeChat(true);
    });
  }
}
// 先尝试绑一次（如果当下就能取到 DOM 就直接生效）
wireChatControls();

// —— 兜底：代理型监听（即使以后结构变化也能关）——
document.addEventListener('click', function(e){
  var b = e.target.closest && e.target.closest('#chat-close, #chat-min');
  if (b){
    e.stopPropagation();
    closeChat(true);
  }
}, true); // 捕获阶段，优先执行


/* === 时间工具 === */
// 把秒级时间戳转成 "YYYY-MM-DD HH:mm"
function fmtDateTime(ts){
  const d = msgDate({ ts: Number(ts) }); // ts: 服务器返回的 UTC 秒
  return showLocal(d);                   // 本地时区显示
}
// 以“分钟”为单位的分组 key（同一分钟只显示一次时间条）
function minuteKey(ts){
  const d = msgDate({ ts: Number(ts) });
  return Math.floor(d.getTime() / 60000); // 本地分钟
}
// 需要时在消息列表中插入时间分割条
function ensureTimeHeader(ts){
  if(!chatBody) return;
  var key = minuteKey(ts);
  if(key !== lastTimeHeaderKey){
    var bar = document.createElement('div');
    bar.className = 'time-sep';
    bar.textContent = fmtDateTime(ts);
    chatBody.appendChild(bar);
    lastTimeHeaderKey = key;
  }
}
function meSlug(){
  const me = (typeof getProfile === 'function' ? getProfile() : null) || {};
  // 优先用稳定 ID，退回昵称/展示名
  return slugId(me.id || me.name || meName());
}

/* === 与后端保持一致的 ID 清洗 === */
function safeId(s){
  s = String(s||'').toLowerCase();
  var out=''; for(var i=0;i<s.length;i++){
    var c=s.charAt(i);
    if((c>='a'&&c<='z')||(c>='0'&&c<='9')||c==='_'||c==='-') out+=c;
  }
  return out || 'guest';
}
function makeConvId(a,b){ a=slugId(a); b=slugId(b); return [a,b].sort().join('__') }
function meName(){
  var me=getProfile && getProfile(); var v=(me&&me.name)||'guest';
  var q=new URLSearchParams(location.search); if(q.get('u')) v=q.get('u');
  return v;
}
function peerNameFrom(p){
  var q=new URLSearchParams(location.search); if(q.get('to')) return q.get('to');
  return (p&&p.name)? p.name : 'peer';
}

/* === API === */
var API_ROOT='/api/';
function urlGet(convId, since, limit){
  return API_ROOT+'dt_get_conv.asp?convId='+encodeURIComponent(convId)
    +(since?('&since='+since):'')+'&limit='+(limit||50);
}
function urlSend(meId, convId, toId, body){
  return API_ROOT+'dt_send_link.asp?u='+encodeURIComponent(meId)
    +'&convId='+encodeURIComponent(convId)
    +'&to='+encodeURIComponent(toId)
    +'&content='+encodeURIComponent(body);
}

/* === Markdown 渲染 === */
function mdHTML(txt){
  var s = String(txt==null?'':txt);
  if(window.marked && window.DOMPurify){
    try{
      var html = marked.parse(s);
      return DOMPurify.sanitize(html, {USE_PROFILES:{html:true}});
    }catch(e){}
  }
  // 兜底：纯文本
  return s.replace(/[&<>"]/g,function(c){return({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"})[c]});
}
function appendMsg(o){
  if(!chatBody) return;
  // 先插入时间分割条（按分钟合并）
  ensureTimeHeader(o && o.ts);
  var role = (o.from==='me'||o.role==='me') ? 'me' : 'peer';
  var div=document.createElement('div'); div.className='msg '+role; div.setAttribute('data-i18n-ignore','');
  var html = mdHTML(o.body||o.raw||'');
  div.innerHTML = html;
  // 代码高亮
  if(window.hljs){ div.querySelectorAll('pre code').forEach(function(el){ try{ hljs.highlightElement(el) }catch(_){}}) }
  chatBody.appendChild(div);
  chatBody.scrollTop = chatBody.scrollHeight;
}

/* === 能力开关（加好友后开启语音/视频/文件） === */
function setCaps(){
  var f = currentPeer ? (typeof isFriend==='function' && isFriend(currentPeer.id)) : false;
  var caps=[btnVoice,btnVideo,btnFile];
  for (var i=0;i<caps.length;i++){ if(caps[i]) caps[i].classList.toggle('lock', !f) }
  if(chatAdd) chatAdd.hidden = f;
}
function attempt(label,fn){ if(!currentPeer){showChatFileNotice('请先打开好友会话以使用'+label,'warn',7000);return;} if(!(typeof isFriend==='function' && isFriend(currentPeer.id))){showChatFileNotice('请先加「'+currentPeer.name+'」为好友以使用'+label,'warn',7000);return;} fn() }
function cloudDialog(){return window.WebWindows&&window.WebWindows.fileDialog}
var chatFileNoticeTimer=null;
function showChatFileNotice(message,kind,duration){
  var activeChat=document.getElementById('chat')||chat;
  if(!activeChat)return;
  var notice=$('#chat-file-notice',activeChat);
  if(!notice){
    notice=document.createElement('div');notice.id='chat-file-notice';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
    var header=activeChat.querySelector('header');
    if(header&&header.parentNode===activeChat)header.insertAdjacentElement('afterend',notice);else activeChat.insertBefore(notice,activeChat.firstChild);
  }
  notice.textContent=String(message||'');notice.dataset.kind=kind||'info';
  delete notice.dataset.filePickerPending;
  notice.style.cssText='display:block;padding:8px 12px;font-size:13px;line-height:1.45;border-bottom:1px solid rgba(100,116,139,.2);background:'+(kind==='warn'?'#fff7ed':kind==='ok'?'#ecfdf5':'#eff6ff')+';color:'+(kind==='warn'?'#9a3412':kind==='ok'?'#166534':'#1d4ed8');
  clearTimeout(chatFileNoticeTimer);
  if(Number(duration)>0)chatFileNoticeTimer=setTimeout(function(){if(notice.parentNode)notice.remove();},Number(duration));
}
async function shareCloudResource(resource,purpose,rightsConfirmed){
  if(!resource||!resource.path||!currentPeer||!currentPeer.id||!CONV_ID)throw new Error('当前会话或云资源不可用');
  var form=new URLSearchParams({path:resource.path,recipientId:String(currentPeer.id),convId:CONV_ID,purpose:purpose});if(rightsConfirmed)form.set('rightsConfirmed','1');
  var response=await fetch(API_ROOT+'dt_file_transfer.asp?op=share',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8','X-WebWindows-Request':'desktalk-file'},body:form});
  var result=await response.json().catch(function(){return null;});if(!response.ok||!result||!result.ok)throw new Error(result&&result.error&&result.error.message||'文件分享失败（HTTP '+response.status+'）');return result;
}
async function sendSharedMessage(result,purpose){
  var marker=(purpose==='emoji'?'__wwemoji__':'__wwfile__')+JSON.stringify(result);
  var response=await fetch(API_ROOT+'dt_send_link.asp',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:new URLSearchParams({u:API_ME,convId:CONV_ID,to:API_PEER,content:marker})});
  var payload=await response.json().catch(function(){return null;});if(!response.ok||!payload||payload.ok===false)throw new Error('云文件已准备，但聊天消息未发送成功');
  var ts=Math.floor(Date.now()/1000),isEmoji=purpose==='emoji',data;try{data=JSON.parse(marker.slice(isEmoji?'__wwemoji__'.length:'__wwfile__'.length));}catch(_){}recentlySent.push({body:marker,ts:ts});renderSharedCard(data,isEmoji,'me',ts);
}
async function chooseAndSendCloudFile(){
  showChatFileNotice('正在打开云端文件选择器…','info',0);
  try{var dialog=cloudDialog();if(!dialog)throw new Error('云资料选择器未加载，请刷新页面后重试');
    var resource=await dialog.open({purpose:'desktalk-file',location:'private',fileTypes:[{name:'允许的文件',extensions:['png','jpg','jpeg','webp','pdf','txt','csv','docx','xlsx','pptx']}]});if(!resource){showChatFileNotice('已取消选择文件','info',3500);return;}
    if(!resource.path||!Number(resource.size||0)||Number(resource.size)>15*1024*1024)throw new Error('文件必须为 1 字节至 15 MB');
    showChatFileNotice('文件已选中，正在安全检查并发送…','info',0);
    var shared=await shareCloudResource(resource,'file',false);await sendSharedMessage(shared,'file');showChatFileNotice('文件已发送','ok',5000);
  }catch(error){showChatFileNotice(error.message||'文件发送失败','warn',10000);}
}
async function sendCustomCloudEmoji(){
  try{if(!currentPeer||!currentPeer.id)throw new Error('请先打开好友会话');if(!await window.WebWindows.dialog.confirm('请确认你拥有该图片的使用权，且内容合法、适宜公开分享。'))return;
    var dialog=cloudDialog();if(!dialog)throw new Error('云资料选择器尚未加载');var source=await dialog.open({purpose:'desktalk-emoji-source',location:'private',fileTypes:[{name:'PNG 表情',extensions:['png']}]});if(!source)return;
    var blob=await dialog.read(source);if(blob.type&&blob.type!=='image/png')throw new Error('表情必须是 PNG 图片');if(!blob.size||blob.size>512*1024)throw new Error('PNG 表情最大 512 KB');
    var bitmap=await createImageBitmap(blob);if(bitmap.width>512||bitmap.height>512||bitmap.width*bitmap.height>262144){bitmap.close();throw new Error('图片尺寸不能超过 512×512');}
    var canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext('2d',{alpha:true}).drawImage(bitmap,0,0);bitmap.close();
    var normalized=await new Promise(function(resolve,reject){canvas.toBlob(function(value){if(value)resolve(value);else reject(new Error('PNG 图片处理失败'));},'image/png');});
    var saved=await dialog.saveBlob({purpose:'desktalk-emoji',suggestedName:'emoji-'+Date.now()+'.png',fileTypes:[{name:'PNG 表情',extensions:['png']}]},normalized);if(!saved)return;if(saved.size>512*1024)throw new Error('处理后的 PNG 超过 512 KB');
    var shared=await shareCloudResource(saved,'emoji',true);await sendSharedMessage(shared,'emoji');if(Overlay&&Overlay.HUD)Overlay.HUD.show('自定义表情已发送','ok');
  }catch(error){if(Overlay&&Overlay.HUD)Overlay.HUD.show(error.message||'表情发送失败','warn');}
}
function renderSharedCard(data,isEmoji,role,ts){
  if(!data||!/^[a-f0-9]{32}$/.test(String(data.id||'')))return;ensureTimeHeader(ts);var div=document.createElement('div');div.className='msg '+(role==='me'?'me':'peer');
  var url=API_ROOT+'dt_file_transfer.asp?op=download&id='+encodeURIComponent(data.id);
  if(isEmoji){var img=document.createElement('img');img.src=url;img.alt='自定义表情';img.width=48;img.height=48;img.loading='lazy';img.style.cssText='object-fit:contain;vertical-align:middle';div.appendChild(img);}
  else{var title=document.createElement('span');title.setAttribute('data-i18n-ignore','');title.textContent=String(data.name||'分享文件')+' ('+Math.max(1,Math.ceil(Number(data.size||0)/1024))+' KB)';var button=document.createElement('button');button.type='button';button.textContent='下载';button.className='icon-btn';
    button.addEventListener('click',async function(){try{var res=await fetch(url,{credentials:'same-origin',cache:'no-store'});if(!res.ok)throw new Error('文件已过期或无权访问');var blob=await res.blob();var objectUrl=URL.createObjectURL(blob);var a=document.createElement('a');a.href=objectUrl;a.download=String(data.name||'shared-file').replace(/[\\/:*?"<>|]/g,'_');document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(objectUrl)},1000);}catch(error){if(Overlay&&Overlay.HUD)Overlay.HUD.show(error.message||'下载失败','warn');}});div.append(title,button);}
  chatBody.appendChild(div);chatBody.scrollTop=chatBody.scrollHeight;
}
var activeCall=null;
function callSignal(kind,data){
  if(!activeCall||!CONV_ID)return Promise.reject(new Error('没有活动通话'));
  var payload='__wwcall__'+JSON.stringify(Object.assign({kind:kind,callId:activeCall.id},data||{}));
  return fetch(API_ROOT+'dt_send_link.asp',{method:'POST',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({u:API_ME,convId:CONV_ID,to:API_PEER,content:payload}).toString()});
}
function endCall(send){
  var call=activeCall;if(!call)return;
  if(send&&call.pc)callSignal('hangup').catch(function(){});activeCall=null;
  try{call.pc&&call.pc.close();}catch(_){} try{call.stream&&call.stream.getTracks().forEach(function(t){t.stop();});}catch(_){}
  var box=document.getElementById('dt-call-media');if(box)box.remove();var remote=document.getElementById('dt-call-remote');if(remote)remote.remove();if(call.hang)call.hang.remove();
  if(Overlay&&Overlay.HUD)Overlay.HUD.show('通话已结束','info');
}
function callMedia(kind){
  attempt(kind==='video'?'视频通话':'语音通话',async function(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.RTCPeerConnection){Overlay.HUD.show('当前浏览器不支持实时通话','warn');return;}
    try{
      if(activeCall)endCall(false);
      activeCall={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),kind:kind,initiator:true,queue:[]};
      activeCall.stream=await navigator.mediaDevices.getUserMedia({audio:true,video:kind==='video'});
      var media=document.createElement(kind==='video'?'video':'audio');media.id='dt-call-media';media.autoplay=true;media.playsInline=true;media.muted=true;media.srcObject=activeCall.stream;media.style.cssText='position:fixed;right:24px;bottom:24px;width:'+(kind==='video'?'280px':'1px')+';height:'+(kind==='video'?'180px':'1px')+';z-index:2147483647;background:#111;border-radius:12px;';document.body.appendChild(media);
      var hang=document.createElement('button');hang.textContent='结束通话';hang.style.cssText='position:fixed;right:32px;bottom:32px;z-index:2147483647';hang.onclick=function(){endCall(true)};if(kind==='video')media.after(hang);else document.body.appendChild(hang);activeCall.hang=hang;
      var pc=activeCall.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}]});
      activeCall.pc.onicecandidate=function(e){if(e.candidate)callSignal('candidate',{candidate:e.candidate.toJSON()}).catch(function(){});};
      activeCall.pc.ontrack=function(e){var remote=document.getElementById('dt-call-remote');if(!remote){remote=document.createElement(kind==='video'?'video':'audio');remote.id='dt-call-remote';remote.autoplay=true;remote.playsInline=true;remote.style.cssText='position:fixed;right:320px;bottom:24px;width:'+(kind==='video'?'280px':'1px')+';height:'+(kind==='video'?'180px':'1px')+';z-index:2147483646;background:#111;border-radius:12px;';document.body.appendChild(remote);}remote.srcObject=e.streams[0];};
      activeCall.stream.getTracks().forEach(function(track){pc.addTrack(track,activeCall.stream);});
      var offer=await pc.createOffer();await pc.setLocalDescription(offer);await callSignal('offer',{description:pc.localDescription.toJSON(),callKind:kind});Overlay.HUD.show('正在呼叫「'+currentPeer.name+'」…','info');
    }catch(e){endCall(false);Overlay.HUD.show('无法启动通话：'+(e.message||'请检查麦克风/摄像头权限'),'warn');}
  });
}
async function handleCallSignal(message,from){
  var data;try{data=JSON.parse(message.slice('__wwcall__'.length));}catch(_){return true;}
  if(data.kind==='hangup'){endCall(false);return true;}
  if(data.kind==='offer'){
    if(activeCall){return true;}
    var callType=data.callKind==='video'?'视频通话':'语音通话';
    if(!await window.WebWindows.dialog.confirm(callType+'邀请来自 '+(currentPeer&&currentPeer.name||from)+'。接听？')){activeCall={id:data.callId,pc:null};callSignal('hangup').catch(function(){});activeCall=null;return true;}
    try{
      activeCall={id:data.callId,kind:data.callKind||'audio',initiator:false,queue:[]};activeCall.stream=await navigator.mediaDevices.getUserMedia({audio:true,video:activeCall.kind==='video'});
      var media=document.createElement(activeCall.kind==='video'?'video':'audio');media.id='dt-call-media';media.autoplay=true;media.playsInline=true;media.muted=true;media.srcObject=activeCall.stream;media.style.cssText='position:fixed;right:24px;bottom:24px;width:'+(activeCall.kind==='video'?'280px':'1px')+';height:'+(activeCall.kind==='video'?'180px':'1px')+';z-index:2147483647;background:#111;border-radius:12px;';document.body.appendChild(media);
      var hang=document.createElement('button');hang.textContent='结束通话';hang.style.cssText='position:fixed;right:32px;bottom:32px;z-index:2147483647';hang.onclick=function(){endCall(true)};document.body.appendChild(hang);activeCall.hang=hang;
      var pc=activeCall.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}]});pc.onicecandidate=function(e){if(e.candidate)callSignal('candidate',{candidate:e.candidate.toJSON()}).catch(function(){});};pc.ontrack=function(e){var remote=document.createElement(activeCall.kind==='video'?'video':'audio');remote.id='dt-call-remote';remote.autoplay=true;remote.playsInline=true;remote.style.cssText='position:fixed;right:320px;bottom:24px;width:'+(activeCall.kind==='video'?'280px':'1px')+';height:'+(activeCall.kind==='video'?'180px':'1px')+';z-index:2147483646;background:#111;border-radius:12px;';remote.srcObject=e.streams[0];document.body.appendChild(remote);};
      activeCall.stream.getTracks().forEach(function(track){pc.addTrack(track,activeCall.stream);});await pc.setRemoteDescription(data.description);for(var i=0;i<activeCall.queue.length;i++)await pc.addIceCandidate(activeCall.queue[i]);var answer=await pc.createAnswer();await pc.setLocalDescription(answer);await callSignal('answer',{description:pc.localDescription.toJSON()});
    }catch(e){endCall(true);Overlay.HUD.show('接听失败：'+(e.message||'请检查设备权限'),'warn');}return true;
  }
  if(!activeCall||data.callId!==activeCall.id)return true;
  try{if(data.kind==='answer')await activeCall.pc.setRemoteDescription(data.description);else if(data.kind==='candidate'){if(activeCall.pc.remoteDescription)await activeCall.pc.addIceCandidate(data.candidate);else activeCall.queue.push(data.candidate);}}catch(_){}
  return true;
}
async function resolveConvIdFor(peer){
  const meId   = meSlug();                          // 稳定ID
  const meNameSlug = slugId(meName());              // 旧昵称slug
  const peerId = slugId(peer.id || peer.name || '');
  const peerNameSlug = slugId(peer.name || '');

  const convNew = makeConvId(meId, peerId);         // 新：id-id
  const convOld1 = makeConvId(meNameSlug, peerId);  // 旧：name-id
  const convOld2 = makeConvId(meNameSlug, peerNameSlug); // 旧：name-name

  const mapKey = `conv.map.${meId}.${peerId}`;
  const cached = localStorage.getItem(mapKey);
  if (cached) return cached;

  // 逐个探测旧桶是否有消息（limit=1）
  for (const cid of [convOld1, convOld2]){
    if (await hasMessages(cid)) {
      localStorage.setItem(mapKey, cid);
      return cid;  // 旧桶有历史 ⇒ 继续沿用旧桶
    }
  }
  // 都没有 ⇒ 用新桶
  localStorage.setItem(mapKey, convNew);
  return convNew;
}

async function hasMessages(cid){
  const r = await fetch(urlGet(cid, 0, 1), {credentials:'omit', cache:'no-store'});
  if (!r.ok) return false;
  let j=null; try{ j = await r.json(); }catch(e){}
  return j && Array.isArray(j.messages) && j.messages.length>0;
}
// 刷新“我方标识”（用于判断 me/peer）
function refreshMeId(){
  API_ME = meSlug();   // meSlug() 你已有：优先 me.id，回退昵称
}

if(btnVoice) btnVoice.onclick=function(){ callMedia('audio') };
if(btnVideo) btnVideo.onclick=function(){ callMedia('video') };
if(btnFile&&!btnFile._dtFileBound){btnFile._dtFileBound=1;btnFile.addEventListener('click',function(event){event.preventDefault();event.stopPropagation();attempt('发送文件',chooseAndSendCloudFile);});}
if(chatAdd) chatAdd.onclick=function(){ if(currentPeer && typeof friendSet!=='undefined'){ addFriend(currentPeer,function(){Overlay && Overlay.HUD && Overlay.HUD.show && Overlay.HUD.show('已添加「'+currentPeer.name+'」为好友','ok');setCaps();}); } };

/* === 会话状态 === */
var API_ME='', API_PEER='', CONV_ID='', lastTs=0, pollTimer=null;

async function openChat(p, rect){
  try{
    // 1) 记录当前会话对象 & 清未读
    currentPeer = p || currentPeer || {};
    if (p && p.id && typeof clearPeerUnread === 'function') clearPeerUnread(p.id);
    if (rect) lastAnchor = rect;

    // 2) 刷新“我方标识”（仅用于 me/peer 判定）
    if (typeof refreshMeId === 'function') refreshMeId();

    // 3) 统一“旧规则”的会话ID（保证历史立刻可见）
    API_PEER   = slugId(peerNameFrom(currentPeer));
    const MY_LEGACY = slugId(meName());              // 我方昵称 slug（旧规则）
    CONV_ID    = makeConvId(MY_LEGACY, API_PEER);    // 只保留这一种，不再混用 resolveConvIdFor 的结果

    // 4) 头部 UI
    const peerText = currentPeer?.name || peerNameFrom(currentPeer) || '';
    if (chatName){
      if (chatName.firstChild && chatName.firstChild.nodeType === Node.TEXT_NODE) {
        chatName.firstChild.nodeValue = peerText + ' ';
      } else {
        chatName.textContent = peerText;
      }
    }
    if (chatStatus){
      const st = (currentPeer && currentPeer.status) || 'idle';
      chatStatus.textContent = (st === 'online') ? '在线' : '离开';
    }
    if (chat){
      const av  = chat.querySelector('.av');
      const dot = chat.querySelector('.dot');
      if (av)  av.style.background  = (currentPeer && currentPeer.color) || '#93c5fd';
      if (dot) dot.style.background = (typeof statusDot === 'function' ? statusDot((currentPeer && currentPeer.status) || 'idle') : '#9ca3af');
    }

    // 5) 定位：优先锚点；否则用历史位置；都没有则居中
    if (rect && chat){
      var viewport=window.WebWindowsCoordinates.viewport();
      var tail=6, est=chat.offsetHeight||360, width=Math.min(420,Math.max(300,viewport.width*0.32));
      var x=Math.max(12,rect.right-width); var y=rect.top-est-tail; if(y<12) y=rect.bottom+tail;
      chat.style.left=x+'px'; chat.style.top=y+'px';
      chat.style.bottom='auto'; chat.style.right='auto'; chat.style.inset='';
    } else if (chat){
      var savedL = localStorage.getItem('dt.chat.left');
      var savedT = localStorage.getItem('dt.chat.top');
      if (savedL && savedT){
        chat.style.inset=''; chat.style.left=savedL; chat.style.top=savedT;
        chat.style.right='auto'; chat.style.bottom='auto';
      } else {
        setTimeout(()=>{ if (window.DT_centerChat) DT_centerChat(); }, 0);
      }
    }

    // 6) 展示/聚焦/遮罩 + 重新绑定按钮与拖拽
    if (chat){
      chat.classList.add('show');
      if (chatInput) chatInput.focus();
      var mask = document.getElementById('overlay-mask');
      if (mask) mask.style.display = 'block';
    }
    if (typeof wireChatControls === 'function') wireChatControls();
    if (window.DT_bindChatDrag) DT_bindChatDrag();
    setTimeout(()=>{ if (window.DT_forceCenter) DT_forceCenter(); }, 0);
    if (typeof setCaps === 'function') setCaps();

    // 7) 复位本地指针与去重缓存（关键：解决“再打开无消息”）
    if (typeof setConvPtr === 'function') setConvPtr(CONV_ID, 0);
    if (chatBody) chatBody.innerHTML = '';
    if (renderedIds && renderedIds.clear) renderedIds.clear();
    if (seenKeys    && seenKeys.clear)    seenKeys.clear();
    if (Array.isArray(recentlySent))      recentlySent.length = 0;
    lastTs = 0;
    lastTimeHeaderKey = null;

    // 8) 清该会话未读（角标/标题）
    (function resetUnreadForPeer(){
      if (typeof UNREAD !== 'undefined' && UNREAD && UNREAD[CONV_ID]) {
        TOTAL_UNREAD = Math.max(0, TOTAL_UNREAD - UNREAD[CONV_ID]);
        UNREAD[CONV_ID] = 0;
      }
      if (typeof setBadge === 'function') setBadge(TOTAL_UNREAD);
      if (TOTAL_UNREAD === 0 && typeof stopTitleFlash === 'function') stopTitleFlash();
    })();

    // 9) 拉历史并开始轮询
    await fetchHistory();
    startPolling();

  }catch(err){
    console.error('openChat error:', err);
  }
}

/* === 关闭会话 === */
function closeChat(toTray){
  toTray = !!toTray;
  stopPolling();
  if(chat) chat.classList.remove('show');
  if(toTray && currentPeer && typeof createTrayChip==='function'){ createTrayChip(currentPeer); if(typeof DND==='undefined'||!DND){ Overlay && Overlay.HUD && Overlay.HUD.show && Overlay.HUD.show('来自「'+currentPeer.name+'」的对话已最小化','info') } }
  if(!(('#presence-sheet' && $('#presence-sheet').classList.contains('show')))) { $('#overlay-mask') && ($('#overlay-mask').style.display='none') }
}
function stopPolling(){
  if (pollTimer){ clearTimeout(pollTimer); pollTimer = null; }
}

function startPolling(){
  stopPolling();
  let baseDelay = document.hidden ? 3000 : 1000;

  async function tick(){
    try{
      await fetchNew();  // 串行取，完成后再排下一次
    }catch(e){}
    baseDelay = document.hidden ? 3000 : 1000;
    pollTimer = setTimeout(tick, baseDelay);
  }
  tick();
}

/* === 拉取 & 追加 === */
function fromServerToRole(fromId, m){
  var f = slugId(fromId||'');
  if (f === API_ME) return 'me';

  // 兜底：如果后端把 from 写错了，但 to 指向当前会话对方
  // 且 from 不是对方，则把它视为我方，避免我方气泡变灰
  try{
    if (m && slugId(m.to||'') === API_PEER && f !== API_PEER) return 'me';
  }catch(_){}

  return 'peer';
}

function parseTsSec(m){
  // 优先 ISO，退回数字；同时兼容毫秒/秒
  if (m && m.ts_iso){
    const ms = Date.parse(m.ts_iso);           // ISO -> 毫秒
    if (!isNaN(ms)) return Math.floor(ms/1000);
  }
  const n = Number(m && m.ts);
  if (!isNaN(n)) return (n > 1e12) ? Math.floor(n/1000) : Math.floor(n);
  // 兼容旧 id 形如 "1688888888-xxxx.json"
  const m1 = (m && m.id || '').match(/^(\d{10})-/);
  return m1 ? Number(m1[1]) : 0;
}

function appendServerMsgs(arr){
  if(!Array.isArray(arr) || !arr.length) return;

  // 统一升序
  arr = arr.slice().sort(function(a,b){
    var ta = Number(a && a.ts) || 0;
    var tb = Number(b && b.ts) || 0;
    return ta - tb;
  });

  for (var i=0;i<arr.length;i++){
    var m = arr[i];
    var body = m.body || m.raw || '';
    var fromId = String(m.from || '');
    if(String(body).indexOf('__wwcall__')===0){handleCallSignal(body,fromId);if(m.id)renderedIds.add(m.id);continue;}
    var tsSec = (typeof m.ts === 'number' || typeof m.ts === 'string')
      ? ((Number(m.ts) > 1e12) ? Math.floor(Number(m.ts)/1000) : Number(m.ts))
      : (m.ts_iso ? Math.floor(new Date(m.ts_iso).getTime()/1000) : 0);

    // ① 计算去重 key（优先用 id；无 id 用 ts+from+body 兜底）
    var key = m.id ? ('id:'+m.id) : ('f:'+fromId+'|t:'+tsSec+'|b:'+body);
    if (m.id && renderedIds.has(m.id)) continue;
    if (seenKeys.has(key)) continue;

    // ② 过滤“自己刚刚发过”的回声（本地乐观回显）
    if (fromId === String(API_ME)) {
      var ECHO_WINDOW = 8; // 秒
      var echo = recentlySent.some(function(x){
        return x.body === body && Math.abs(tsSec - x.ts) <= ECHO_WINDOW;
      });
      if (echo) {
        if (m.id) renderedIds.add(m.id);
        seenKeys.add(key);
        lastTs = Math.max(lastTs, tsSec || 0);
        continue;
      }
    }

    var fromRole = fromServerToRole(m.from);
    if(String(body).indexOf('__wwfile__')===0||String(body).indexOf('__wwemoji__')===0){
      var isEmoji=String(body).indexOf('__wwemoji__')===0,marker=isEmoji?'__wwemoji__':'__wwfile__',shared=null;
      try{shared=JSON.parse(String(body).slice(marker.length));}catch(_){}
      renderSharedCard(shared,isEmoji,fromRole,tsSec);
      if(fromRole==='peer'){
        var senderSlug=slugId(m.from),sameOpen=chat&&chat.classList.contains('show')&&currentPeer&&slugId(currentPeer.id)===senderSlug;
        if(sameOpen)clearUnreadFor(currentPeer.id);else markPeerUnread(senderSlug);
        if(!sameOpen&&!DND){var sender=people.find(function(x){return x.id===senderSlug;})||{id:senderSlug,name:fromId,color:'#93c5fd'};showIsland(sender,isEmoji?'收到自定义表情':'收到文件');}
      }
      if(m.id)renderedIds.add(m.id);seenKeys.add(key);lastTs=Math.max(lastTs,tsSec||0);continue;
    }

    // ③ 真正渲染
 appendMsg({ from: fromRole, body: m.body||m.raw||'', ts: tsSec });
    try{
      if (fromRole === 'peer') {
        var senderId = slugId(m.from);             // 统一成 slug
        var isOpenSamePeer = (
          chat && chat.classList.contains('show') &&
          currentPeer && slugId(currentPeer.id) === senderId
        );
        if (isOpenSamePeer) {
          // 只在“消息已经渲染到当前会话里”时清未读 & 停闪
          clearUnreadFor(currentPeer.id);          // 你已有的函数
          if (UNREAD && UNREAD[CONV_ID]){          // 更新总未读徽标（若你在用它）
            TOTAL_UNREAD = Math.max(0, TOTAL_UNREAD - UNREAD[CONV_ID]);
            UNREAD[CONV_ID] = 0;
            setBadge(TOTAL_UNREAD);
            if (TOTAL_UNREAD === 0) stopTitleFlash && stopTitleFlash();
          }
        } else {
          // 没在这个会话界面里 → 标记未读（让头像继续闪）
          markPeerUnread && markPeerUnread(senderId);
        }
      }
    }catch(e){}


    // ④ 记录已见 & 推进 lastTs
    if (m.id) renderedIds.add(m.id);
    seenKeys.add(key);
    lastTs = Math.max(lastTs, tsSec || 0);

    // ⑤ 未读 & 闪烁（不是我、且不在当前打开的会话）
    var peerId = slugId(fromId);
    var isActiveOpen = currentPeer
      && slugId(currentPeer.id) === peerId
      && chat && chat.classList.contains('show');

    if (peerId !== API_ME && !isActiveOpen) {
      markPeerUnread(peerId);           // 列表头像闪
      // 灵动岛提示（不打扰时不弹）
      if (!DND) {
        var p = people.find(function(x){ return x.id === peerId; }) || { id: peerId, name: fromId, color:'#93c5fd' };
        showIsland(p, body);
      }
    }
  }
}

// —— 统一把任意时间 -> “秒级 Unix 时间戳”（优先 ts，兜底 ts_iso）
function toSec(x){
  if (x == null) return 0;

  // 传进来可能是整条消息对象
  if (typeof x === 'object'){
    if (x.ts != null) return toSec(x.ts);
    if (x.ts_iso){
      var d = new Date(x.ts_iso);
      return isNaN(d) ? 0 : Math.floor(d.getTime()/1000);
    }
    return 0;
  }

  // 数字字符串
  if (typeof x === 'string'){
    if (/^\d+$/.test(x)) x = Number(x);
    else {
      var d = new Date(x); // 允许直接传 ISO 字符串
      return isNaN(d) ? 0 : Math.floor(d.getTime()/1000);
    }
  }

  // 数字：毫秒 -> 秒
  if (typeof x === 'number'){
    return (x > 1e12) ? Math.floor(x/1000) : Math.floor(x);
  }
  return 0;
}

function bump(ts){
  const s = toSec(ts);
  if (s) lastTs = Math.max(lastTs, s);
}
async function fetchHistory(){
  try{
    var r = await fetch(urlGet(CONV_ID, 0, 50), { credentials:'omit', cache:'no-store' });
    var j = await r.json();
    if(j && j.ok && Array.isArray(j.messages)){ appendServerMsgs(j.messages) }
  }catch(e){}
}
/* === 拉取新消息（带防缓存 + 边界回退） === */
async function fetchNew(){
  // 防“边界等于 lastTs 时被过滤”：回退 1 秒（不小于 0）
  const sinceParam = Math.max(0, (lastTs || 0) - 1);
  const bust = Date.now() + '-' + Math.random().toString(36).slice(2,7);
  const url = urlGet(CONV_ID, sinceParam, 100) + '&_t=' + bust;

  try{
    const r = await fetch(url, {
      credentials:'omit',
      cache:'no-store'        // 禁缓存
    });
    const j = await r.json();
    if(j && j.ok && Array.isArray(j.messages) && j.messages.length){
      // 这里标记“这批是新消息”（与 init 历史区别开）
      appendServerMsgs(j.messages, { asNew:true });
    }
  }catch(e){}
}
// 将任意昵称 -> 稳定 ASCII ID（大小写不敏感，中文会被编码成 _<base36 codepoint>）
function slugId(s){
  s = String(s||'').trim();
  if(!s) return 'u'+Date.now().toString(36);
  var out = '';
  for (var i=0;i<s.length;i++){
    var code = s.codePointAt(i), ch = s[i];
    if (code>0xffff) i++;                    // 兼容高位码点
    if (/[a-z0-9_-]/i.test(ch)) out += ch.toLowerCase();
    else out += '_'+code.toString(36);       // 把中文等非 ASCII 编成 _k4z… 这样的片段
  }
  return out || 'u'+Date.now().toString(36);
}
// 已渲染的服务器消息 id，避免重复渲染
var renderedIds = new Set();
var seenKeys = new Set(); // 兜底去重（无 id 时也能去重）
// 最近发送的消息（去重用，秒级时间戳窗口）
var recentlySent = [];
/* === 发送 === */
async function sendCurrent(){
  var v=(chatInput&&chatInput.value||'').trim();
  if(!currentPeer || !v) return;
  if(chatInput) chatInput.value='';

   // ① 本地乐观回显
   var nowSec = Math.floor(Date.now()/1000);
  appendMsg({from:'me', body:v, ts:nowSec});

  // ② 记入最近发送，供去重判断使用
  recentlySent.push({ body: v, ts: nowSec });
  if (recentlySent.length > 10) recentlySent.shift();
  try{
    const res = await fetch(urlSend(API_ME, CONV_ID, API_PEER, v), { credentials:'omit' });
    // 若服务端返回了 key，把文件名加入已渲染集合，避免稍后再次渲染
    res && res.json && res.json().then(function(j){
      if (j && j.key) {
        var id = String(j.key).split('/').pop(); // 1755xxxx-abcdef.json
        if (id) renderedIds.add(id);
      }
    }).catch(function(){}); // 不是 JSON 也无妨
  }catch(e){}
  setTimeout(fetchNew, 400);
}
if(chatInput) chatInput.addEventListener('keydown',function(e){ if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){ e.preventDefault(); sendCurrent() }});

/* === 在线心跳 === */
try{
  var __hb = function(){
    var me = (typeof getProfile === 'function') ? getProfile() : null;
    if(!me) return;
    // 必须发布稳定账号 ID：服务端以 Session("webwindows_user_id") 为权威，
    // 无会话时只接受 guest_ 前缀的 ID，昵称（me.name）会被直接丢弃。
    // 同时必须带上同源会话 Cookie，否则登录用户永远不会被写入 presence。
    var pid = String(me.id || '');
    if(!pid) return;
    fetch('/api/dt_presence_mem.asp?u=' + encodeURIComponent(pid)
         + '&name=' + encodeURIComponent(me.name || pid),
         { credentials: 'include', cache: 'no-store', headers: { 'Accept': 'application/json' }});
  };
  __hb(); setInterval(__hb, 30000);
}catch(e){}

/* ===== 任务栏 ===== */
// 未读集合（按 peerId）
var unreadPeers = new Set();

// 打开/关闭某个 peer 的闪烁
function flashPeerUI(peerId, on){
  // 任务栏图标：只要有任何未读就闪
  var btn = $('#btn-desktalk');
  if (btn) btn.classList.toggle('blink-tray', on || unreadPeers.size > 0);

  // 列表里的头像：只点亮该 peer 所在的行
  $$('#reco-list .row, #friends-list .row').forEach(function(row){
    if (row.dataset && row.dataset.pid === peerId) {
      var av = row.querySelector('.av');
      if (av) av.classList.toggle('blink', on);
    }
  });
}
// —— 稳定拿名字：优先登录昵称；否则使用持久的游客名 —— 
function DT_getStableName(){
  // 1) 优先用你已有的 me.name / WebWindows 昵称
  let n = (window.me && me.name) || sessionStorage.getItem('webwindows_user_nickname') || '';

  // 2) 没有的话，用本地持久“游客名”（只生成一次，之后一直复用）
  if (!n) {
    let gid = localStorage.getItem('dt.gid');
    if (!gid){ gid = Math.random().toString(16).slice(2,6).toUpperCase(); localStorage.setItem('dt.gid', gid); }

    n = localStorage.getItem('dt.guest_name');
    if (!n){ n = '游客-' + gid; localStorage.setItem('dt.guest_name', n); }
  }
  return n;
}

function markPeerUnread(peerId){
  if (!peerId) return;
  unreadPeers.add(peerId);
  flashPeerUI(peerId, true);
  bumpBadge && bumpBadge();   // 你原来的角标+1
}

function clearPeerUnread(peerId){
  if (!peerId) return;
  unreadPeers.delete(peerId);
  flashPeerUI(peerId, false);
}

// 渲染后把闪烁状态补回（renderAll() 会重建列表 DOM）
function reapplyUnreadFlash(){
  unreadPeers.forEach(function(id){ flashPeerUI(id, true); });
}
var btnDT = $('#btn-desktalk'),
    badge = $('#dt-badge'),
    tbCenter = $('#tb-center');

if (btnDT) {
  btnDT.onclick = function () {
    // 仅弹出右侧面板，固定打开通知列表（reco）
    openPanel('reco');
  };
}

function bumpBadge(){
  //  var n=Number((badge&&badge.textContent)||'0')+1; if(badge){ badge.textContent=n; badge.hidden=false }
  var badge = document.querySelector('#dt-badge');
  if (badge) badge.remove();
}
function createTrayChip(p){
  if(!tbCenter) return;
  var exist=Array.from(tbCenter.querySelectorAll('.tb-chip')).find(function(x){return x.dataset.pid===p.id});
  if(exist) exist.remove();
  var chip=document.createElement('div'); chip.className='tb-chip'; chip.dataset.pid=p.id;
  chip.innerHTML='<span class="mini" style="background:'+p.color+'"></span><span>'+p.name+'</span>';
  chip.onclick=function(){ openChat(p,lastAnchor); chip.remove() };
  tbCenter.appendChild(chip);
}

/* === 本地已读指针（每个会话一个） === */
const READPTR_KEY = 'ww_read_ptr';
let READ_PTR = {};
try{ READ_PTR = JSON.parse(localStorage.getItem(READPTR_KEY) || '{}') }catch(_){}
function saveReadPtr(){ localStorage.setItem(READPTR_KEY, JSON.stringify(READ_PTR)) }
function getConvPtr(convId){ return Number(READ_PTR[convId] || 0) || 0; }
function setConvPtr(convId, sec){ READ_PTR[convId] = Math.max(getConvPtr(convId), Number(sec)||0); saveReadPtr(); }

/* ===== AI（Groq OpenAI 兼容接口） ===== */
var aiBody=$('#ai-body'), aiInput=$('#ai-input'), aiSend=$('#ai-send');
  var AI_API_URL = '/cloud/desktalk/chatproxy.asp';
  var AI_MODEL   = 'openai/gpt-oss-120b';
  var AI_RETRY_DELAYS = [2500, 6000, 12000];
  var AI_HISTORY_LIMIT = 16;
  var aiHistory  = [];
  var aiRequestInFlight = false;

  function buildAIRuntimeContext(){
    var device = window.WebWindows && window.WebWindows.device;
    var storageCapabilities = null;
    try{ storageCapabilities = device && device.storage && device.storage.getCapabilities() }catch(_){}
    return {
      schemaVersion: 1,
      webWindowsVersion: document.documentElement.getAttribute('data-webwindows-version') || null,
      language: localStorage.getItem('lang') || document.documentElement.lang || navigator.language || 'zh',
      environment: device && device.getAdapter ? device.getAdapter() : 'browser',
      capabilities: {
        deviceApi: !!device,
        storage: !!(storageCapabilities && storageCapabilities.directoryPicker && storageCapabilities.directoryPicker.supported)
      },
      network: { online: navigator.onLine !== false }
    };
  }

  function runtimeContextMessage(){
    return {
      role:'system',
      content:'[WebWindows Runtime Context]\n' + JSON.stringify(buildAIRuntimeContext())
    };
  }

  function trimAIHistory(){
    if(aiHistory.length > AI_HISTORY_LIMIT){
      aiHistory = aiHistory.slice(aiHistory.length - AI_HISTORY_LIMIT);
    }
  }

  function aiDelay(ms){
    return new Promise(function(resolve){ setTimeout(resolve, ms) });
  }

  function aiErrorCode(data){
    return String(data && data.error && data.error.code || '');
  }

  function isRetryableAIError(status, data){
    var code = aiErrorCode(data);
    return status === 429 || code === '1302' || code === '1305';
  }

  function fixedAIError(status, data){
    var code = aiErrorCode(data);
    if(status === 429 || code === '1302' || code === '1305'){
      return '当前免费 AI 模型访问量较大，自动重试后仍未恢复。请稍等一会儿再发送，我会保留当前对话。';
    }
    if(status === 401 || code === '1000' || code === '1001' || code === '1003'){
      return '桌讯 AI 的服务凭据暂时不可用，请稍后再试。';
    }
    if(status === 413){
      return '对话内容或本次问题过长，已超出模型单次处理上限。我已重置对话上下文，请重新发送。';
    }
    if(status >= 500){
      return '桌讯 AI 服务暂时不可用，请稍后再试。';
    }
    return '这次请求未能完成，请调整问题后再试。';
  }

  function requestAI(payload, attempt){
    return fetch(AI_API_URL, {
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        'X-WebWindows-AI-Attempt': String(attempt + 1)
      },
      body: JSON.stringify(payload)
    }).then(function(res){
      return res.text().then(function(t){
        var data;
        try{ data=JSON.parse(t) }catch(_){ data=t }
        return {ok:res.ok, status:res.status, data:data};
      });
    }).then(function(result){
      if(result.ok) return result.data;
      if(result.status === 413){
        // 单次请求超出上游 token 上限时重试无意义；清空历史，避免同一条
        // 超长内容在后续每一条消息上继续触发 413。
        aiHistory = [];
      }
      if(isRetryableAIError(result.status, result.data) && attempt < AI_RETRY_DELAYS.length){
        var waitMs = AI_RETRY_DELAYS[attempt];
        if(aiSend) aiSend.textContent = '模型繁忙，' + Math.ceil(waitMs / 1000) + ' 秒后重试…';
        return aiDelay(waitMs).then(function(){ return requestAI(payload, attempt + 1) });
      }
      var error = new Error(fixedAIError(result.status, result.data));
      error.isFriendly = true;
      throw error;
    });
  }

  function extractAIText(data){
    try{
      if(data==null) return '(空响应)';
      if(typeof data==='string') return data;
      if(Array.isArray(data)) return data.map(extractAIText).join('\n');
      if(data.choices && data.choices.length){
        var c=data.choices[0];
        if(c.message && Array.isArray(c.message.tool_calls) && c.message.tool_calls.length) return c.message.content || '';
        if(c.message && typeof c.message.content==='string') return c.message.content || '(空响应)';
        if(typeof c.text==='string') return c.text;
        if(c.delta && c.delta.content) return c.delta.content;
      }
      if(typeof data.content==='string') return data.content;
      if(typeof data.reply==='string') return data.reply;
      if(typeof data.output==='string') return data.output;
      if(data.data && typeof data.data.text==='string') return data.data.text;
      return JSON.stringify(data);
    }catch(e){ return '解析失败：'+e.message; }
  }
  function graphicsToolDefinitions(){
    return [
      {type:'function',function:{name:'graphics_add_shape',description:'Propose one rectangle, ellipse, or line in the currently open WebWindows Graphics document. The user must approve it before execution.',parameters:{type:'object',properties:{kind:{type:'string',enum:['rect','ellipse','line']},x:{type:'number'},y:{type:'number'},width:{type:'number',exclusiveMinimum:0,maximum:24000},height:{type:'number',exclusiveMinimum:0,maximum:24000},fill:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'},stroke:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'},strokeWidth:{type:'number',minimum:0,maximum:128}},required:['kind','x','y','width','height','fill','stroke','strokeWidth'],additionalProperties:false}}},
      {type:'function',function:{name:'graphics_add_text',description:'Propose one text object in the currently open WebWindows Graphics document. The user must approve it before execution.',parameters:{type:'object',properties:{text:{type:'string',minLength:1,maxLength:10000},x:{type:'number',minimum:-24000,maximum:24000},y:{type:'number',minimum:-24000,maximum:24000},fontSize:{type:'number',minimum:6,maximum:400},fill:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'}},required:['text','x','y','fontSize','fill'],additionalProperties:false}}}
    ];
  }
  function graphicsIntent(text){
    return /画图|绘制|画一个|添加图形|添加文字|创建图形|在\s*Graphics|graphics|draw\s+(?:a|an|the)?\s*(?:shape|rectangle|ellipse|circle|line|text)|add\s+(?:a|an)?\s*(?:shape|rectangle|ellipse|circle|line|text)/i.test(String(text||''));
  }
  function parseGraphicsToolProposal(data){
    var message=data && data.choices && data.choices[0] && data.choices[0].message;
    var calls=message && message.tool_calls;
    if(!Array.isArray(calls)||!calls.length) return null;
    if(calls.length!==1) throw new Error('一次只允许提交一个 Graphics 动作。');
    var call=calls[0]||{};
    var name=call.function && call.function.name;
    var args=call.function && call.function.arguments;
    if(typeof args==='string'){
      try{ args=JSON.parse(args) }catch(_){ throw new Error('桌讯返回的 Graphics 参数不是有效 JSON。'); }
    }
    if(!args||typeof args!=='object'||Array.isArray(args)) throw new Error('桌讯没有返回有效的 Graphics 动作参数。');
    var actionId=name==='graphics_add_shape'?'graphics.layer.addShape':name==='graphics_add_text'?'graphics.layer.addText':'';
    if(!actionId) throw new Error('桌讯返回了未支持的 Graphics 动作。');
    var fields=actionId==='graphics.layer.addShape'?['kind','x','y','width','height','fill','stroke','strokeWidth']:['text','x','y','fontSize','fill'];
    var keys=Object.keys(args);
    if(keys.some(function(key){return fields.indexOf(key)<0})||fields.some(function(key){return !Object.prototype.hasOwnProperty.call(args,key)})) throw new Error('桌讯返回的 Graphics 参数字段不完整。');
    if(actionId==='graphics.layer.addShape'){
      if(['rect','ellipse','line'].indexOf(args.kind)<0||![args.x,args.y,args.width,args.height,args.strokeWidth].every(Number.isFinite)||Math.abs(args.x)>24000||Math.abs(args.y)>24000||args.width<=0||args.width>24000||args.height<=0||args.height>24000||args.strokeWidth<0||args.strokeWidth>128||!/^#[0-9a-f]{6}$/i.test(args.fill)||!/^#[0-9a-f]{6}$/i.test(args.stroke)) throw new Error('桌讯返回的 Graphics 图形参数无效。');
    }else if(typeof args.text!=='string'||!args.text.trim()||args.text.length>10000||!Number.isFinite(args.x)||Math.abs(args.x)>24000||!Number.isFinite(args.y)||Math.abs(args.y)>24000||!Number.isFinite(args.fontSize)||args.fontSize<6||args.fontSize>400||!/^#[0-9a-f]{6}$/i.test(args.fill)) throw new Error('桌讯返回的 Graphics 文字参数无效。');
    var clean={actionId:actionId,params:Object.assign({},args)};
    return clean;
  }
function aiRoleLabel(role){
  var language=window.WebWindowsI18n&&window.WebWindowsI18n.getLanguage?window.WebWindowsI18n.getLanguage():'zh';
  var labels={zh:{me:'我',assistant:'小讯'},tw:{me:'我',assistant:'小訊'},en:{me:'Me',assistant:'Xiaoxun'},jp:{me:'自分',assistant:'小訊'}};
  return (labels[language]||labels.zh)[role==='me'?'me':'assistant'];
}
function refreshAIRoleLabels(root){
  var scope=root||document;
  scope.querySelectorAll('[data-dt-ai-role]').forEach(function(tag){tag.textContent=aiRoleLabel(tag.getAttribute('data-dt-ai-role'));});
}
window.addEventListener('webwindows:language-changed',function(){refreshAIRoleLabels(document)});
function aiAppend(role, text){
  if(!aiBody) return;
  var row = document.createElement('div');
  row.style.display='flex'; row.style.gap='8px'; row.style.alignItems='flex-start';

  var tag = document.createElement('div');
  tag.setAttribute('data-dt-ai-role',role==='me'?'me':'assistant');
  tag.textContent = aiRoleLabel(role);
  tag.style.fontWeight='700'; tag.style.minWidth='4ch';

  var bubble = document.createElement('div');
  bubble.className = 'bubble';
  // Chat messages are user/AI content, not interface labels. Never rewrite them
  // through the page-wide UI translation observer.
  bubble.setAttribute('data-i18n-ignore','');

  // AI 消息：Markdown -> HTML（净化后插入），并给代码块高亮
  if (role !== 'me' && window.marked && window.DOMPurify) {
    try {
      var html = marked.parse(String(text ?? ''));
      html = DOMPurify.sanitize(html, {USE_PROFILES: {html: true}});
      bubble.innerHTML = html;
      if (window.hljs) {
        bubble.querySelectorAll('pre code').forEach(function(el){ hljs.highlightElement(el) });
      }
    } catch (e) {
      bubble.textContent = String(text ?? '');
    }
  } else {
    // 用户消息：保持纯文本
    bubble.textContent = String(text ?? '');
  }

  // 气泡样式
  bubble.style.padding='8px 10px';
  bubble.style.border='1px solid var(--border)';
  bubble.style.borderRadius='10px';
  if (role==='me') bubble.style.background='rgba(59,130,246,.12)';

  row.appendChild(tag); row.appendChild(bubble);
  aiBody.appendChild(row); aiBody.scrollTop=aiBody.scrollHeight;
}
function aiAppendGraphicsProposal(action){
  if(!aiBody) return;
  var row=document.createElement('div'); row.style.display='flex'; row.style.gap='8px'; row.style.alignItems='flex-start';
  var tag=document.createElement('div'); tag.setAttribute('data-dt-ai-role','assistant'); tag.textContent=aiRoleLabel('assistant'); tag.style.fontWeight='700'; tag.style.minWidth='4ch';
  var bubble=document.createElement('div'); bubble.className='bubble'; bubble.style.padding='10px'; bubble.style.border='1px solid var(--border)'; bubble.style.borderRadius='10px';
  var title=document.createElement('strong'); title.textContent='Graphics 操作建议';
  var summary=document.createElement('p'); summary.style.whiteSpace='pre-wrap'; summary.style.margin='8px 0';
  if(action.actionId==='graphics.layer.addShape') summary.textContent='添加'+({rect:'矩形',ellipse:'椭圆',line:'直线'}[action.params.kind]||'图形')+'，位置（'+action.params.x+', '+action.params.y+'），大小 '+action.params.width+' × '+action.params.height+'。';
  else {
    summary.appendChild(document.createTextNode('添加文字“'));
    var proposedText=document.createElement('span'); proposedText.setAttribute('data-i18n-ignore',''); proposedText.textContent=action.params.text.slice(0,100); summary.appendChild(proposedText);
    summary.appendChild(document.createTextNode('”，位置（'+action.params.x+', '+action.params.y+'）。'));
  }
  var actions=document.createElement('div'); actions.style.display='flex'; actions.style.gap='8px';
  var apply=document.createElement('button'); apply.type='button'; apply.textContent='确认并应用';
  var cancel=document.createElement('button'); cancel.type='button'; cancel.textContent='取消';
  var status=document.createElement('span'); status.setAttribute('role','status'); status.style.marginLeft='8px';
  apply.addEventListener('click',function(event){
    if(!event.isTrusted||apply.disabled) return;
    apply.disabled=true; cancel.disabled=true; status.textContent='正在请求确认…';
    var api=window.WebWindows && window.WebWindows.applicationActions;
    if(!api||typeof api.invoke!=='function'){
      status.textContent='Graphics 动作连接尚未就绪。'; apply.disabled=false; cancel.disabled=false; return;
    }
    api.invoke({targetAppId:'com.aryansoft.webwindows.graphics',actionId:action.actionId,params:action.params},{caller:{kind:'first-party'}}).then(function(result){
      status.textContent='已应用到 Graphics（文档版本 '+result.revision+'）。';
      var historyText='已在 Graphics 执行动作，文档版本 '+result.revision+'。'; aiHistory.push({role:'assistant',content:historyText}); trimAIHistory();
    }).catch(function(error){
      status.textContent=error && error.code==='cancelled'?'已取消。':'未执行：'+(error && error.message || '操作失败。');
      apply.disabled=false; cancel.disabled=false;
    });
  });
  cancel.addEventListener('click',function(event){ if(!event.isTrusted) return; apply.disabled=true; cancel.disabled=true; status.textContent='已取消。'; });
  actions.append(apply,cancel,status); bubble.append(title,summary,actions); row.append(tag,bubble); aiBody.appendChild(row); aiBody.scrollTop=aiBody.scrollHeight;
}
if(aiSend) aiSend.onclick=sendAI;
if(aiInput) aiInput.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); sendAI() }});
function sendAI(){

  var v=(aiInput&&aiInput.value||'').trim();
  if(!v || aiRequestInFlight) return;
  if(aiInput) aiInput.value='';
  aiAppend('me', v);

  // 入队历史
  aiHistory.push({ role:'user', content:v });
  trimAIHistory();

  // 发送请求
  var oldTxt = aiSend && aiSend.textContent;
  aiRequestInFlight = true;
  if(aiSend){ aiSend.disabled=true; aiSend.textContent='思考中…'; }
  var payload = {
    model: AI_MODEL,
    messages: [runtimeContextMessage()].concat(aiHistory),
    temperature: 0.6,
    max_completion_tokens: 1200,
    reasoning_effort: 'low',
    stream: false
  };
  var allowGraphicsTools=graphicsIntent(v);
  if(allowGraphicsTools){ payload.tools=graphicsToolDefinitions(); payload.tool_choice='auto'; }
  requestAI(payload, 0).then(function(data){
    var text = extractAIText(data);
    var hasToolCalls=!!(data&&data.choices&&data.choices[0]&&data.choices[0].message&&Array.isArray(data.choices[0].message.tool_calls)&&data.choices[0].message.tool_calls.length);
    if(hasToolCalls&&!allowGraphicsTools) throw new Error('此请求没有启用 Graphics 动作工具。');
    var proposal=allowGraphicsTools?parseGraphicsToolProposal(data):null;
    if(proposal){
      if(text) aiAppend('ai', text);
      aiAppendGraphicsProposal(proposal);
      aiHistory.push({ role:'assistant', content:'已准备一项待用户确认的 Graphics 操作。' });
    }else{
      aiAppend('ai', text);
      aiHistory.push({ role:'assistant', content:text });
    }
    trimAIHistory();
  }).catch(function(err){
    var errorText=err && err.isFriendly
      ? err.message
      : '网络连接暂时不可用，请检查连接后再试。';
    if(window.WebWindowsI18n&&window.WebWindowsI18n.translate) errorText=window.WebWindowsI18n.translate(errorText);
    aiAppend('ai', errorText);
  }).finally(function(){
    aiRequestInFlight = false;
    if(aiSend){ aiSend.disabled=false; aiSend.textContent = oldTxt || '发送'; }
  });
}

// “问道”只在用户主动点击“问桌讯”后调用这里。接口刻意不接受坐标，
// 避免导航页把精确位置或连续移动轨迹带入 AI 对话。
window.WebWindowsDeskTalk = Object.freeze({
  askTravelAdvice: function(context){
    var data = context && typeof context === 'object' ? context : {};
    var clean = function(value, fallback){
      var text = typeof value === 'string' ? value.trim().replace(/[\r\n\t]+/g, ' ') : '';
      return (text || fallback).slice(0, 120);
    };
    var modeNames = { driving:'驾车', transit:'公共交通', walking:'步行', cycling:'骑行' };
    var distance = Number(data.distanceMeters);
    var duration = Number(data.durationSeconds);
    if (!Number.isFinite(distance) || distance < 0 || !Number.isFinite(duration) || duration < 0) return false;
    var costs = data.costs && typeof data.costs === 'object' ? data.costs : {};
    var money = function(value){
      if (value === null || value === undefined || value === '') return '未提供';
      var amount = Number(value);
      if (!Number.isFinite(amount) || amount < 0) return '未提供';
      return clean(costs.currency, 'CNY') + ' ' + amount.toFixed(0);
    };
    var prompt = [
      '请根据以下“问道”路线提供简洁、实用的出行建议。请提示时间安排、安全、天气或换乘注意事项；费用未知时不要猜测。',
      '起点：' + clean(data.start, '当前位置'),
      '终点：' + clean(data.destination, '目的地'),
      '方式：' + (modeNames[data.mode] || '出行'),
      '距离：' + (distance / 1000).toFixed(1) + ' 公里',
      '预计耗时：' + Math.max(1, Math.round(duration / 60)) + ' 分钟',
      '高速/通行费：' + money(costs.toll),
      'IC 卡费用：' + money(costs.icCard),
      '现金费用：' + money(costs.cash),
      data.estimated ? '备注：当前路线或费用含估算，请明确提醒用户复核。' : ''
    ].filter(Boolean).join('\n');
    openPanel('ai');
    if (!aiInput) return false;
    aiInput.value = prompt;
    sendAI();
    return true;
  }
});

/* ===== 模拟来消息 ===== */if(false){

function pushIncoming(){
  var p=people[Math.floor(Math.random()*people.length)];
  if(!currentPeer||currentPeer.id!==p.id){ bumpBadge(); if(!DND){ Overlay.HUD.show('来自「'+p.name+'」的新消息','info') } }
  if(currentPeer&&currentPeer.id===p.id){ appendMsg({from:'peer', body:'（模拟）给你发一条消息'}) }
}
setTimeout(pushIncoming,1800); setInterval(pushIncoming,22000);
setInterval(function(){
  var idx=Math.floor(Math.random()*people.length); var p=people[idx];
  p.status=(Math.random()>.35)?'online':'idle';
  p.last=p.status==='online'?'在线':(Math.floor(Math.random()*15)+1)+' 分钟前';
  renderAll();
  if(currentPeer&&currentPeer.id===p.id){
    if(chatStatus) chatStatus.textContent=p.status==='online'?'在线':'离开';
    if(chat) chat.querySelector('.dot').style.background=statusDot(p.status);
  }
},9000);


}
/* ===== 启动 ===== */
['reco-q','reco-online'].forEach(function(id){ var el=$('#'+id); if(el) el.addEventListener('input',renderReco) });
['friends-q','friends-online'].forEach(function(id){ var el=$('#'+id); if(el) el.addEventListener('input',renderFriends) });
function tickClock(){ var d=new Date(); var clk=$('#clock'); if(clk) clk.textContent=d.toTimeString().slice(0,5) } tickClock(); setInterval(tickClock,1000);

var prof = ensureProfile();
var firstProfile = (prof && prof.me) ? prof.me : null;
var isFirst = !!(prof && prof.first);

bootstrapProfile();   // ← 先与登录状态对齐（会覆盖本地名为登录昵称）
updateMeUI();
renderAll(); 
applyPrefs();
refreshMeId();  // 档案就绪后立即刷新

// 档案准备好再触发一次心跳，避免首包是 guest
if (typeof __hb === 'function') { __hb(); }

if(isFirst){
  var m=$('#profile-modal'); var name=$('#modal-name'); var color=$('#modal-color');
  if(name) name.value = (firstProfile && firstProfile.name) ? firstProfile.name : '';
  if(color) color.style.background = (firstProfile && firstProfile.color) ? firstProfile.color : '#999';
  if(m){ m.style.display='flex'; setTimeout(function(){ if(name) name.focus() }, 50) }
}

// === presence 列表：从 /api/dt_presence_mem.asp?list=1 拉真实在线 ===
function upsertPresence(id, name, ts){
  id = String(id||'').trim(); if(!id) return;
  var nowSec  = Math.floor(Date.now()/1000);
  const tsSec  = (typeof ts === 'number' || typeof ts === 'string')
    ? ((Number(ts) > 1e12) ? Math.floor(Number(ts)/1000) : Number(ts))
    : nowSec;
  const online = (nowSec - tsSec < 60); // 1 分钟内视为在线
  const last   = online ? '在线' : Math.max(1, Math.round((nowSec - tsSec)/60)) + ' 分钟前';

  // 是否已有
  var p = people.find(function(x){ return x.id===id });
  if(!p){
    // 新用户加入列表顶端
    p = { id:id, name:(name||id), color:'#7dd3fc', status: online?'online':'idle', last:last, _ts: tsSec };
    people.unshift(p);
  }else{
    p.name = name || p.name;
    p.status = online ? 'online' : 'idle';
    p.last = last;
  }
}
// 替换 desktalk.js 的 fetchPresenceList
async function fetchPresenceList(){
  try{
    // 1) 防缓存：cache:no-store + 时间戳参数
    var me  = (typeof getProfile === 'function' ? (getProfile()||{}) : {});
    // 带上自己的 ID：服务端会回显 me，且同源会话 Cookie 必须发送（与心跳保持一致）
    var url = '/api/dt_presence_mem.asp?list=1&u=' + encodeURIComponent(me.id || '') + '&_=' + Date.now();
    var r = await fetch(url, {
      credentials: 'include',
      cache: 'no-store'
    });

    var t = await r.text(); var j = null;
    try{ j = JSON.parse(t) }catch(_){ /* 不是 JSON 直接忽略 */ }
    if(!j) return;

    var arr = j.users || j.list || j.online || [];
    var now = Math.floor(Date.now()/1000);

    // 2) 先更新本次返回的用户
    if(Array.isArray(arr)){
       // 只记录权威 presence 列表
        PRESENCE = [];
        // 关键：每次基于服务端 presence 全量重建 people
        people = [];

        arr.forEach(function(it){
            if(typeof it==='string'){ upsertPresence(it, it, now) }
            else{
            // 优先 ts，没有则按 secs 推回去
            var ts = (typeof it.ts==='number' && it.ts>0) ? it.ts
                    : (typeof it.secs==='number' ? (now - it.secs) : now);
            upsertPresence(it.u||it.id||it.name, it.name||(it.u||it.id), ts);
            }
        });
        renderAll();          // 用 presence 渲染“推荐好友”
    }
    // 3) 对 people 做一次“衰减”同步（即便这次没返回，也根据时间把在线 -> 闲置）
    //   online 定义：60 秒内视为在线（与你原逻辑一致）
    var nowSec = now;
    for (var i=0; i<people.length; i++){
      var p = people[i];
      var tsSec = (typeof p._ts === 'number' ? p._ts : nowSec); // upsertPresence 里你可以顺手把 ts 存到 p._ts
      var online = (nowSec - tsSec < 60);
      p.status = online ? 'online' : 'idle';
      p.last   = online ? '在线'  : Math.max(1, Math.round((nowSec - tsSec)/60)) + ' 分钟前';
    }

    migrateLegacyFriendIds();
    renderAll();  // 刷 UI
    if (typeof seedInboxTs === 'function') seedInboxTs();
  }catch(e){}
}

/* 旧版客户端把“昵称”当作好友 ID 存进 localStorage。presence 改用稳定账号 ID 后，
   这些旧键会失配导致“好友”页空白。这里按“旧键 === 当前在线用户的昵称”精确回键，
   仅当该昵称在当前在线列表中唯一时才迁移，避免把两个不同的人合并。 */
function migrateLegacyFriendIds(){
  if(!friendSet || friendSet.size===0 || !people.length) return;
  var byName = new Map();
  people.forEach(function(p){
    var k = String(p.name||'').trim().toLowerCase();
    if(!k) return;
    byName.set(k, byName.has(k) ? null : p);   // 重名 -> null（不迁移）
  });
  var moved = false;
  Array.from(friendSet).forEach(function(oldId){
    if(people.some(function(p){ return p.id===oldId })) return;  // 已经是稳定 ID
    var hit = byName.get(String(oldId).trim().toLowerCase());
    if(hit && hit.id && hit.id!==oldId){ friendSet.delete(oldId); friendSet.add(hit.id); moved = true; }
  });
  if(moved) saveFriends();
}


// 统一把消息里的 UTC -> Date（按浏览器能理解的 ISO）
function msgDate(m){
  if (m && m.ts_iso) {
    const d = new Date(m.ts_iso);       // ISO 含 Z，按 UTC 解析
    if (!isNaN(d)) return d;
  }
  const n = Number(m && m.ts);
  if (!isNaN(n) && n > 0) {
    return new Date(n > 1e12 ? n : n*1000);  // 兼容毫秒/秒
  }
  const m1 = String(m && m.id || "").match(/^(\d{10,13})-/);
  if (m1) {
    const k = Number(m1[1]);
    return new Date(k > 1e12 ? k : k*1000);
  }
  return new Date(0);
}



let fmtLocal;
function updateDeskTalkDateFormatter() {
  const region = window.WebWindowsLocale?.getRegion?.();
  const locale = window.WebWindowsI18n?.getLocale?.() || navigator.language || 'zh-CN';
  fmtLocal = new Intl.DateTimeFormat(locale, {
    timeZone: region?.timeZone,
    year:'numeric', month:'2-digit', day:'2-digit',
    hour:'2-digit', minute:'2-digit', hour12:false
  });
}
updateDeskTalkDateFormatter();
window.addEventListener('webwindows:language-changed', updateDeskTalkDateFormatter);
window.addEventListener('webwindows:region-changed', updateDeskTalkDateFormatter);
const showLocal = d => fmtLocal.format(d).replace(/\//g,'-');

// 渲染（发送回填 & 刷新历史都走同一套）
function renderBubble(msg){
  const d = msgDate(msg);
  bubbleEl.querySelector('.time').textContent = showLocal(d);
}
// 首次拉一次，然后每 15 秒刷新
fetchPresenceList();
setInterval(fetchPresenceList, 15000);

// === 新消息提示：全局状态 ===
var UNREAD = {};           // convId -> 未读数
var TOTAL_UNREAD = 0;
var windowFocused = true;
// 页面焦点与可见性
window.addEventListener('focus',  function(){ windowFocused = true;  stopTitleFlash(); });
window.addEventListener('blur',   function(){ windowFocused = false; });
document.addEventListener('visibilitychange', function(){
  windowFocused = !document.hidden;
  if (windowFocused) stopTitleFlash();
});

// 声音提示（WebAudio，首次需有用户交互）
function playDing(){
  try{
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if(!Ctor) return;
    var ctx = playDing.ctx || (playDing.ctx = new Ctor());
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = 880;
    g.gain.value = 0.0001;
    o.connect(g); g.connect(ctx.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    o.stop(ctx.currentTime + 0.26);
  }catch(e){}
}

// 桌面通知
function maybeAskNotify(){
  try{
    if ('Notification' in window && Notification.permission === 'default'){
      Notification.requestPermission().catch(function(){});
    }
  }catch(e){}
}
function notifyDesktop(title, body){
  try{
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted'){
      var n = new Notification(title, { body: body, tag: 'desktalk', renotify: true });
      setTimeout(function(){ try{ n.close(); }catch(e){} }, 5000);
    }
  }catch(e){}
}

// 标题闪烁
var __titleTimer = null, __titleOrig = document.title;
function startTitleFlash(hint){
  if (__titleTimer) return;
  var flag = false, txt = '【新消息】';
  __titleTimer = setInterval(function(){
    document.title = flag ? (hint || txt) : (__titleOrig || document.title);
    flag = !flag;
  }, 900);
}
function stopTitleFlash(){
  if (__titleTimer){ clearInterval(__titleTimer); __titleTimer = null; document.title = __titleOrig; }
}

// 根据 slug 找显示名（找不到就回退 slug）
function nameBySlug(slug){
  try{
    var p = (people||[]).find(function(x){ return x.id===slug || (typeof slugId==='function' && slugId(x.name)===slug); });
    return p ? p.name : slug;
  }catch(e){ return slug; }
}


// === 未读计数 & 闪烁 ===
var UNREAD = {};        // key: 会话ID（makeConvId），value: 未读条数
var TOTAL_UNREAD = 0;

function setBadge(n){
  // if (!badge) return;
  // if (n > 0) { badge.hidden = false; badge.textContent = String(n); }
  // else { badge.hidden = true; }
}

// 根据 id 找到人（取颜色/名字）
function peerById(id){
  return (people && people.find(function(p){return p.id===id})) || { name: id, color: '#f97316' };
}

// 任务栏闪烁 + 显示来信头像点
function flashTaskbarFor(id, on){
  if (!btnDT) return;
  var p = peerById(id);
  btnDT.classList.toggle('flash', !!on);
  var dot = btnDT.querySelector('.new-icon');
  if (on) {
    if (!dot) { dot = document.createElement('span'); dot.className = 'new-icon'; btnDT.appendChild(dot); }
    dot.style.background = p.color || '#f97316';
  } else {
    if (dot) dot.remove();
  }
}

// 列表头像闪烁（虚拟列表在屏外的不影响；渲染时会自动对齐）
function flashListAvatar(id, on){
  $$('.row[data-pid="'+id+'"] .av').forEach(function(el){
    el.classList.toggle('blink', !!on);
  });
}


// 清除某人的未读 + 如有需要关闭闪烁
function clearUnreadFor(id){
  var cid = makeConvId(API_ME || slugId(meName()), id);
    if (UNREAD[cid]) { delete UNREAD[cid]; }
    flashListAvatar(id, false);
}
// === 我自己的 slug（用于拼会话ID） ===
var ME_SLUG = meSlug();

// === 每个会话的“已看到的最后时间戳” ===
var CONV_TS = {};      // key: convId -> last seen ts (秒)
var inboxTimer = null;

// —— 单个好友：初始化“已看到”的基线（不触发未读）——
async function seedInboxOne(pid){
  try{
    var convId = makeConvId(ME_SLUG, slugId(pid));
    const r = await fetch(urlGet(convId, 0, 1), { credentials:'include' });
    const j = await r.json();
    var last = 0;
    if (j && j.ok && Array.isArray(j.messages) && j.messages.length){
      var m = j.messages[j.messages.length-1];
      last = Number(m.ts || 0) || (m.id && parseInt(String(m.id).split('-')[0],10)) || 0;
    }
    CONV_TS[convId] = last;
  }catch(e){}
}

// —— 首次：为所有现有好友打基线 —— 
async function seedInboxTs(){
  var ids = Array.from(new Set([...(friendSet||[]), ...((people||[]).map(p=>p.id))]));
  await Promise.all(ids.map(seedInboxOne));
}

// —— 后台轮询一个好友：检查新消息（> CONV_TS）——
async function pollOne(pid){
  // 正在聊天的这位，不在后台轮询，避免重复
  if (currentPeer && currentPeer.id === pid) return;

  var convId = makeConvId(ME_SLUG, slugId(pid));
  var since  = CONV_TS[convId] || 0;

  try{
    const r = await fetch(urlGet(convId, since, 5), { credentials:'include' });
    const j = await r.json();
    if (j && j.ok && Array.isArray(j.messages) && j.messages.length){
      for (var i=0;i<j.messages.length;i++){
        var m = j.messages[i];
        var ts = Number(m.ts || 0) || 0;
        if (ts > (CONV_TS[convId] || 0)) CONV_TS[convId] = ts;
        // 来自“对方”的消息才算未读
        if (slugId(m.from) !== ME_SLUG){
          // 这里传原始 pid（中文也可），内部会归一化
          markPeerUnread(pid);
        }
      }
    }
  }catch(e){}
}

// —— 每次 tick 轮询所有好友（可按需节流/分批）——
function inboxTick(){
  var ids = [...new Set([...(friendSet||[]), ...((people||[]).map(p => p.id))])];
  // 例：最多并发轮询前 10 个，避免过多并发
  ids.slice(0, 10).forEach(pollOne);
}

// —— 启动后台收件箱轮询 —— 
function startInboxWatch(){
  if (inboxTimer) { clearInterval(inboxTimer); inboxTimer = null; }
  ME_SLUG = slugId(meName());
  ME_SLUG = meSlug();
  seedInboxTs().then(function(){
    scheduleInbox(); // 每 4 秒扫描一次
  });
}

startInboxWatch();
var __islandTimer = null;
function showIsland(peer, text){
  try{
    var box = document.getElementById('ww-island');
    if(!box){ return; }
    var mini = box.querySelector('.mini');
    var txt  = box.querySelector('.txt');
    if(mini) mini.style.background = (peer && peer.color) || '#93c5fd';
    if(txt)  txt.textContent = (peer ? (peer.name + '：') : '') + String(text || '').slice(0, 80);
    box.classList.add('show');
    box.style.display = 'flex';
    clearTimeout(__islandTimer);
    __islandTimer = setTimeout(function(){
      box.classList.remove('show');
      box.style.display = 'none';
    }, 2600);

    // 点击灵动岛跳到会话
    box.onclick = function(){
      clearTimeout(__islandTimer);
      box.classList.remove('show');
      box.style.display = 'none';
      if(peer){
        // 如果当前 people 里有这个人，打开聊天
        var p = people.find(function(x){ return x.id === peer.id }) || peer;
        openChat(p);
      }
    };
  }catch(_){}
}
// === Emoji 选择器（系统原生 Emoji） ===
(function addEmojiPicker(){
  if (!chat) return;
  const inputRow = chat.querySelector('.input');
  if (!inputRow || document.getElementById('chat-emoji-btn')) return;

  // 1) 按钮
  const emojiBtn = document.createElement('button');
  emojiBtn.id = 'chat-emoji-btn';
  emojiBtn.type = 'button';
  emojiBtn.className = 'icon-btn';
  emojiBtn.title = '表情';
  emojiBtn.textContent = '😊';         // 用系统表情
  inputRow.insertBefore(emojiBtn, inputRow.firstChild);

  // 2) 面板
  const panel = document.createElement('div');
  panel.id = 'emoji-panel';
  panel.className = 'emoji-panel';
  panel.setAttribute('role','menu');
  panel.setAttribute('aria-label','选择表情');
  inputRow.appendChild(panel);

  // 常用表情（可随时扩充）
  const EMOJIS = "😀 😃 😄 😁 😆 😅 😂 🙂 😉 😊 😇 🥰 😍 🤩 😘 😋 😛 😜 🤪 🤗 🤔 🙃 😌 😴 😒 😔 😕 😟 😢 😭 😤 😮 😯 😲 😳 🤯 😬 😱 😇 😎 👍 👎 ✌ ✋ 👏 🙏 ❤️ 🧡 💛 💚 💙 💜 🤍 🤎 🖤".split(/\s+/);

  // 渲染格子
  EMOJIS.forEach(ch => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'emoji-item';
    b.textContent = ch;
    b.addEventListener('click', () => {
      insertAtCursor(chatInput, ch);
      panel.classList.remove('show');
      chatInput.focus();
    });
    panel.appendChild(b);
  });

  const customEmojiBtn=document.createElement('button');customEmojiBtn.type='button';customEmojiBtn.className='emoji-item';customEmojiBtn.textContent='☁️ 自定义';customEmojiBtn.title='从 WebWindows 云资料选择 PNG 表情';
  customEmojiBtn.addEventListener('click',function(){panel.classList.remove('show');attempt('自定义表情',sendCustomCloudEmoji);});panel.appendChild(customEmojiBtn);

  // 定位 & 开关
  function togglePanel(e){
    e.stopPropagation();
    panel.classList.toggle('show');
    if (panel.classList.contains('show')){
      const r = emojiBtn.getBoundingClientRect();
      panel.style.left = Math.max(8, window.WebWindowsCoordinates.relativeRect(emojiBtn, inputRow).left) + 'px';
      panel.style.bottom = (inputRow.offsetHeight + 12) + 'px';
    }
  }
  emojiBtn.addEventListener('click', togglePanel);

  // 关闭逻辑：点外面 / Esc
  document.addEventListener('click', (e)=>{
    if (!panel.classList.contains('show')) return;
    if (!panel.contains(e.target) && e.target !== emojiBtn){
      panel.classList.remove('show');
    }
  }, true);
  chatInput.addEventListener('keydown', (e)=>{ if(e.key==='Escape') panel.classList.remove('show') });

  // 光标插入
  function insertAtCursor(el, text){
    if (!el) return;
    const start = el.selectionStart || 0;
    const end   = el.selectionEnd   || 0;
    const before = el.value.slice(0, start);
    const after  = el.value.slice(end);
    el.value = before + text + after;
    const pos = start + text.length;
    el.setSelectionRange(pos, pos);
    // 触发 input 事件，让你的发送/字数等逻辑能感知变更
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
})();
// === 统一调度（追加在文件末尾即可） ===
pollTimer = null;         // 会话轮询（fetchNew）
inboxTimer = null;        // 收件箱轻轮询（inboxTick）
const INBOX_FAST = 8000;      // 打开聊天窗时
const INBOX_SLOW = 15000;     // 关闭聊天窗/页面后台时
let inboxDelay = INBOX_SLOW;

function scheduleInbox(next){
  if (inboxTimer) clearTimeout(inboxTimer);
  inboxTimer = setTimeout(inboxTick, next ?? inboxDelay);
}

function setInboxActive(active){
  inboxDelay = active ? INBOX_FAST : INBOX_SLOW;
  scheduleInbox();
}

// 覆盖原有 start/stop（重定义：放在末尾会覆盖前面的同名函数）
function startPolling(){
  stopPolling();
  pollTimer = setInterval(fetchNew, 2500);  // 打开聊天窗时才轮询会话
  setInboxActive(true);                     // 收件箱加速
}
function stopPolling(){
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
  setInboxActive(false);                    // 收件箱降速
}

// 页面可见性自适应（省电）
document.addEventListener('visibilitychange', ()=>{
  const active = !document.hidden && !!document.querySelector('#chat.show');
  setInboxActive(active);
});


document.addEventListener('DOMContentLoaded', function(){
  if (document.getElementById('chat')) {
    DT_makeChatDrag();   // 恢复历史位置或居中，并绑定拖动
  }
});
function openSettingsSheet(){
  const sheet = document.getElementById("settings-sheet");
  sheet.style.display = "block";
  requestAnimationFrame(() => {
    sheet.style.transform = "translateY(0)";
  });
}

function closeSettingsSheet(){
  const sheet = document.getElementById("settings-sheet");
  sheet.style.transform = "translateY(100%)";
  setTimeout(() => sheet.style.display = "none", 300);
}
/* ===== 讯筒 =====
 * 邮件收发由站内的“讯址中心”完成；浏览器仅保留界面状态和本地草稿/废纸篓状态，
 * 不保存邮箱授权码。
 */
(function initDeskTalkMailbox(){
  var root = document.getElementById('tab-mailbox');
  if (!root) return;

  var STORE_KEY = 'webwindows.desktalk.mailbox.v1';
  var ADDRESS_STORE_KEY = 'webwindows.desktalk.addresses.v1';
  var buttons = root.querySelectorAll('.tab-btn');
  var contents = root.querySelectorAll('.tab-content');
  var currentFolder = 'manage';
  var lastListFolder = 'inbox';
  var remoteAccounts = [];
  var remoteAccountRequestedAt = 0;
  var remoteAccountRequest = null;
  var remoteFolderRequestedAt = {};
  var remoteFolderRequests = {};
  var MAILBOX_REFRESH_COOLDOWN = 60000;
  var MAIL_CENTER_API = '/mail-center/Api.ashx';
  function mailCenter(action, data){
    if(!isWebWindowsAuthenticated()) return Promise.reject(new Error('请先登录 WebWindows。'));
    data = data || {}; data.action = action;
    return fetch(MAIL_CENTER_API, { method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/x-www-form-urlencoded','X-WebWindows-Mail-Center':'1'}, body:new URLSearchParams(data).toString() })
      .then(function(response){ return response.json().then(function(json){ if(!response.ok || !json.ok) throw new Error(json.error || '讯址中心请求失败'); return json; }); });
  }
  function mailboxConnectionErrorText(code){
    var messages={
      'login required':'请先登录 WebWindows。',
      invalid_mailbox:'邮箱地址格式不正确，请检查后重试。',
      invalid_credential:'请输入邮箱密码或客户端授权码。',
      provider_not_supported:'暂时无法自动识别此邮箱服务商；可展开高级设置，或稍后再试。',
      invalid_server_settings:'高级设置中的邮箱连接信息无效。',
      receive_auth_failed:'邮箱服务拒绝了登录信息。请核对邮箱密码或客户端授权码，并确认邮箱允许邮件客户端登录。',
      send_auth_failed:'收信连接正常，但邮箱未允许发信。请检查邮箱授权信息或发信权限。',
      receive_unavailable:'暂时无法连接邮箱收件服务，请稍后重试。',
      send_unavailable:'收信连接正常，但暂时无法连接邮箱发信服务。',
      receive_failed:'暂时无法连接邮箱收件服务，请稍后重试。',
      send_failed:'暂时无法连接邮箱发信服务，请稍后重试。'
    };
    return messages[code]||'暂时未能连接邮箱。请核对邮箱密码或客户端授权码；若仍失败，请检查邮箱是否允许邮件客户端登录。';
  }

  function getMessages(){
    try {
      var stored = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(stored) ? stored : [];
    } catch (_) { return []; }
  }
  function saveMessages(messages){ localStorage.setItem(STORE_KEY, JSON.stringify(messages)); }
  function getAddresses(){
    try {
      var stored = JSON.parse(localStorage.getItem(ADDRESS_STORE_KEY) || '[]');
      return Array.isArray(stored) ? stored : [];
    } catch (_) { return []; }
  }
  function saveAddresses(addresses){ localStorage.setItem(ADDRESS_STORE_KEY, JSON.stringify(addresses)); }
  function mailboxIdentity(){
    var profile = (typeof getProfile === 'function' && getProfile()) || {};
    return profile.name || profile.nickname || profile.username || '我';
  }
  function makeId(){ return 'mail-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8); }
  function initialMessages(){ return getMessages(); }
  function formatTime(value){
    var date = new Date(value);
    if (isNaN(date.getTime())) return '';
    var now = new Date();
    if (date.toDateString() === now.toDateString()) {
      return String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
    }
    return (date.getMonth() + 1) + '/' + date.getDate();
  }
  function setText(element, value){ element.textContent = value || ''; return element; }
  function makeListItem(message, folder){
    var row = document.createElement('button');
    row.type = 'button'; row.className = 'mailbox-message'; row.dataset.mailId = message.id;
    row.style.cssText = 'width:100%;text-align:left;padding:8px 2px;border:0;border-bottom:1px solid #eee;background:' +
      (message.read || folder === 'sent' ? '#fff' : '#f0f8ff') + ';font:inherit;';
    row.dataset.wwCursor = 'link';
    var title = document.createElement('div');
    title.style.cssText = 'display:flex;gap:8px;justify-content:space-between;font-weight:' + (message.read || folder === 'sent' ? '400' : '700') + ';';
    setText(title.appendChild(document.createElement('span')), folder === 'sent' ? '至 ' + message.to : message.from);
    var time = document.createElement('span'); time.style.cssText = 'font-size:12px;color:#888;font-weight:400;'; setText(time, formatTime(message.createdAt)); title.appendChild(time);
    var subject = document.createElement('div'); subject.style.cssText = 'font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px;'; setText(subject, message.subject || '（无主题）');
    row.appendChild(title); row.appendChild(subject);
    return row;
  }
  function emptyState(text){
    var element = document.createElement('p'); element.style.cssText = 'color:#667085;font-size:13px;margin:10px 0;'; setText(element, text); return element;
  }
  function renderList(folder, containerId, emptyText){
    var container = document.getElementById(containerId); if (!container) return;
    container.textContent = '';
    var messages = initialMessages().filter(function(message){ return message.folder === folder; })
      .sort(function(a, b){ return new Date(b.createdAt) - new Date(a.createdAt); });
    if (!messages.length) { container.appendChild(emptyState(emptyText)); return; }
    messages.forEach(function(message){ container.appendChild(makeListItem(message, folder)); });
  }
  function renderSummary(){
    var target = document.getElementById('mailbox-summary'); if (!target) return;
    var messages = initialMessages();
    var inbox = messages.filter(function(m){ return m.folder === 'inbox'; });
    var unread = inbox.filter(function(m){ return !m.read; }).length;
    var sent = messages.filter(function(m){ return m.folder === 'sent'; }).length;
    target.textContent = '';
    [['收件', inbox.length + ' 封' + (unread ? '，' + unread + ' 封未读' : '')], ['已发送', sent + ' 封'], ['废纸篓', messages.filter(function(m){ return m.folder === 'trash'; }).length + ' 封']]
      .forEach(function(pair){ var line = document.createElement('p'); line.style.margin = '6px 0'; setText(line, pair[0] + '：' + pair[1]); target.appendChild(line); });
  }
  function renderAddresses(){
    var list = document.getElementById('mailbox-address-list'); if (!list) return;
    var addresses = getAddresses(); list.textContent = '';
    if (!addresses.length) { list.appendChild(emptyState('尚未添加讯址。添加后可设为默认发件讯址。')); }
    addresses.forEach(function(address){
      var row = document.createElement('div'); row.style.cssText = 'padding:7px 0;border-bottom:1px solid #eee;';
      var name = document.createElement('div'); name.style.fontWeight = '600'; setText(name, address.name || address.address); row.appendChild(name);
      var value = document.createElement('div'); value.style.cssText = 'font-size:12px;color:#667085;margin-top:2px;'; setText(value, address.address + (address.isDefault ? ' · 默认讯址' : ' · 尚未连接')); row.appendChild(value);
      var controls = document.createElement('div'); controls.style.cssText = 'display:flex;gap:8px;margin-top:5px;';
      if (!address.isDefault) { var setDefault = document.createElement('button'); setDefault.type = 'button'; setDefault.dataset.addressAction = 'default'; setDefault.dataset.addressId = address.id; setText(setDefault, '设为默认'); controls.appendChild(setDefault); }
      var remove = document.createElement('button'); remove.type = 'button'; remove.dataset.addressAction = 'remove'; remove.dataset.addressId = address.id; setText(remove, '移除'); controls.appendChild(remove); row.appendChild(controls); list.appendChild(row);
    });
    var center = document.getElementById('mailbox-center-status');
    if (center) setText(center, addresses.length ? '已添加 ' + addresses.length + ' 个邮箱。' : '尚未配置邮箱。添加并连接后即可收信和发信。');
  }
  function checkMailCenter(){
    var center = document.getElementById('mailbox-center-status');
    if (!center || center.dataset.checked === 'true') return;
    if(!isWebWindowsAuthenticated()) { setText(center, '登录后可检查邮件中心连接状态。'); return; }
    center.dataset.checked = 'true';
    fetch(MAIL_CENTER_API + '?action=health', { credentials: 'same-origin' })
      .then(function(response){ if (!response.ok) throw new Error('status unavailable'); return response.json(); })
      .then(function(status){
        if (status.ok && status.configured) setText(center, '邮箱服务已就绪，可以添加并管理邮箱。');
        else if (status.ok) setText(center, '邮箱服务尚未完成设置，请联系管理员。');
        else setText(center, '邮箱服务正在启动，请稍后重试。');
      })
      .catch(function(){ setText(center, '邮箱服务暂不可用，请稍后重试或联系管理员。'); });
  }
  function render(){
    renderSummary();
    renderList('inbox', 'mailbox-inbox-list', '邮筒目前没有信件。');
    renderList('sent', 'mailbox-sent-list', '还没有邮送记录。');
    renderList('trash', 'mailbox-trash-list', '废纸篓是空的。');
    renderAddresses();
  }
  function loadRemoteAccounts(force){
    if(!isWebWindowsAuthenticated()) return Promise.resolve([]);
    var now=Date.now();
    if(!force && remoteAccountRequest) return remoteAccountRequest;
    if(!force && remoteAccountRequestedAt && now-remoteAccountRequestedAt<MAILBOX_REFRESH_COOLDOWN) return Promise.resolve(remoteAccounts);
    remoteAccountRequestedAt=now;
    remoteAccountRequest=mailCenter('accounts').then(function(data){
      remoteAccounts = data.accounts || [];
      var local = getAddresses().filter(function(x){return !!x.remote;});
      remoteAccounts.forEach(function(a){
        var known=local.filter(function(x){return x.address===a.address;})[0];
        if(known) { known.id=a.id; known.name=a.name; known.provider=a.provider; known.remote=true; }
        else local.push({id:a.id,name:a.name,address:a.address,provider:a.provider,remote:true,isDefault:!local.length});
      });
      saveAddresses(local); renderAddresses(); return remoteAccounts;
    }).catch(function(){ return []; }).finally(function(){ remoteAccountRequest=null; });
    return remoteAccountRequest;
  }
  function selectedRemoteAccount(){
    var preferred=getAddresses().filter(function(a){return a.isDefault;})[0];
    if(preferred) {
      var matching=remoteAccounts.filter(function(a){return a.id===preferred.id || a.address===preferred.address;})[0];
      if(matching) return matching;
    }
    return remoteAccounts[0] || null;
  }
  function loadRemoteFolder(folder, force){
    if(!remoteAccounts.length) {
      return loadRemoteAccounts(force).then(function(accounts){
        if(accounts && accounts.length) return loadRemoteFolder(folder, force);
        var emptyId=folder==='sent'?'mailbox-sent-list':folder==='trash'?'mailbox-trash-list':'mailbox-inbox-list';
        var emptyTarget=document.getElementById(emptyId);
        if(emptyTarget) emptyTarget.textContent='请先以正式 WebWindows 账号登录，并在讯址设置中添加讯址。';
      });
    }
    var account=selectedRemoteAccount();
    if(!account) return;
    var cacheKey=account.id+':'+folder, now=Date.now();
    if(!force && remoteFolderRequests[cacheKey]) return remoteFolderRequests[cacheKey];
    if(!force && remoteFolderRequestedAt[cacheKey] && now-remoteFolderRequestedAt[cacheKey]<MAILBOX_REFRESH_COOLDOWN) return Promise.resolve();
    remoteFolderRequestedAt[cacheKey]=now;
    var containerId=folder==='sent'?'mailbox-sent-list':folder==='trash'?'mailbox-trash-list':'mailbox-inbox-list';
    var target=document.getElementById(containerId); if(target) target.textContent='正在从讯址中心读取…';
    remoteFolderRequests[cacheKey]=mailCenter('folder',{accountId:account.id,folder:folder}).then(function(data){
      var messages=(data.messages||[]).map(function(m){return {id:'remote:'+account.id+':'+folder+':'+m.uid,remote:true,accountId:account.id,remoteId:m.uid,uid:m.uid,folder:folder,from:m.from,to:m.to,subject:m.subject,createdAt:m.date,read:!!m.read};});
      var local=getMessages().filter(function(m){return !m.remote || m.folder!==folder;}).concat(messages); saveMessages(local); renderList(folder,containerId,folder==='sent'?'还没有邮送记录。':folder==='trash'?'废纸篓是空的。':'邮筒目前没有信件。'); renderSummary();
    }).catch(function(error){ if(target) target.textContent='读取失败：'+error.message; }).finally(function(){ delete remoteFolderRequests[cacheKey]; });
    return remoteFolderRequests[cacheKey];
  }
  function showTab(target){
    currentFolder = target;
    if (target !== 'detail') lastListFolder = target;
    contents.forEach(function(content){ content.style.display = content.getAttribute('data-content') === target ? 'block' : 'none'; });
    buttons.forEach(function(button){ button.style.background = button.getAttribute('data-tab') === target ? '#d0ebff' : '#f0f8ff'; });
    render();
    if(target === 'inbox' || target === 'sent' || target === 'trash') loadRemoteFolder(target);
  }
  function showDetail(id){
    var messages = initialMessages();
    var message = messages.filter(function(item){ return item.id === id; })[0];
    if (!message) return;
    if (message.remote) {
      var detailTarget = document.getElementById('mailbox-detail'); detailTarget.textContent='正在读取邮件…'; showTab('detail');
      mailCenter('message',{accountId:message.accountId,uid:message.remoteId,folder:message.folder}).then(function(data){ detailTarget.textContent=''; [['主题',data.subject],['寄件人',data.from],['时间',new Date(data.date).toLocaleString()]].forEach(function(p){var line=document.createElement('p');line.textContent=p[0]+'：'+p[1];detailTarget.appendChild(line);});var body=document.createElement('div');body.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;';if(data.body)body.textContent=data.body;else if(data.html&&window.DOMPurify)body.innerHTML=DOMPurify.sanitize(data.html,{USE_PROFILES:{html:true},FORBID_TAGS:['img','iframe','video','audio','form']});else body.textContent='（无正文）';detailTarget.appendChild(body);var actions=document.createElement('div');actions.style.cssText='display:flex;gap:8px;margin-top:14px;';var button=document.createElement('button');button.type='button';button.dataset.mailAction=message.folder==='trash'?'restore':'trash';button.dataset.mailId=message.id;setText(button,message.folder==='trash'?'恢复':'移至废纸篓');actions.appendChild(button);detailTarget.appendChild(actions);message.read=true; saveMessages(messages); return mailCenter('mark-read',{accountId:message.accountId,uid:message.uid,folder:message.folder}); }).catch(function(e){detailTarget.textContent='读取失败：'+e.message;}); return;
    }
    if (message.folder === 'inbox' && !message.read) { message.read = true; saveMessages(messages); }
    var target = document.getElementById('mailbox-detail'); if (!target) return;
    target.textContent = '';
    [['主题', message.subject || '（无主题）'], [message.folder === 'sent' ? '收件人' : '寄件人', message.folder === 'sent' ? message.to : message.from], ['时间', new Date(message.createdAt).toLocaleString()]]
      .forEach(function(pair){ var line = document.createElement('p'); line.style.margin = '7px 0'; var strong = document.createElement('strong'); setText(strong, pair[0] + '：'); line.appendChild(strong); line.appendChild(document.createTextNode(pair[1] || '')); target.appendChild(line); });
    var body = document.createElement('div'); body.style.cssText = 'white-space:pre-wrap;border-top:1px solid #eee;margin-top:10px;padding-top:10px;line-height:1.55;'; setText(body, message.body || '（无正文）'); target.appendChild(body);
    var actions = document.createElement('div'); actions.style.cssText = 'display:flex;gap:8px;margin-top:14px;';
    if (message.folder === 'trash') {
      var restore = document.createElement('button'); restore.type = 'button'; restore.dataset.mailAction = 'restore'; restore.dataset.mailId = message.id; setText(restore, '恢复'); actions.appendChild(restore);
    } else {
      var remove = document.createElement('button'); remove.type = 'button'; remove.dataset.mailAction = 'trash'; remove.dataset.mailId = message.id; setText(remove, '移至废纸篓'); actions.appendChild(remove);
    }
    target.appendChild(actions);
    showTab('detail');
  }
  function moveMessage(id, folder){
    var messages = initialMessages();
    var message = messages.filter(function(item){ return item.id === id; })[0];
    if (!message) return;
    if (message.remote) {
      var targetFolder=folder==='trash'?'trash':'inbox';
      mailCenter('move',{accountId:message.accountId,uid:message.uid,fromFolder:message.folder,toFolder:targetFolder}).then(function(){ message.folder=targetFolder; saveMessages(messages); render(); showTab(targetFolder); }).catch(function(error){ var target=document.getElementById('mailbox-detail'); if(target) target.textContent='移动失败：'+error.message; });
      return;
    }
    if (folder === 'trash') { message.previousFolder = message.folder; message.folder = 'trash'; }
    else { message.folder = message.previousFolder || 'inbox'; delete message.previousFolder; }
    saveMessages(messages); render(); showTab(folder === 'trash' ? 'trash' : message.folder);
  }

  buttons.forEach(function(button){ button.addEventListener('click', function(){ showTab(button.getAttribute('data-tab')); }); });
  root.addEventListener('click', function(event){
    var addressAction = event.target.closest('[data-address-action]');
    if (addressAction) {
      var addresses = getAddresses();
      if (addressAction.dataset.addressAction === 'default') { addresses.forEach(function(item){ item.isDefault = item.id === addressAction.dataset.addressId; }); saveAddresses(addresses); render(); return; }
      var selectedAddress=addresses.filter(function(item){return item.id===addressAction.dataset.addressId;})[0];
      if(selectedAddress&&!selectedAddress.remote){addresses=addresses.filter(function(item){return item.id!==selectedAddress.id;});saveAddresses(addresses);render();return;}
      mailCenter('account-delete',{accountId:addressAction.dataset.addressId}).then(function(){ addresses=addresses.filter(function(item){ return item.id !== addressAction.dataset.addressId; }); saveAddresses(addresses); remoteAccounts=remoteAccounts.filter(function(item){return item.id!==addressAction.dataset.addressId;}); render(); }).catch(function(error){ var status=document.getElementById('mailbox-address-status'); if(status){status.style.color='#b42318';setText(status,'移除失败：'+error.message);} }); return;
    }
    var refresh = event.target.closest('[data-mail-refresh]');
    if (refresh) { loadRemoteFolder(refresh.dataset.mailRefresh, true); return; }
    var action = event.target.closest('[data-mail-action]');
    if (action) { moveMessage(action.dataset.mailId, action.dataset.mailAction === 'restore' ? 'restore' : 'trash'); return; }
    var row = event.target.closest('[data-mail-id]'); if (row) showDetail(row.dataset.mailId);
  });
  var back = document.getElementById('mailbox-back'); if (back) back.addEventListener('click', function(){ showTab(lastListFolder); });
  var form = document.getElementById('mailbox-compose-form');
  if (form) form.addEventListener('submit', function(event){
    event.preventDefault();
    var to = document.getElementById('mailbox-to').value.trim();
    var subject = document.getElementById('mailbox-subject').value.trim();
    var body = document.getElementById('mailbox-body').value.trim();
    var status = document.getElementById('mailbox-compose-status');
    if (!to || !body) { status.style.color = '#b42318'; setText(status, '请填写收件人和正文。'); return; }
    var account=selectedRemoteAccount();
    if(!account){ status.style.color='#b42318'; setText(status,'请先在讯址设置中添加并保存讯址。'); return; }
    status.style.color='#667085'; setText(status,'正在发送邮件…');
    mailCenter('send',{accountId:account.id,to:to,subject:subject,body:body}).then(function(){form.reset();status.style.color='#067647';setText(status,'邮件已发送。');remoteFolderRequestedAt[account.id+':sent']=0;loadRemoteFolder('sent',true);render(); }).catch(function(error){status.style.color='#b42318';setText(status,'邮件未能发送。'+mailboxConnectionErrorText(error.message));});
  });
  var addressForm = document.getElementById('mailbox-address-form');
  var customServerConfig=document.getElementById('mailbox-custom-server-config');
  var mailboxAddressInput=document.getElementById('mailbox-address-value');
  var mailboxAddressHint=document.getElementById('mailbox-address-hint');
  var manualServerEdited=false;
  function detectMailboxPreset(address){
    var domain=(address.split('@').pop()||'').trim().toLowerCase();
    var presets={
      'qq.com':{name:'QQ 邮箱',imapHost:'imap.qq.com',smtpHost:'smtp.qq.com',smtpPort:'465',smtpSecurity:'ssl'},
      'gmail.com':{name:'Gmail',imapHost:'imap.gmail.com',smtpHost:'smtp.gmail.com',smtpPort:'465',smtpSecurity:'ssl'},
      'googlemail.com':{name:'Gmail',imapHost:'imap.gmail.com',smtpHost:'smtp.gmail.com',smtpPort:'465',smtpSecurity:'ssl'},
      '163.com':{name:'163 邮箱',imapHost:'imap.163.com',smtpHost:'smtp.163.com',smtpPort:'465',smtpSecurity:'ssl'},
      '126.com':{name:'126 邮箱',imapHost:'imap.126.com',smtpHost:'smtp.126.com',smtpPort:'465',smtpSecurity:'ssl'},
      'yeah.net':{name:'Yeah 邮箱',imapHost:'imap.yeah.net',smtpHost:'smtp.yeah.net',smtpPort:'465',smtpSecurity:'ssl'},
      'outlook.com':{name:'Outlook 邮箱',imapHost:'outlook.office365.com',smtpHost:'smtp-mail.outlook.com',smtpPort:'587',smtpSecurity:'starttls'},
      'hotmail.com':{name:'Outlook 邮箱',imapHost:'outlook.office365.com',smtpHost:'smtp-mail.outlook.com',smtpPort:'587',smtpSecurity:'starttls'},
      'live.com':{name:'Outlook 邮箱',imapHost:'outlook.office365.com',smtpHost:'smtp-mail.outlook.com',smtpPort:'587',smtpSecurity:'starttls'},
      'yahoo.com':{name:'Yahoo 邮箱',imapHost:'imap.mail.yahoo.com',smtpHost:'smtp.mail.yahoo.com',smtpPort:'465',smtpSecurity:'ssl'},
      'icloud.com':{name:'iCloud 邮箱',imapHost:'imap.mail.me.com',smtpHost:'smtp.mail.me.com',smtpPort:'587',smtpSecurity:'starttls'},
      'zoho.com':{name:'Zoho 邮箱',imapHost:'imap.zoho.com',smtpHost:'smtp.zoho.com',smtpPort:'465',smtpSecurity:'ssl'}
    };
    if(presets[domain]) return presets[domain];
    if(domain && /^[a-z0-9.-]+$/.test(domain)) return {name:'此邮箱服务商',imapHost:'imap.'+domain,smtpHost:'smtp.'+domain,smtpPort:'465',smtpSecurity:'ssl'};
    return null;
  }
  function updateMailboxHint(){
    if(!mailboxAddressHint||!mailboxAddressInput) return;
    var preset=detectMailboxPreset(mailboxAddressInput.value.trim());
    mailboxAddressHint.textContent=preset
      ? '已识别为 '+preset.name+'；讯筒会自动配置连接。若服务商要求，请填写邮箱客户端授权码。'
      : '输入邮箱后，讯筒会自动识别服务商。部分邮箱需要先在邮箱安全设置中允许邮件客户端登录。';
  }
  function fillManualServerPreset(){
    if(manualServerEdited) return;
    var preset=detectMailboxPreset(mailboxAddressInput?mailboxAddressInput.value.trim():'');
    if(!preset) return;
    document.getElementById('mailbox-imap-host').value=preset.imapHost;
    document.getElementById('mailbox-imap-port').value='993';
    document.getElementById('mailbox-imap-security').value='ssl';
    document.getElementById('mailbox-smtp-host').value=preset.smtpHost;
    document.getElementById('mailbox-smtp-port').value=preset.smtpPort;
    document.getElementById('mailbox-smtp-security').value=preset.smtpSecurity;
  }
  ['mailbox-imap-host','mailbox-imap-port','mailbox-imap-security','mailbox-smtp-host','mailbox-smtp-port','mailbox-smtp-security'].forEach(function(id){var field=document.getElementById(id);if(field)field.addEventListener('input',function(){manualServerEdited=true;});});
  if(mailboxAddressInput) mailboxAddressInput.addEventListener('input',function(){updateMailboxHint();fillManualServerPreset();});
  if(customServerConfig) customServerConfig.addEventListener('toggle',function(){if(customServerConfig.open) fillManualServerPreset();});
  updateMailboxHint();
  fillManualServerPreset();
  if (addressForm) addressForm.addEventListener('submit', function(event){
    event.preventDefault();
    var name = document.getElementById('mailbox-address-name').value.trim();
    var address = document.getElementById('mailbox-address-value').value.trim().toLowerCase();
    var manualSettings=!!(customServerConfig&&customServerConfig.open);
    var provider=manualSettings?'custom':'auto';
    var password = document.getElementById('mailbox-address-password').value;
    var status = document.getElementById('mailbox-address-status');
    var saved = false;
    var connectionVerified = false;
    if (!address || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) { status.style.color = '#b42318'; setText(status, '请输入有效的邮箱地址。'); return; }
    if (!password) { status.style.color = '#b42318'; setText(status, '请输入邮箱密码或客户端授权码。'); return; }
    var payload={provider:provider,displayName:name||address,email:address,appPassword:password};
    if(manualSettings){
      var imapHost=document.getElementById('mailbox-imap-host').value.trim(), imapPort=document.getElementById('mailbox-imap-port').value || '993', imapSecurity=document.getElementById('mailbox-imap-security').value;
      var smtpHost=document.getElementById('mailbox-smtp-host').value.trim(), smtpPort=document.getElementById('mailbox-smtp-port').value || '465', smtpSecurity=document.getElementById('mailbox-smtp-security').value;
      var hostPattern=/^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;
      var imapPortNumber=Number(imapPort),smtpPortNumber=Number(smtpPort);
      if(!hostPattern.test(imapHost)||!hostPattern.test(smtpHost)){status.style.color='#b42318';setText(status,'高级设置中的邮箱服务地址无效。');return;}
      if(!Number.isInteger(imapPortNumber)||imapPortNumber<1||imapPortNumber>65535||!Number.isInteger(smtpPortNumber)||smtpPortNumber<1||smtpPortNumber>65535){status.style.color='#b42318';setText(status,'高级设置中的端口号无效。');return;}
      payload.imapHost=imapHost;payload.imapPort=String(imapPortNumber);payload.imapSecurity=imapSecurity;
      payload.smtpHost=smtpHost;payload.smtpPort=String(smtpPortNumber);payload.smtpSecurity=smtpSecurity;
    }
    var submitButton=addressForm.querySelector('button[type="submit"]');
    if(submitButton){submitButton.disabled=true;submitButton.textContent='正在连接…';}
    status.style.color = '#667085'; setText(status, '正在连接邮箱并检查收信、发信；不会发送测试邮件…');
    mailCenter('test-connection',payload)
      .then(function(result){connectionVerified=true;setText(status,'连接正常，正在保存邮箱…');return mailCenter('account-save',payload).then(function(){saved=true;return result;});})
      .then(function(result){return loadRemoteAccounts(true).then(function(accounts){if(!accounts.some(function(a){return a.address===address;})) throw new Error('saved_but_unavailable');return result;});})
      .then(function(result){addressForm.reset();manualServerEdited=false;if(customServerConfig)customServerConfig.open=false;updateMailboxHint();fillManualServerPreset();status.style.color='#067647';setText(status,'邮箱已连接，可以收信和发信（收件箱当前 '+result.messageCount+' 封）。');render();})
      .catch(function(error){status.style.color='#b42318';setText(status,saved?'邮箱连接正常，但保存状态暂未同步，请稍后刷新。':connectionVerified?'邮箱连接正常，但暂时无法保存，请稍后重试或联系管理员。':mailboxConnectionErrorText(error.message));})
      .finally(function(){if(submitButton){submitButton.disabled=false;submitButton.textContent='连接邮箱';}});
  });
  initialMessages(); render(); showTab('manage');
  window.addEventListener('webwindows:auth-state', function(event){
    if(event.detail && event.detail.authenticated) {
      loadRemoteAccounts();
      checkMailCenter();
    }
  });
  loadRemoteAccounts();
  checkMailCenter();
})();
