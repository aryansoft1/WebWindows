# WebWindows Keyboard v1.1

WebWindows has two input surfaces: a browser keyboard sharing a document input core, and an independent Android input method. This iteration improves the browser keyboard for tablets. Neither stores typed text or learns from input. Only browser enable/language preferences are saved locally. DeskTalk suggestions are an optional explicit request that sends the current Pinyin spelling, never the editor's text.

## Browser use

The desktop taskbar has a keyboard button. Click it to enable the compact touch keyboard, then select a text field. The language button cycles English, Chinese pinyin and Japanese romaji. “System input” disables WebWindows takeover and restores the field's original `inputmode`. The hide button collapses the panel while retaining the selected input language.

The main application enables the browser keyboard automatically on detected Android tablets and iPads. Browser detection combines platform/client-hint signals, touch points, a coarse pointer and a CSS screen short side of at least 600 pixels. Android client hints take precedence over a desktop-looking UA; the application's `WebWindowsMobile` token is not the browser's standalone `Mobile` phone flag. The existing validated DeviceAPI runtime identity takes precedence when available: Android tablets use WebWindows input, while phones and Windows keep their defaults. If native identity arrives asynchronously, `webwindows:device-ready` refines the frozen profile once by reading DeviceAPI, without overriding a user's system-input choice. Resize and split screen never reclassify the device. Desktop input, including touch-capable Windows, remains native even with a saved WebWindows preference. Phones require the manual keyboard entry.

The explicit `choice: web/system` preference remembers the user's selection. Selecting system input keeps the tablet keyboard disabled after reload; hiding it only collapses the current panel. Older enabled/disabled preferences are honored on tablets. Unknown or ambiguous devices are not automatically taken over. The trial page explicitly enables the keyboard on all devices for testing, independently of this main-application policy.

`/keyboard.html` is a directly usable trial page with input, textarea, contenteditable, password and same-origin iframe fields. It enables the touch keyboard automatically. The site root serves the production application; the older nested `WebWindows/` checkout is not an additional deployment target.

For physical typing, the browser core must receive plain letter key events. Select an English layout in the OS to use WebWindows conversion. Browser native composition takes priority, cancels the pending WebWindows composition and hides its touch panel. The web application cannot silently change the OS input method. `inputmode=none` is a browser hint for suppressing the virtual keyboard, not an OS IME control API; use system input if the browser ignores it.

## Architecture

- `assets/js/keyboard-engines.js`: data-only Latin, Pinyin and romaji engines. Chinese embeds 50,408 pronunciation/phrase records across common, life, office and chat/network packs; this is not a count of distinct words. It supports full Pinyin, initials, incomplete final syllables, explicit apostrophe boundaries and bounded segmentation. Japanese retains the earlier hiragana/katakana and small word list. Dictionary provenance, Apache-2.0 license and regeneration instructions are in `data/keyboard/README.md`.
- `assets/js/keyboard-core.js`: key normalization, focus and selection adapters, composition, candidate paging, beforeinput/input delivery, same-origin document lifecycle and caret coordinates.
- `assets/js/keyboard-ui.js` and `assets/css/keyboard.css`: candidate display, letters/numbers/symbols/Emoji/function panels and taskbar launcher. Pointer presses retain the active editor and selection. Short landscape screens bound the panel to 70% of viewport height, with an internal key scrolling area.
- `assets/js/keyboard-assistant.js`: optional, lazily loaded DeskTalk provider using the existing same-origin chat proxy. No proxy or native bridge changes are required.
- `android-keyboard/`: independent Android `InputMethodService`, editor policy, language engines, native keyboard layout and setup Activity.

The browser core automatically discovers same-origin iframes, including nested frames and frames created or navigated later. On registration it also adopts an editor that already focused itself before the frame loaded, applying touch suppression and preserving its selection. Registering background frames does not change the active target. Cross-origin or sandboxed frames inaccessible to the parent keep their own input behavior. The Android input method uses the focused editor's `InputConnection` and does not depend on parent-page DOM access.

