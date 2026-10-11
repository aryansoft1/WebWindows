# WebWindows Keyboard for Android

Independent Android input method, packaged alongside the web keyboard source. It does not require a new WebView bridge or changes to the launcher APK. Package: `hk.y0.webwindows.keyboard`; service: `hk.y0.webwindows.keyboard/.WebWindowsInputService`; setup activity: `.SetupActivity`.

## Build and install

Use JDK 17 or later, Android SDK 35, NDK `30.0.16248370` (r30), and CMake 3.22.1. First run `powershell -File tools/prepare-ime.ps1`; it checks out pinned Sime/ncnn revisions and verifies the seven offline Pinyin model assets before staging them under ignored `build/`. Then configure `ANDROID_HOME` and `JAVA_HOME` and run `gradlew.bat :app:testDebugUnitTest :app:assembleDebug`. The installable development APK is `app/build/outputs/apk/debug/app-debug.apk`. Debug APKs are for local testing and are not a signed store release.

An offline APK packager is also available: `powershell -File tools/build-offline.ps1 -SdkPath "D:\Program Files\AndroidSDK" -JavaPath "D:\Program Files\Android\Android Studio\jbr"`. It runs the JVM tests, builds the native decoder for arm64 and x86_64 with the selected NDK/CMake, packages/signs the APK with the standard Android debug keystore, and verifies its manifest and signature. Pass `-NdkPath` / `-CMakePath` if they are outside the SDK. The model and dependency sources are acquired once by `prepare-ime.ps1`; all generated outputs remain under ignored `build/` and `app/build/` directories.

For UI or service-only edits when both native libraries are already present under `build/native/`, pass `-SkipNativeBuild` to reuse them. The packager still checks both ABI libraries, runs the JVM tests, compiles the Android Java sources and rebuilds/verifies the APK.

Install that APK on the intended Android phone/tablet. Open **WebWindows Keyboard**, tap **①** to enable it in Android's input-method settings, then **②** to open the system keyboard picker and select it. Selection is always performed by the user; no secure-setting permissions or silent default change are requested. The setup screen includes native text, multiline, password and numeric fields, plus local WebView input/textarea/contenteditable/iframe fields.

## Input controls

- `文/A`: English → 简中拼音 → 日本語かな. Default is English. The same keyboard works in native editors and in WebView through the standard Android `InputConnection`.
- `123` / `ABC`: numbers/symbols or letters; `1/2` / `2/2` switches symbol rows. Shift affects English letters.
- Chinese Pinyin candidates use Sime's offline dictionary plus its local GRU sentence ranker; a small built-in lexicon provides immediate candidates while the model initializes or decodes. Space chooses the top-ranked candidate; tap any visible candidate to choose it. Page buttons show up to three pages. `×` discards the active composition.
- Chinese Enter commits the original pinyin. Japanese Enter commits kana. After composition is confirmed, Enter respects the editor's search/send/next/done action or inserts a newline.
- `←` / `→` commits pending composition and moves the editor's caret. Backspace deletes the selection, active composition, or preceding Unicode code point without splitting surrogate pairs. Hold Backspace to repeat.
- `紧凑` / `加高` adjusts the row height. Default is about 198dp on a landscape tablet, including the toolbar and excluding system navigation; phone portrait is about 222dp. Small landscape displays reduce row height to preserve the editor. Fullscreen extraction is disabled.
- `⌄` hides the keyboard. The keyboard surface has no control for switching back to another IME; Android still requires the user to enable and initially select WebWindows Keyboard in system settings.
- While selected in Chinese/Japanese mode, physical letter keys use the same engine; Space, Enter, Backspace, Escape, 1–9 and Page Down control composition. English mode, passwords, Ctrl/Alt/Meta shortcuts and unknown keys use the editor/system fallback.

## Composition and privacy

`KeyboardSession` owns uncommitted text and candidates. The service writes the uncommitted preview using `setComposingText`; confirming a candidate replaces that preview once using `commitText`. Cursor moves, editor changes, keyboard hiding, and service destruction clear session ownership; stale state cannot be committed to another field. Ending an editor preserves its visible unfinished preview as plain text. No input text is persisted, transmitted or learned. The manifest requests no network or storage permissions; only row-size preference is saved. Password, numeric, email, URI and `NO_SUGGESTIONS` fields use direct input without composition/candidates.

## Current scope and verification

English/numbers/symbols are direct input. Simplified Chinese decoding is offline and uses the pinned Sime dictionary and GRU reranker; its project reports 64.74% full-sentence Top-1 on one fixed full-Pinyin test set, which is not a guarantee for every user or phrase. WebWindows sends only the active Pinyin composition to the decoder; it does not read surrounding editor text. Selection history and user-dictionary learning remain disabled, and no typed text is saved. Japanese still converts romaji to hiragana/katakana, including small kana, doubled consonants and n; it does not perform kanji conversion. No language pack downloads, speech, clipboard reading or emoji panel are present. Backspace is Unicode-code-point safe; extended emoji grapheme clusters may require multiple presses.

JVM tests cover composition/commit/cancel, paging, invalid choices, stale asynchronous candidate results, language changes, max length, Chinese boundaries, Japanese conversions, sensitive-field rules, Unicode surrogate deletion, editor actions and responsive heights. The previous Android 16/API 36 AVD run verified the keyboard layout and composition connection with the earlier small lexicon. The GRU-enabled APK was installed and its IME selected on a fresh isolated API 36 emulator, but a System UI/ADB failure prevented a Pinyin key-entry check; no new GRU runtime result is claimed. The connected physical tablet remains untouched. See [VERIFICATION.md](VERIFICATION.md) for the latest build and device evidence.

ADB automation must observe the focused editable and its real `EditorInfo` before typing: a WebView first reports a transient `inputType=0`, then its real text connection (`0xc0a1` for the test input, `0x2c0a1` for the rich editor). Immediately injecting keys after a tap can still reach the preceding editor during this OS/WebView handoff. The successful tests used observed connection readiness and actual soft-key taps, not a fixed long sleep. No speculative composition-ownership changes or input-content diagnostics remain in the service.

Build/emulator tests do not establish behavior on a particular physical device/editor. Real-device installation and testing must be done by the user; this task does not automatically install or change the default keyboard on connected tablets. Verify WebWindows Write Editor (`#editor`), selection replacement, quick focus switches, rotate, hide/reopen and search/send actions on the intended hardware before relying on it for editing.
