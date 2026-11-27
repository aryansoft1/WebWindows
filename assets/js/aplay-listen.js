(function (root) {
  'use strict';
  const Core = root.APlayListenCore;
  function createEngine({fetchBatch, play, preferences={likes:[],blocked:[]}, changed=()=>{}, notice=()=>{}}) {
    const state={queue:[],current:null,past:[],active:false,loading:false,statuses:{},seen:new Set(),provider:'mix',genre:'all'};
    let generation=0,intent=0,pending=null,controller=null,advancing=false,failures=0,failedId='';
    function emit(){changed(state);}
    async function fill() {
      if(pending)return pending;
      const token=generation;
      controller=new AbortController();state.loading=true;emit();
      pending=(async()=>{
        try {
          const result=await fetchBatch({provider:state.provider,genre:state.genre,signal:controller.signal});
          if(token!==generation)return;
          state.statuses=result.statuses||{};
          const seen=[...state.seen,...state.queue.map(track=>track.id)];
          const tracks=Core.selectBatch(result.tracks,{seen,blocked:preferences.blocked,likes:preferences.likes,limit:30});
          state.queue.push(...tracks);
        } catch(error) {if(token===generation&&error.name!=='AbortError')notice('音源暂不可用，请稍后重试');}
        finally {if(token===generation){state.loading=false;pending=null;emit();}}
      })();
      return pending;
    }
    function begin(track,remember=true) {
      if(remember&&state.current)state.past.push(state.current);
      state.past=state.past.slice(-30);
      state.current=track;state.active=true;state.seen.add(track.id);failedId='';
      const ticket=++intent;emit();
      try {
        Promise.resolve(play(track)).catch(error=>{
          if(ticket!==intent)return;
          if(error.name==='NotAllowedError'){notice('浏览器暂停了自动播放，点击开始继续');emit();}
          else fail();
        });
      }catch(_){Promise.resolve().then(()=>{if(ticket===intent)fail();});}
      if(state.queue.length<4)void fill();
    }
    async function next() {
      if(advancing)return false;
      advancing=true;const ticket=++intent;
      try {
        for(let attempt=0;attempt<2&&!state.queue.length;attempt++)await fill();
        if(ticket!==intent)return false;
        const track=state.queue.shift();
        if(!track){state.active=false;notice('暂时没有更多可播放曲目');emit();return false;}
        begin(track);return true;
      }finally{advancing=false;}
    }
    function fail(){
      if(!state.active||failedId===state.current?.id)return;
      failedId=state.current?.id;failures++;
      if(failures>=3){state.active=false;notice('连续播放失败，请更换音源后重试');emit();return;}
      notice('这首暂时无法播放，正在尝试下一首');
      void next();
    }
    return {
      state,fill,next,fail,playing(){failures=0;},
      select(id){const index=state.queue.findIndex(track=>track.id===id);if(index<0)return;intent++;begin(state.queue.splice(index,1)[0]);},
      previous(){const track=state.past.pop();if(track){intent++;begin(track,false);}},
      external(){intent++;state.active=false;emit();},
      filters(provider,genre){generation++;intent++;controller?.abort();pending=null;state.loading=false;state.queue=[];state.provider=provider;state.genre=genre;emit();return fill();},
      block(id){if(!preferences.blocked.includes(id))preferences.blocked.push(id);preferences.blocked=preferences.blocked.slice(-500);preferences.likes=preferences.likes.filter(track=>track.id!==id);state.queue=state.queue.filter(track=>track.id!==id);emit();},
      like(track){const index=preferences.likes.findIndex(item=>item.id===track.id);if(index<0)preferences.likes.push(track);else preferences.likes.splice(index,1);preferences.likes=preferences.likes.slice(-200);emit();},
      dispose(){generation++;intent++;controller?.abort();state.active=false;}
    };
  }
  // This vocabulary belongs to the discovery UI only, never to track titles or lyrics.
  const WORDS={
    '随心听':['隨心聽','Discover','おまかせ再生'],
    '音源管理':['音源管理','Music sources','音源の管理'],
    '为此刻，选一首':['為此刻，選一首','A SOUND FOR THIS MOMENT','今の気分に、一曲'],
    '好音乐，不用一直找。':['好音樂，不用一直找。','Less searching. More listening.','次の一曲を、気軽に。'],
    '从独立音乐出发。喜欢就留下，听完还有下一首。':['從獨立音樂出發。喜歡就留下，聽完還有下一首。','Discover independent music. Keep what you love; let the next track find you.','インディーズ音楽から新しい出会いを。気に入った曲の、その先へ。'],
    '开始随心听':['開始隨心聽','Start listening','再生を始める'],
    '换一批':['換一批','Refresh selection','別の曲を探す'],
    '仅播放免费开放曲目 · 不包含付费歌曲解锁':['僅播放免費開放曲目 · 不包含付費歌曲解鎖','Free, openly streamable tracks only · No paid-track unlocking','無料で公開配信されている曲のみ · 有料曲の解除は行いません'],
    '音源':['音源','Source','音源'],'全部可用':['全部可用','All available','利用可能な音源'],
    '授权音乐':['授權音樂','Licensed collection','ライセンス音源'],
    '播放队列':['播放佇列','Play queue','再生キュー'],
    '接下来，为你播放':['接下來，為你播放','Up next, for you','次に聴く曲'],
    '暂时没有更多可播放曲目':['暫時沒有更多可播放曲目','No more playable tracks right now','今は再生できる曲がありません'],
    '换个风格或音源再试，也可以打开自己的云端音乐。':['換個風格或音源再試，也可以開啟自己的雲端音樂。','Try a different style or source, or open your own cloud music.','ジャンルや音源を変えるか、ご自分のクラウド音楽を開いてください。'],
    '打开我的媒体':['開啟我的媒體','Open my media','自分のメディアを開く'],
    '按喜欢与风格发现新曲；播放时自动补充，当前批次不重复。':['依喜好與曲風發現新曲；播放時自動補充，目前批次不重複。','Discover by your likes and style. The queue refills as you listen, without repeats in this session.','好みとジャンルから曲を発見。再生中にキューを補充し、同じセッションでは重複しません。'],
    '推荐':['推薦','For you','おすすめ'],'轻松':['輕鬆','Chill','リラックス'],'电子':['電子','Electronic','エレクトロニック'],'爵士':['爵士','Jazz','ジャズ'],'古典':['古典','Classical','クラシック'],'摇滚':['搖滾','Rock','ロック'],
    '正在连接音源…':['正在連接音源…','Connecting to music sources…','音源に接続中…'],
    '音源暂不可用，请稍后重试':['音源暫時無法使用，請稍後再試','Source unavailable. Please try again later.','音源を利用できません。後でもう一度お試しください。'],
    '浏览器暂停了自动播放，点击开始继续':['瀏覽器暫停了自動播放，點擊開始繼續','Your browser stopped autoplay. Press Start to continue.','自動再生が制限されています。再生ボタンを押してください。'],
    '连续播放失败，请更换音源后重试':['連續播放失敗，請更換音源後重試','Playback failed repeatedly. Try another source.','再生に続けて失敗しました。別の音源をお試しください。'],
    '这首暂时无法播放，正在尝试下一首':['這首暫時無法播放，正在嘗試下一首','This track is unavailable. Trying the next one.','この曲は再生できません。次の曲を試します。'],
    '正在播放':['正在播放','Now playing','再生中'],'暂停':['暫停','Pause','一時停止'],'继续播放':['繼續播放','Resume','再開'],
    '喜欢这首':['喜歡這首','Like this track','この曲をお気に入りに'],
    '不感兴趣':['不感興趣','Not interested','興味なし'],'播放':['播放','Play','再生'],
    '关闭':['關閉','Close','閉じる'],'目录已连接':['目錄已連接','Catalog connected','曲一覧に接続済み'],
    '待配置':['待設定','Not configured','未設定'],'连接失败':['連接失敗','Connection failed','接続失敗'],
    '已结束本轮推荐':['已結束本輪推薦','Selection exhausted','この選曲は終了しました'],
    '未连接':['未連接','Not connected yet','未接続'],
    '为你挑选免费可播放的独立音乐':['為你挑選免費可播放的獨立音樂','Discover free-to-stream independent music','無料で聴けるインディーズ音楽を探す'],
    '正在使用授权备用曲库':['正在使用授權備用曲庫','Using the licensed fallback collection','ライセンス済みの予備曲を表示中'],
    '公开接入，无需 Key':['公開接入，無需 Key','Public access · No key needed','公開アクセス · キー不要'],
    '保存并连接':['儲存並連接','Save and connect','保存して接続'],
    '取消':['取消','Cancel','キャンセル'],'配置仅保存在此浏览器，不上传歌曲，也不保存音频。':['設定僅儲存在此瀏覽器，不上傳歌曲，也不儲存音訊。','Configuration stays in this browser. No tracks are uploaded or audio cached.','設定はこのブラウザーに保存されます。曲のアップロードや音声のキャッシュは行いません。'],
    '连接状态不代表每首曲目都能在当前网络播放。':['連接狀態不代表每首曲目都能在目前網路播放。','A catalog connection does not guarantee every track will play on this network.','曲一覧に接続できても、現在のネットワークですべての曲を再生できるとは限りません。'],
    '只接收免费公开、允许 API 播放的曲目。':['僅接收免費公開、允許 API 播放的曲目。','Only free, public tracks allowing API streaming are included.','無料・公開かつ API 配信が許可された曲のみ取得します。'],
    '需要你自己的 Client ID；未配置时不会请求 Jamendo。':['需要你自己的 Client ID；未設定時不會請求 Jamendo。','Requires your own Client ID. Jamendo is not contacted until configured.','ご自分の Client ID が必要です。設定するまで Jamendo に接続しません。'],
    '申请 Client ID':['申請 Client ID','Get a Client ID','Client ID を取得'],
    '我已确认此使用符合 Jamendo API 条款与曲目许可。':['我已確認此使用符合 Jamendo API 條款與曲目授權。','I have confirmed this use complies with Jamendo API terms and track licenses.','この利用が Jamendo API 規約と楽曲ライセンスに適合することを確認しました。'],
    '查看 API 条款':['查看 API 條款','Read API terms','API 規約を読む'],
    '请先在线上 WebWindows 打开 APlay':['請先在線上 WebWindows 開啟 APlay','Open APlay in the online WebWindows desktop first','オンラインの WebWindows から APlay を開いてください'],
    'Client ID 格式无效':['Client ID 格式無效','Invalid Client ID format','Client ID の形式が正しくありません'],
    '填写 Client ID 后，请先确认使用条件':['填寫 Client ID 後，請先確認使用條件','Confirm the usage terms before enabling your Client ID','Client ID を有効にする前に利用条件を確認してください']
  };
  const language=()=>root.APlayI18n?.getLanguage?.()||'zh';
  const tr=text=>WORDS[text]?.[{tw:0,en:1,jp:2}[language()]]||text;
  const $=selector=>root.document.querySelector(selector);
  const el=(tag,classes,text)=>{const node=root.document.createElement(tag);if(classes)node.className=classes;if(text!==undefined)node.textContent=text;return node;};
  let engine=null,bridge=null,mounted=false,entered=false,message='',sourceConfig={},preferences={likes:[],blocked:[]};
  let cursors={audius:0,jamendo:0,window:0,library:false},providerStates={audius:'未连接',jamendo:'待配置'};
  const PREF_KEY='aplay.listen.preferences.v1',CONFIG_KEY='aplay.listen.sources.v1';
  const genres=[['all','推荐'],['chill','轻松'],['electronic','电子'],['jazz','爵士'],['classical','古典'],['rock','摇滚']];
  function savePreferences(){try{localStorage.setItem(PREF_KEY,JSON.stringify(preferences));}catch(_){}}
  function readState(){
    try{const saved=JSON.parse(localStorage.getItem(PREF_KEY)||'{}');preferences.likes=Array.isArray(saved.likes)?saved.likes.filter(item=>item&&typeof item.id==='string').slice(-200):[];preferences.blocked=Array.isArray(saved.blocked)?saved.blocked.filter(id=>typeof id==='string').slice(-500):[];}catch(_){}
    try{const config=JSON.parse(localStorage.getItem(CONFIG_KEY)||'{}');sourceConfig={jamendoId:/^[A-Za-z0-9_-]{1,160}$/.test(config.jamendoId||'')?config.jamendoId:'',jamendoConfirmed:config.jamendoConfirmed===true};}catch(_){}
  }
  async function requestCatalog(provider,filters,signal){
    if(root.location.protocol==='file:')throw new Error('online_required');
    const url=new URL('/api/aplay-listen.asp',root.location.href);
    url.searchParams.set('provider',provider);url.searchParams.set('genre',filters.genre);
    url.searchParams.set('offset',String(cursors[provider]));
    if(provider==='audius')url.searchParams.set('time',['week','month','allTime'][cursors.window]);
    const headers={Accept:'application/json'};
    if(provider==='jamendo')headers['X-APlay-Jamendo-Client']=sourceConfig.jamendoId;
    const controller=new AbortController(),abort=()=>controller.abort();
    signal.addEventListener('abort',abort,{once:true});if(signal.aborted)controller.abort();
    const timeout=setTimeout(abort,22000);
    try{
      const response=await fetch(url.href,{headers,signal:controller.signal,cache:'no-store'});
      if(!response.ok)throw new Error('source_unavailable');
      const payload=await response.json();
      const tracks=provider==='audius'?Core.normalizeAudius(payload):Core.normalizeJamendo(payload);
      return {tracks,rawCount:(provider==='audius'?payload.data:payload.results)?.length||0};
    }finally{clearTimeout(timeout);signal.removeEventListener('abort',abort);}
  }
  async function fetchBatch(filters){
    const providers=filters.provider==='mix'?['audius','jamendo']:filters.provider==='library'?[]:[filters.provider];
    const statuses={},tracks=[];
    await Promise.all(providers.map(async provider=>{
      if(provider==='jamendo'&&(!sourceConfig.jamendoId||!sourceConfig.jamendoConfirmed)){statuses[provider]='待配置';return;}
      if((provider==='audius'&&cursors.window>2)||cursors[provider]>990){statuses[provider]='已结束本轮推荐';return;}
      try{
        const result=await requestCatalog(provider,filters,filters.signal);
        if(filters.signal.aborted)return;
        tracks.push(...result.tracks);statuses[provider]='目录已连接';
        cursors[provider]+=30;
        if(provider==='audius'&&(cursors.audius>=90||result.rawCount<30)){cursors.window++;cursors.audius=0;}
        if(provider==='jamendo'&&result.rawCount<30)cursors.jamendo=1020;
      }catch(error){if(filters.signal.aborted)return;statuses[provider]='连接失败';if(error.message==='online_required')message='请先在线上 WebWindows 打开 APlay';}
    }));
    if(filters.signal.aborted)throw new DOMException('Aborted','AbortError');
    if(!cursors.library&&(filters.provider==='library'||(filters.provider==='mix'&&!tracks.length))){
      tracks.push(...bridge.library().filter(track=>filters.genre==='all'||track.genre===filters.genre||!track.genre));
      cursors.library=true;if(tracks.length)message='正在使用授权备用曲库';
    }
    providerStates={...providerStates,...statuses};return {tracks,statuses};
  }
  function localize(){
    root.document.querySelectorAll('[data-listen-text]').forEach(node=>node.textContent=tr(node.dataset.listenText));
  }
  function art(track){
    const node=el('div','listen-art');node.appendChild(el('span','','♫'));
    if(track.cover){const image=el('img');image.alt='';image.loading='lazy';image.referrerPolicy='no-referrer';image.addEventListener('error',()=>image.remove(),{once:true});image.src=track.cover;node.appendChild(image);}
    return node;
  }
  function action(actionName,id,label,text){
    const button=el('button','',text);button.type='button';button.dataset.listenAction=actionName;button.dataset.id=id;button.title=tr(label);button.setAttribute('aria-label',tr(label));return button;
  }
  function render(){
    if(!mounted)return;
    localize();const state=engine.state,audio=$('#audio');
    $('#view-listen').classList.toggle('is-playing',state.active&&!audio.paused&&!audio.ended);
    const start=$('#listen-start');start.disabled=state.loading&&!state.queue.length;
    start.lastElementChild.textContent=tr(state.active&&state.current?(audio.paused?'继续播放':'暂停'):'开始随心听');
    $('#listen-status').textContent=state.loading?tr('正在连接音源…'):message?tr(message):tr('为你挑选免费可播放的独立音乐');
    $('#listen-count').textContent=String(state.queue.length);$('#listen-queue-count').textContent=String(state.queue.length);
    const cards=$('#listen-cards');cards.replaceChildren();
    if(state.loading&&!state.queue.length){for(let index=0;index<6;index++){const skeleton=el('div','listen-card listen-skeleton');skeleton.setAttribute('aria-hidden','true');skeleton.appendChild(el('div','listen-art'));cards.appendChild(skeleton);}}
    state.queue.slice(0,12).forEach(track=>{
      const card=el('article','listen-card'),cover=art(track),play=action('play',track.id,'播放','▶');play.className='listen-card-play';cover.appendChild(play);
      const title=el('h3','listen-card-title',track.title);title.title=track.title;
      const artist=el('p','listen-card-artist',track.artist||'—');artist.title=track.artist;
      const bottom=el('div','listen-card-bottom'),credit=el('a','listen-credit',(track.provider==='library'?'Incompetech':track.provider==='audius'?'Audius':'Jamendo')+' · '+track.license);
      credit.href=track.sourceUrl;credit.target='_blank';credit.rel='noopener noreferrer';credit.title=track.artist+' · '+track.license;
      const controls=el('div','listen-card-actions'),like=action('like',track.id,'喜欢这首','♡'),hide=action('block',track.id,'不感兴趣','−');
      const liked=preferences.likes.some(item=>item.id===track.id);like.setAttribute('aria-pressed',String(liked));if(liked)like.textContent='♥';
      controls.append(like,hide);bottom.append(credit,controls);card.append(cover,title,artist,bottom);cards.appendChild(card);
    });
    $('#listen-empty').hidden=state.loading||state.queue.length>0;
    const current=$('#listen-current');current.replaceChildren();
    if(state.current&&state.active){const now=el('div','listen-now');now.appendChild(el('small','',tr(audio.paused?'暂停':'正在播放')));const button=el('button','listen-queue-item');button.type='button';button.addEventListener('click',()=>root.location.hash='#/player');const text=el('span');text.append(el('strong','',state.current.title),el('small','',state.current.artist));button.appendChild(text);now.appendChild(button);const actions=el('div','listen-card-actions');const like=action('like',state.current.id,'喜欢这首','♡');like.setAttribute('aria-pressed',String(preferences.likes.some(track=>track.id===state.current.id)));actions.append(like,action('block',state.current.id,'不感兴趣','−'));now.appendChild(actions);current.appendChild(now);}
    const queue=$('#listen-queue-list');queue.replaceChildren();
    state.queue.slice(0,8).forEach((track,index)=>{const li=el('li'),button=action('play',track.id,'播放','');button.className='listen-queue-item';const detail=el('span');detail.append(el('strong','',track.title),el('small','',track.artist));button.append(el('span','listen-queue-number',String(index+1).padStart(2,'0')),detail);li.appendChild(button);queue.appendChild(li);});
    renderSourceStatus();
  }
  function resetCursors(){cursors={audius:0,jamendo:0,window:0,library:false};}
  function renderSourceStatus(){
    for(const provider of ['audius','jamendo']){const node=$('#listen-source-'+provider);if(node)node.textContent=tr(providerStates[provider]);}
  }
  function sourceDialog(){
    const dialog=el('dialog');dialog.id='listen-source-dialog';dialog.dataset.i18nIgnore='true';dialog.setAttribute('aria-labelledby','listen-source-heading');
    // Static, trusted interface markup only; all provider metadata is rendered with textContent.
    dialog.innerHTML='<form id="listen-source-form"><div class="listen-dialog-heading"><div><h2 id="listen-source-heading" data-listen-text="音源管理"></h2><p data-listen-text="连接状态不代表每首曲目都能在当前网络播放。"></p></div><button type="button" class="listen-dialog-close" id="listen-source-close" aria-label="Close" autofocus>×</button></div><section class="listen-provider-card"><div class="listen-provider-heading"><span>Audius</span><span class="listen-source-status" id="listen-source-audius"></span></div><p data-listen-text="公开接入，无需 Key"></p><p data-listen-text="只接收免费公开、允许 API 播放的曲目。"></p></section><section class="listen-provider-card"><div class="listen-provider-heading"><span>Jamendo</span><span class="listen-source-status" id="listen-source-jamendo"></span></div><p data-listen-text="需要你自己的 Client ID；未配置时不会请求 Jamendo。"></p><label>Client ID<input type="text" id="listen-jamendo-id" autocomplete="off" spellcheck="false" maxlength="160"></label><a href="https://devportal.jamendo.com/" target="_blank" rel="noopener noreferrer" data-listen-text="申请 Client ID"></a><label><input type="checkbox" id="listen-jamendo-confirmed"><span data-listen-text="我已确认此使用符合 Jamendo API 条款与曲目许可。"></span></label><a href="https://devportal.jamendo.com/api_terms_of_use" target="_blank" rel="noopener noreferrer" data-listen-text="查看 API 条款"></a></section><p class="listen-queue-note" data-listen-text="配置仅保存在此浏览器，不上传歌曲，也不保存音频。"></p><p id="listen-source-error" role="alert"></p><div class="listen-dialog-actions"><button id="listen-source-cancel" type="button" class="listen-text-button" data-listen-text="取消"></button><button type="submit" class="listen-secondary" data-listen-text="保存并连接"></button></div></form>';
    root.document.body.appendChild(dialog);
    const close=()=>dialog.close();
    $('#listen-source-close').addEventListener('click',close);$('#listen-source-cancel').addEventListener('click',close);
    $('#listen-source-form').addEventListener('submit',event=>{
      event.preventDefault();const id=$('#listen-jamendo-id').value.trim(),confirmed=$('#listen-jamendo-confirmed').checked;
      if(id&&!/^[A-Za-z0-9_-]{1,160}$/.test(id)){$('#listen-source-error').textContent=tr('Client ID 格式无效');return;}
      if(id&&!confirmed){$('#listen-source-error').textContent=tr('填写 Client ID 后，请先确认使用条件');return;}
      sourceConfig={jamendoId:id,jamendoConfirmed:confirmed};
      try{localStorage.setItem(CONFIG_KEY,JSON.stringify(sourceConfig));}catch(_){}
      providerStates.jamendo=id&&confirmed?'未连接':'待配置';dialog.close();message='';resetCursors();void engine.filters(engine.state.provider,engine.state.genre);
    });
    return dialog;
  }
  function mount(options){
    if(mounted||!Core)return;
    bridge=options;readState();mounted=true;
    engine=createEngine({fetchBatch,play:bridge.play,preferences,changed:render,notice:key=>{message=key;}});
    const dialog=sourceDialog();
    $('#listen-sources').addEventListener('click',()=>{$('#listen-jamendo-id').value=sourceConfig.jamendoId||'';$('#listen-jamendo-confirmed').checked=!!sourceConfig.jamendoConfirmed;$('#listen-source-error').textContent='';renderSourceStatus();dialog.showModal();});
    $('#listen-start').addEventListener('click',()=>{
      const state=engine.state,audio=$('#audio');
      if(state.active&&state.current){if(audio.paused)audio.play().catch(()=>{message='浏览器暂停了自动播放，点击开始继续';render();});else audio.pause();}
      else {message='';void engine.next();}
    });
    $('#listen-refresh').addEventListener('click',()=>{message='';engine.state.queue=[];void engine.fill();});
    const genreWrap=$('#listen-genres');
    genres.forEach(([id,label])=>{const button=el('button','listen-chip',tr(label));button.type='button';button.dataset.listenText=label;button.setAttribute('aria-pressed',String(id==='all'));button.addEventListener('click',()=>{genreWrap.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));message='';resetCursors();void engine.filters(engine.state.provider,id);});genreWrap.appendChild(button);});
    $('#listen-provider').addEventListener('change',event=>{message='';resetCursors();void engine.filters(event.target.value,engine.state.genre);});
    $('#listen-open-media').addEventListener('click',()=>$('#btn-open-media')?.click());
    $('#listen-queue-toggle').addEventListener('click',event=>{const queue=$('#listen-queue');queue.hidden=!queue.hidden;event.currentTarget.setAttribute('aria-expanded',String(!queue.hidden));$('.listen-content-grid').classList.toggle('queue-hidden',queue.hidden);});
    $('#view-listen').addEventListener('click',event=>{
      const button=event.target.closest('[data-listen-action]');if(!button)return;
      const id=button.dataset.id,track=engine.state.queue.find(item=>item.id===id)||(engine.state.current?.id===id?engine.state.current:null);if(!track)return;
      if(button.dataset.listenAction==='play'){message='';engine.select(id);}
      else if(button.dataset.listenAction==='like'){engine.like(track);savePreferences();}
      else if(button.dataset.listenAction==='block'){const current=engine.state.active&&engine.state.current?.id===id;engine.block(id);savePreferences();if(current)void engine.next();else if(engine.state.queue.length<4)void engine.fill();}
    });
    const audio=$('#audio');
    audio.addEventListener('ended',()=>{if(engine.state.active)void engine.next();});
    audio.addEventListener('error',()=>{if(engine.state.current&&audio.src===new URL(engine.state.current.stream,root.location.href).href)engine.fail();});
    audio.addEventListener('playing',()=>{engine.playing();render();});
    audio.addEventListener('pause',render);
    $('#btn-next').addEventListener('click',()=>{if(engine.state.active)void engine.next();});
    $('#btn-prev').addEventListener('click',()=>{if(!engine.state.active)return;if(audio.currentTime>3)audio.currentTime=0;else engine.previous();});
    root.addEventListener('aplay:language-changed',()=>{localize();render();});
    root.addEventListener('pagehide',()=>engine.dispose(),{once:true});
    render();if(root.location.hash.startsWith('#/listen'))onRoute('listen');
  }
  function onRoute(route){if(route==='listen'&&mounted&&!entered){entered=true;void engine.fill();}}
  function onPlay(owner){if(mounted&&owner!=='listen')engine.external();}
  root.APlayListen=Object.freeze({mount,onRoute,onPlay,createEngine});
})(typeof window!=='undefined'?window:globalThis);
