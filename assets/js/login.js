let captchaCode = '';
const canvas = document.getElementById('captchaCanvas');
const ctx = canvas?.getContext('2d');

const loginMessages = {
  zh: {
    heading: '登录 WebWindows', username: '用户名', password: '密码', captcha: '请输入验证码',
    refresh: '点击刷新验证码', submit: '登录', required: '请填写所有字段', invalidCaptcha: '验证码错误',
    invalidCredentials: '用户名或密码错误', connection: '无法连接服务器',
    cryptoUnavailable: '登录组件加载失败，请刷新页面后重试',
    generic: '登录失败，请检查输入'
  },
  tw: {
    heading: '登入 WebWindows', username: '使用者名稱', password: '密碼', captcha: '請輸入驗證碼',
    refresh: '點擊更新驗證碼', submit: '登入', required: '請填寫所有欄位', invalidCaptcha: '驗證碼錯誤',
    invalidCredentials: '使用者名稱或密碼錯誤', connection: '無法連線至伺服器',
    cryptoUnavailable: '登入元件載入失敗，請重新整理頁面後重試',
    generic: '登入失敗，請檢查輸入內容'
  },
  en: {
    heading: 'Sign in to WebWindows', username: 'Username', password: 'Password', captcha: 'Enter the verification code',
    refresh: 'Click to refresh the verification code', submit: 'Sign in', required: 'Please complete all fields',
    invalidCaptcha: 'Incorrect verification code', invalidCredentials: 'Incorrect username or password',
    connection: 'Unable to connect to the server', generic: 'Sign-in failed. Please check your details.',
    cryptoUnavailable: 'The sign-in component failed to load. Refresh the page and try again.'
  },
  jp: {
    heading: 'WebWindows にログイン', username: 'ユーザー名', password: 'パスワード', captcha: '認証コードを入力',
    refresh: 'クリックして認証コードを更新', submit: 'ログイン', required: 'すべての項目を入力してください',
    invalidCaptcha: '認証コードが正しくありません', invalidCredentials: 'ユーザー名またはパスワードが正しくありません',
    connection: 'サーバーに接続できません', generic: 'ログインに失敗しました。入力内容をご確認ください。',
    cryptoUnavailable: 'ログイン機能を読み込めませんでした。ページを更新して再試行してください。'
  }
};

function applyLoginLanguage(language = localStorage.getItem('lang') || 'zh') {
  const messages = loginMessages[language] || loginMessages.zh;
  document.documentElement.lang = ({ zh: 'zh-CN', tw: 'zh-TW', en: 'en-US', jp: 'ja-JP' })[language] || 'zh-CN';
  document.getElementById('loginHeading').textContent = messages.heading;
  document.getElementById('username').placeholder = messages.username;
  document.getElementById('password').placeholder = messages.password;
  document.getElementById('captchaInput').placeholder = messages.captcha;
  canvas.title = messages.refresh;
  document.getElementById('loginButton').textContent = messages.submit;
  const errorMsg = document.getElementById('errorMsg');
  if (errorMsg.classList.contains('hidden')) errorMsg.textContent = messages.generic;
  document.getElementById('loginCard').setAttribute('aria-label', messages.heading);
}

function message(key) {
  return (loginMessages[localStorage.getItem('lang')] || loginMessages.zh)[key];
}

function drawCaptcha() {
  if (!canvas || !ctx) return;
  captchaCode = '';
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#eef4ff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 4; i++) {
    const char = chars.charAt(Math.floor(Math.random() * chars.length));
    captchaCode += char;
    ctx.font = 'bold 21px Arial, sans-serif';
    ctx.fillStyle = ['#123b78', '#174f91', '#253b70', '#0d526d'][i];
    ctx.fillText(char, 12 + i * 26, 26 + Math.random() * 4);
  }
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = '#9bb4d3';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.random() * 120, Math.random() * 36);
    ctx.lineTo(Math.random() * 120, Math.random() * 36);
    ctx.stroke();
  }
}

drawCaptcha();
canvas?.addEventListener('click', drawCaptcha);
applyLoginLanguage();
window.addEventListener('webwindows:language-changed', (event) => applyLoginLanguage(event.detail?.language));

function login() {
  const username = document.getElementById('username').value.trim();
  const passwordRaw = document.getElementById('password').value.trim();
  const captcha = document.getElementById('captchaInput').value.trim().toUpperCase();
  const errorMsg = document.getElementById('errorMsg');

  if (!username || !passwordRaw || !captcha) {
    errorMsg.textContent = message('required');
    errorMsg.classList.remove('hidden');
    drawCaptcha();
    return;
  }

  if (captcha !== captchaCode) {
    errorMsg.textContent = message('invalidCaptcha');
    errorMsg.classList.remove('hidden');
    drawCaptcha();
    return;
  }

  let password;
  try {
    if (typeof window.md5 !== 'function') throw new Error('MD5 helper unavailable');
    password = window.md5(passwordRaw);
  } catch (error) {
    errorMsg.textContent = message('cryptoUnavailable');
    errorMsg.classList.remove('hidden');
    return;
  }

  fetch("api/login.asp", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        window.top.sessionStorage.setItem('webwindows_user', JSON.stringify(data.user));
        window.top.sessionStorage.setItem(
          'webwindows_user_nickname',
          data.user.nickname || data.user.username || ''
        );

        if (window.parent && typeof window.parent.initUserStatus === 'function') {
          window.parent.initUserStatus();
        }
        window.top.dispatchEvent(new CustomEvent('webwindows:login', { detail: data.user }));

        const returnTarget = getSafeReturnTarget();
        if (returnTarget) {
          // 云资料中的登录是同一窗口内的页面跳转，登录后返回云资料，
          // 不关闭承载它的窗口或任务栏项目。
          window.location.replace(returnTarget);
          return;
        }

        // 独立打开的登录页在登录成功后回到 WebWindows 首页，避免看起来像按钮无响应。
        if (window.parent === window) {
          window.location.replace('/');
          return;
        }

        // 独立登录窗口必须经窗口管理器关闭，保证窗口和任务栏一起移除。
        if (window.parent && typeof window.parent.closeTargetWindow === 'function') {
          window.parent.closeTargetWindow('login');
          return;
        }
        const win = window.frameElement?.closest('.window');
        if (win) {
          const winId = win.id;
          if (window.parent && typeof window.parent.removeTaskbarIcon === 'function') {
            window.parent.removeTaskbarIcon(winId);
          }
          win.remove();
        }
      } else {
        errorMsg.textContent = data.message || message('invalidCredentials');
        errorMsg.classList.remove('hidden');
        drawCaptcha();
      }
    })
    .catch((e) => {
      errorMsg.textContent = message('connection');
      errorMsg.classList.remove('hidden');
      drawCaptcha();
      console.log(e)
    });
}

function getSafeReturnTarget() {
  const requested = new URLSearchParams(window.location.search).get('return');
  if (!requested) return '';
  try {
    const target = new URL(requested, window.location.origin + '/');
    if (target.origin !== window.location.origin) return '';
    if (!target.pathname.startsWith('/cloud/browser/')) return '';
    return target.pathname + target.search + target.hash;
  } catch (_) {
    return '';
  }
}

// 可选：屏蔽右键
try {
  document.addEventListener("contextmenu", e => e.preventDefault());
} catch (e) {
  console.warn("[跨域 iframe 无法注入右键屏蔽]", e);
}