Generic input, textarea and contenteditable fields are supported. The current Write Editor is a native contenteditable editor and is included in the browser regression test. When touch input adopts a contenteditable field, it adds the existing shell translation opt-out (`data-i18n-ignore` and `translate="no"`). These markers remain after blur or system-input switching: translating user text can change its contents and reset the Android caret, including on older app pages missing the markers. Editors such as Monaco, canvas editors or frameworks with their own editing model need an explicit adapter or their normal system-input route; generic DOM compatibility does not imply support for every editor.

## Browser API

Load engines, core, then UI. Core alone can be used without the touch surface.

```js
WebWindows.keyboard.enable({ touch: true });
WebWindows.keyboard.setLanguage('zh-CN'); // en-US, ja-JP
WebWindows.keyboard.show();
WebWindows.keyboard.hide();
WebWindows.keyboard.press('n');
WebWindows.keyboard.press('Space');
WebWindows.keyboard.insertText('123'); // Literal panel text, not numbered selection
WebWindows.keyboard.command('date'); // time, week, datetime, selectAll
WebWindows.keyboard.selectPrediction(0);
await WebWindows.keyboard.requestSuggestions(); // Explicit current-Pinyin request
WebWindows.keyboard.commit();
WebWindows.keyboard.cancel();
WebWindows.keyboard.disable();
const snapshot = WebWindows.keyboard.getState();
const device = WebWindows.keyboard.getDeviceProfile(); // UI policy; does not expose raw UA
const unsubscribe = WebWindows.keyboard.subscribe(state => {});
```

Composition stays outside the target until commit. Backspace edits the spelling; Escape cancels; Enter commits raw spelling; Space commits a candidate; digits 1–9 select within the visible page. Left/right arrows edit the spelling cursor while composing and move the target caret otherwise; up/down select candidates, and Page Up/Down change the candidate page. Ctrl+Shift+Space switches between direct English and conversion. Ctrl/Alt/Meta shortcuts remain with the application. Password and one-time-code fields use direct insertion and never provide candidates or expose their values in state.

The normalized event flow is physical key or touch action → focus/type policy → IME composition/candidates or literal insertion → cancellable `beforeinput` → one `input` on the original target. The core's own composition lifecycle is separate from browser native composition. Candidate selection, predictions and async replies are tied to the original target; changing focus, selection, language or spelling invalidates them. A synchronous application `input` handler that changes focus cannot transfer a suffix or prediction into the next field.

## Tablet panels and suggestions

- **Letters:** QWERTY with a permanent literal number row, one-shot Shift, and Caps lock in the function panel. Shift/Caps uppercase letters insert direct Latin text even in Chinese mode.
- **Numbers:** literal digits, ASCII minus and common punctuation. In a `type=number` field, incomplete signs, decimals and exponent suffixes stay outside the control and appear in a pending notice until valid. This preserves the last valid DOM value. Number controls expose no text-selection API, so touch numeric editing appends/deletes at the end; physical input remains native except when finishing a pending touch suffix.
- **Symbols:** four selectable pages including all 32 ASCII punctuation characters, Chinese punctuation, currency, math and shapes.
- **Emoji:** six categories of Unicode text, including joined family and skin-tone sequences. Arrow/deletion uses grapheme boundaries. Device fonts determine artwork; these are not image attachments.
- **Functions:** arrows, document start/end, delete, Tab/next field, Escape, select all, Caps, date, time, weekday and combined date/time. Chinese Pinyin `rq`, `sj`, `xq`, `now` (also `date`, `time`, `week`) offer current local-clock candidates without writing text until selection.

After a Chinese commit, the offline prediction table can offer a continuation suffix, for example `祝你` → `生日快乐`. It uses only the last committed text and a static map; it does not read editor contents or learn typing history. It is a modest continuation feature, not general sentence prediction.

“桌讯联想” is enabled only during eligible Chinese Pinyin composition. A click sends that spelling to `/cloud/desktalk/chatproxy.asp`, with a bounded response, cancellation and timeout. The first three offline choices remain first, followed by validated additional suggestions. The response never commits text automatically. Password/direct-only fields cannot request suggestions, and typing, blur, disable, target removal or sensitivity changes reject stale responses. Errors preserve offline candidates. There are no automatic per-keystroke cloud calls or automatic vocabulary persistence.

