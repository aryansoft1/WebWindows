# Android Keyboard verification — 2026-10-10

## No in-keyboard system switch — 2026-10-12

- Removed the globe key that opened Android's input-method picker from the native keyboard toolbar. The setup activity still offers the initial enable/select steps; Android requires the user to confirm which IME is selected.
- Removed the WebWindows web-keyboard system-switch controls and made the tablet profile start WebWindows input even when an older build saved `choice: system`.
- Follow-up scope correction: the tablet web surface always uses WebWindows and migrates any saved `choice: system` page preference to `web`. This does not change Android's OS-level default IME; first-time use as the native Android keyboard still requires explicit selection in Android Settings. In-keyboard controls for switching away remain removed.
- Offline Java/UI APK build passed with `-SkipNativeBuild`, reusing the already built and present Sime libraries for `arm64-v8a` and `x86_64`. Java compilation, APK manifest checks, debug signature checks and all 14 JVM tests passed.
- APK: `app/build/outputs/apk/debug/app-debug.apk`; SHA-256: `5439e22e6c16fe36458faecd4aa5455550ddf196fa6743232183990a7f62db84`.
- This build was not installed on the connected physical tablet. Android Settings can still change the default IME; a web page or keyboard service cannot lock that OS-level choice.

## Current offline GRU build

APK: `app/build/outputs/apk/debug/app-debug.apk` (local development signature, 66 MiB).

- Android Java sources compile against API 35; JUnit: **OK (14 tests)**, including stale asynchronous candidate rejection.
- Sime/ncnn native decoder compiled for **arm64-v8a** (tablet) and **x86_64** (emulator) with NDK r30. Seven pinned dictionary/GRU assets and both upstream licenses are packaged. User sentence learning is disabled; no network permission is present.
- Resources were compiled with Android Build Tools 36.0.0 against API 35, linked into the APK, aligned and signed. APK manifest and v1/v2/v3 debug signature verification passed.
- APK SHA256: `947d308f5b9fc037593175843a743360ca80ef912ac2f85ac47bcb619e96df63`.

### Isolated runtime attempt

The APK installed on a read-only x86_64 AVD whose fresh data directory was placed under ignored `build/` on E: because C: had 0.72 GiB free. Android enabled and selected `WebWindowsInputService`, and `SetupActivity` launched and displayed the selected-IME state. No command targeted the connected T30A tablet.

The AVD then became unstable: its startup log reported ambiguous `adb -e` selection (“more than one emulator”), an ADB protocol fault and a System UI “isn't responding” dialog. A separate ADB server on port 5038 isolated the emulator from the host devices, but the ANR dialog remained. Therefore the GRU candidate/commit path was **not verified at runtime in this attempt**; no `nihao` output or tablet acceptance is claimed. The captured setup screen is `build/emulator-validation/gru-tablet-landscape.png`.

On this host, `aapt2` sometimes exits with Windows access-violation code `0xC0000005` from the scripted build and can leave an incomplete resource archive. `tools/build-offline.ps1` rejects incomplete output. The APK above was packaged separately after a standalone Build Tools 36.0.0 resource compile produced a complete three-entry archive; `aapt2 link` and APK integrity/signature checks then passed.

## Historical v0.1 (small lexicon) verification — 2026-10-09

Final APK: `app/build/outputs/apk/debug/app-debug.apk` (development signing).

SHA256: `ebc661d2a68289693d647632bf81ba751acd4d2500de79777c50ecf80f5b8ab0`

## Build and core tests

- `tools/build-offline.ps1` used the installed Android SDK 35.0.1 tools, API 35 platform and JBR 21 javac.
- All Android Java sources compiled; resources linked; Dex compilation and alignment succeeded.
- JUnit: **OK (13 tests)**. Covers independent composition, chosen/raw commits, cancel/backspace, paging, language changes, pinyin boundaries, romaji conversion, sensitive editor policy, Unicode surrogate deletion, editor actions and compact layout heights.
- `apksigner verify --verbose`: APK signature schemes **v1, v2 and v3 verified**.
- APK manifest identity is `hk.y0.webwindows.keyboard`, minimum SDK 23, target SDK 35. Exported IME service requires `android.permission.BIND_INPUT_METHOD`. No `INTERNET` permission.
- Gradle itself failed before compilation because the host's JDK 21 selector could not create a loopback pipe. The standard SDK offline route completed without dependency downloads.

## Isolated Android execution

The pre-existing `Medium_Phone_API_36.0` AVD (Android 16, 1080 × 2400) ran with `-read-only -no-snapshot -no-window -no-audio`, fixed port 5562. Every ADB command specified **`-s emulator-5562`**. No connected physical tablet was installed, configured or tested. APK installation, IME enable/select and SetupActivity launch succeeded inside this ephemeral emulator. It was shut down with `adb -s emulator-5562 emu kill`; the process exit was confirmed afterward.

| Actual input check | Observed result | Evidence under ignored `build/emulator-validation/` |
|---|---|---|
| Native EditText: soft taps `hello`, language switch, `nihao`, Space | Exactly `hello你好` | `touch-chinese-commit.xml`, `touch-chinese-composition.png` |
| Local WebView input: wait for its real text InputConnection, soft taps `nihao`, Space | Exactly `你好` | `final-webview-input.xml`, `final-webview-input.png` |
| Local same-origin iframe contenteditable: real rich-text InputConnection, soft taps `nihao` | Underlined preedit `nihao` and candidate `1 你好` | `final-iframe-composition.xml`, `final-iframe-composition.png` |
| Same iframe: soft tap Space | Exactly `你好`, with no raw-pinyin suffix or doubled Chinese | `final-iframe-commit.xml`, `final-iframe-commit.png` |
| Bottom-row navigation overlap and editor visibility | Navigation region separated from keys; focused iframe remains above keyboard | `navigation-fixed-keyboard.png`, `final-iframe-composition.png` |

The emulator tests identified two real Android 15+ edge-to-edge issues: IME navigation insets and SetupActivity scroll viewport IME insets. Both were repaired and checked on the emulator. A transient ADB focus-handoff failure was diagnosed using selection metadata: injecting immediately after a WebView tap can reach the previous input connection before the real editor is ready. Final successful soft-touch tests observed the actual connection (`inputType=0xc0a1` / `0x2c0a1`) first. Temporary diagnostics were removed; composition ownership was not changed based on an unproven hypothesis.

## Remaining device coverage

The actual T30A tablet and production WebWindows Write Editor were not tested with this APK. Portrait phone emulator results do not establish tablet/landscape or other WebView-version behavior. Rotation, physical-device hardware keys, editor-specific send/search actions, selection changes, complex emoji clusters and the full Write Editor still need device acceptance checks. Japanese is kana conversion only; Chinese uses a small offline lexicon.