The proxy requires the application's existing server/authentication setup. `file://` and the isolated static trial server cannot execute the ASP endpoint. Browser tests mock the provider; a successful live DeskTalk reply has not been claimed. Reviewed vocabulary packs can be added through `WebWindowsKeyboardEngines.registerLexicon(pack)` independently of the UI; see the data README for the schema.

## Android installation

Build the independent debug APK as described in `android-keyboard/README.md`. Install it, open WebWindows Keyboard, tap the system keyboard settings button, enable WebWindows Keyboard and select it from the input-method picker. These choices must be made by the user. The package is `hk.y0.webwindows.keyboard`; the service is `.WebWindowsInputService`.

When selected, this is Android's active input method, including in other applications. It replaces the previous soft keyboard rather than appearing over it. Use the input-method switch key to return to the previous keyboard. Disable the browser touch keyboard when testing the native keyboard so the web `inputmode=none` hint does not suppress the native panel.

The native service commits and composes through `InputConnection`, honors field types and editor actions, and disables landscape fullscreen extraction. Its layout has a compact height for phones and tablets. It does not add a new WebWindows Native Bridge capability or change the existing launcher.

## Verification and limits

Run these targeted browser checks:

```text
node tests/keyboard-engine-smoke.mjs
node tests/keyboard-assistant-smoke.mjs
node tests/keyboard-browser-smoke.mjs
node tests/keyboard-tablet-smoke.mjs
```

The engine suite checks vocabulary, abbreviation, segmentation and pack replacement. The assistant suite uses fake transports/timers to verify request privacy, response validation, cancellation, timeout and offline errors. The browser suites cover composition boundaries, one-time insertion, focus/target destruction, same-origin frames, Write Editor, predictions, async stale replies, actual panel interactions, staged numeric input and phone/tablet geometry. Android checks are separate and were not repeated for this browser iteration.

The Chrome browser suite passed 113 assertions on 2026-10-10, including the desktop taskbar launcher, Write Editor input/dirty tracking, sensitive fields, touch candidate paging and five viewport sizes. The new tablet suite passed 519 assertions covering commands, numeric input, Emoji, predictions, focus transfer, async cancellation, all five panels and actual touch `tap()` events. Its 21 device/preference scenarios cover Android tablets, both iPad identities, phones, touch Windows, mobile flags, missing capabilities, screen size, split-screen/rotation, and persistent system/hide choices. The offline engine passed 35 assertions and the assistant's mocked-transport suite passed. Screenshots include `tmp/keyboard-phone.png`, `tmp/keyboard-tablet.png`, `tmp/keyboard-symbols-1280.png` and `tmp/keyboard-emoji-390.png`. Browser native-composition handoff uses synthetic events; it does not establish OS keyboard suppression on the physical tablet.

The Android APK passed 13 JVM tests, API 35 compilation and signature verification. Actual soft-key taps were also checked in an isolated Android 16 emulator: native EditText produced `hello你好`, a WebView input produced `你好`, and iframe contenteditable showed `nihao` with a candidate before committing exactly `你好`. Android 15+ navigation and setup-page IME insets were repaired from these checks. See `android-keyboard/VERIFICATION.md` for evidence and the final APK checksum. The connected physical tablet was not modified.

Desktop Chrome with simulated mobile viewport/touch is not a substitute for testing Safari or a physical Android WebView. The web keyboard scrolls ordinary documents and iframe contents above its panel, using a temporary spacer outside the editor. An application with an immovable fixed layout may need its own viewport adapter or the system-input route. Native portrait-phone emulator results do not establish browser tablet/landscape or every editor's behavior. The T30A was not ADB-connected during this iteration, so physical-device acceptance and OS keyboard suppression remain pending. The separately authorized scoped deployment includes only the entry page, trial page, five keyboard assets, lexicon README and license.

The offline decoder is bounded and uses word frequency rather than a sentence language model. It has no fuzzy Pinyin, typo correction, personal learning or user dictionary sync; unknown phrases may combine unnaturally and rare single characters may include traditional forms. The next acceptance step is testing all panels and native-keyboard suppression on the physical tablet, followed by testing the existing authenticated DeskTalk endpoint. Further ranking improvements should be based on those input examples.
