package hk.y0.webwindows.keyboard;

import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.inputmethodservice.InputMethodService;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.widget.Button;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.List;
import java.util.Locale;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.Future;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

import hk.y0.webwindows.keyboard.core.EditorPolicy;
import hk.y0.webwindows.keyboard.core.KeyboardSession;
import hk.y0.webwindows.keyboard.engine.SimePinyinDecoder;

/** Native IME using the editor's standard InputConnection, including WebView and iframe editors. */
public final class WebWindowsInputService extends InputMethodService {
    private static final int INK = Color.rgb(26, 39, 58);
    private static final int BLUE = Color.rgb(25, 98, 205);
    private final KeyboardSession session = new KeyboardSession();
    private final Handler repeatHandler = new Handler(Looper.getMainLooper());
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final SimePinyinDecoder smartPinyin = new SimePinyinDecoder();
    private ThreadPoolExecutor imeWorker;
    private Future<?> candidateDecodeTask;
    private LinearLayout root, toolbar, keyArea;
    private EditorInfo editor;
    private boolean shift, symbols, alternateSymbols, comfortable, composingAllowed, numeric;
    private int rowHeight;
    private boolean backspaceHeld;
    private final Set<Integer> consumedHardwareKeys = new HashSet<>();
    private final Runnable repeatDelete = new Runnable() {
        @Override public void run() {
            if (!backspaceHeld) return;
            backspace(); repeatHandler.postDelayed(this, 65);
        }
    };

    @Override public boolean onEvaluateFullscreenMode() { return false; }

    @Override public void onCreate() {
        super.onCreate();
        imeWorker = new ThreadPoolExecutor(1, 1, 0L, TimeUnit.MILLISECONDS,
                new LinkedBlockingQueue<>(), runnable -> {
            Thread thread = new Thread(runnable, "webwindows-pinyin");
            thread.setDaemon(true);
            return thread;
        });
        imeWorker.execute(() -> {
            boolean ready = smartPinyin.initialize(getApplicationContext());
            if (ready) mainHandler.post(this::requestSmartCandidates);
        });
    }

    @Override public View onCreateInputView() {
        comfortable = getSharedPreferences("keyboard-layout", MODE_PRIVATE).getBoolean("comfortable", false);
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(230, 237, 246));
        root.setPadding(dp(4), dp(3), dp(4), dp(3));
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            int navigation = Build.VERSION.SDK_INT >= 30
                    ? insets.getInsets(android.view.WindowInsets.Type.navigationBars()).bottom
                    : insets.getSystemWindowInsetBottom();
            // Android 15+ draws IMEs edge-to-edge; keep gesture/3-button navigation off the keys.
            view.setPadding(dp(4), dp(3), dp(4), dp(3) + navigation);
            return insets;
        });
        if (Build.VERSION.SDK_INT >= 26 && getWindow() != null && getWindow().getWindow() != null)
            getWindow().getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        root.setLayoutParams(new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        toolbar = new LinearLayout(this);
        toolbar.setGravity(Gravity.CENTER_VERTICAL);
        root.addView(toolbar, new LinearLayout.LayoutParams(-1, dp(34)));
        keyArea = new LinearLayout(this); keyArea.setOrientation(LinearLayout.VERTICAL);
        root.addView(keyArea, new LinearLayout.LayoutParams(-1, -2));
        root.addOnAttachStateChangeListener(new View.OnAttachStateChangeListener() {
            @Override public void onViewAttachedToWindow(View view) {}
            @Override public void onViewDetachedFromWindow(View view) { stopRepeat(); }
        });
        rebuildKeys(); renderToolbar(); return root;
    }

    @Override public void onStartInput(EditorInfo info, boolean restarting) {
        super.onStartInput(info, restarting);
        cancelSmartCandidates(); finishPreedit();
        session.clear(); stopRepeat(); consumedHardwareKeys.clear(); editor = info;
        numeric = EditorPolicy.numeric(info.inputType);
        composingAllowed = EditorPolicy.allowComposition(info.inputType);
        symbols = numeric; alternateSymbols = false; shift = false;
        rebuildKeys(); renderToolbar();
    }

    @Override public void onFinishInput() {
        cancelSmartCandidates(); finishPreedit(); session.clear(); stopRepeat(); editor = null;
        renderToolbar(); super.onFinishInput();
    }

    @Override public void onFinishInputView(boolean finishingInput) {
        cancelSmartCandidates(); finishPreedit(); session.clear(); stopRepeat(); renderToolbar();
        super.onFinishInputView(finishingInput);
    }

    @Override public void onDestroy() {
        stopRepeat(); cancelSmartCandidates();
        if (imeWorker != null) imeWorker.shutdownNow();
        super.onDestroy();
    }

    @Override public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (!composingAllowed || session.language() == KeyboardSession.Language.ENGLISH
                || event.isCtrlPressed() || event.isAltPressed() || event.isMetaPressed())
            return super.onKeyDown(keyCode, event);
        boolean handled = false;
        int unicode = event.getUnicodeChar();
        if (unicode >= 'a' && unicode <= 'z' || unicode >= 'A' && unicode <= 'Z'
                || unicode == '\'' || unicode == '-' && session.language() == KeyboardSession.Language.JAPANESE) {
            letter(String.valueOf((char) Character.toLowerCase(unicode))); handled = true;
        } else if (session.composing()) {
            if (keyCode == KeyEvent.KEYCODE_SPACE) { space(); handled = true; }
            else if (keyCode == KeyEvent.KEYCODE_ENTER) { enter(); handled = true; }
            else if (keyCode == KeyEvent.KEYCODE_DEL) { backspace(); handled = true; }
            else if (keyCode == KeyEvent.KEYCODE_ESCAPE) { cancel(); handled = true; }
            else if (unicode >= '1' && unicode <= '9') { candidate(unicode - '1'); handled = true; }
            else if (keyCode == KeyEvent.KEYCODE_PAGE_DOWN || keyCode == KeyEvent.KEYCODE_DPAD_DOWN) {
                session.nextPage(); renderToolbar(); handled = true;
            } else if (keyCode == KeyEvent.KEYCODE_DPAD_LEFT || keyCode == KeyEvent.KEYCODE_DPAD_RIGHT) commitPreferred();
            else if (unicode > 0) commitPreferred();
        }
        if (handled) { consumedHardwareKeys.add(keyCode); return true; }
        return super.onKeyDown(keyCode, event);
    }

    @Override public boolean onKeyUp(int keyCode, KeyEvent event) {
        if (consumedHardwareKeys.remove(keyCode)) return true;
        return super.onKeyUp(keyCode, event);
    }

    @Override public void onConfigurationChanged(Configuration configuration) {
        super.onConfigurationChanged(configuration);
        rebuildKeys(); renderToolbar();
    }

    @Override public void onUpdateSelection(int oldStart, int oldEnd, int newStart, int newEnd,
                                             int composingStart, int composingEnd) {
        super.onUpdateSelection(oldStart, oldEnd, newStart, newEnd, composingStart, composingEnd);
        if (session.composing() && (composingEnd == -1 || newStart != composingEnd || newEnd != composingEnd)) {
            // A cursor move or an editor-side edit ends ownership; never replace an old range later.
            cancelSmartCandidates(); finishPreedit(); session.clear(); renderToolbar();
        }
    }

    private void finishPreedit() {
        InputConnection connection = getCurrentInputConnection();
        if (session.composing() && connection != null) connection.finishComposingText();
    }

    private void letter(String value) {
        InputConnection connection = getCurrentInputConnection();
        if (connection == null) return;
        char character = value.charAt(0);
        if (composingAllowed && session.language() != KeyboardSession.Language.ENGLISH
                && ((character >= 'a' && character <= 'z') || character == '\''
                || character == '-' && session.language() == KeyboardSession.Language.JAPANESE)) {
            if (!session.append(character)) {
                if (session.raw().length() >= KeyboardSession.MAX_COMPOSITION) {
                    commitPreferred(); session.append(character);
                } else return;
            }
            connection.setComposingText(session.preedit(), 1);
            renderToolbar(); requestSmartCandidates(); return;
        }
        if (session.composing()) commitPreferred();
        connection.commitText(shift && character >= 'a' && character <= 'z' ? value.toUpperCase(Locale.ROOT) : value, 1);
        if (shift) { shift = false; rebuildKeys(); }
    }

    private void candidate(int index) {
        cancelSmartCandidates();
        InputConnection connection = getCurrentInputConnection();
        String chosen = session.takeCandidate(index);
        if (chosen != null && connection != null) {
            connection.commitText(chosen, 1); connection.finishComposingText();
        }
        renderToolbar();
    }

    private void commitPreferred() {
        if (!session.composing()) return;
        cancelSmartCandidates();
        InputConnection connection = getCurrentInputConnection();
        String value = session.takePreferred();
        if (connection != null) { connection.commitText(value, 1); connection.finishComposingText(); }
        renderToolbar();
    }

    private void commitRaw() {
        if (!session.composing()) return;
        cancelSmartCandidates();
        InputConnection connection = getCurrentInputConnection();
        String value = session.takeRaw();
        if (connection != null) { connection.commitText(value, 1); connection.finishComposingText(); }
        renderToolbar();
    }

    private void cancel() {
        if (!session.composing()) return;
        cancelSmartCandidates();
        session.clear();
        InputConnection connection = getCurrentInputConnection();
        if (connection != null) { connection.commitText("", 1); connection.finishComposingText(); }
        renderToolbar();
    }

    private void requestSmartCandidates() {
        if (imeWorker == null || imeWorker.isShutdown() || !smartPinyin.isReady() || !session.composing()
                || session.language() != KeyboardSession.Language.CHINESE) return;
        final String pinyin = session.raw();
        final long version = session.candidateVersion();
        cancelSmartCandidates();
        candidateDecodeTask = imeWorker.submit(() -> {
            List<String> ranked = smartPinyin.candidates(pinyin);
            if (ranked.isEmpty() || Thread.currentThread().isInterrupted()) return;
            mainHandler.post(() -> {
                if (imeWorker != null && !imeWorker.isShutdown()
                        && session.updateCandidates(version, pinyin, ranked)) renderToolbar();
            });
        });
    }

    private void cancelSmartCandidates() {
        if (candidateDecodeTask == null) return;
        candidateDecodeTask.cancel(true);
        if (imeWorker != null) imeWorker.remove((Runnable) candidateDecodeTask);
        candidateDecodeTask = null;
    }

    private void backspace() {
        InputConnection connection = getCurrentInputConnection();
        if (connection == null) return;
        if (session.backspace()) {
            if (session.composing()) connection.setComposingText(session.preedit(), 1);
            else { connection.commitText("", 1); connection.finishComposingText(); }
            renderToolbar(); requestSmartCandidates(); return;
        }
        CharSequence selection = connection.getSelectedText(0);
        if (selection != null && selection.length() > 0) { connection.commitText("", 1); return; }
        if (Build.VERSION.SDK_INT >= 24 && connection.deleteSurroundingTextInCodePoints(1, 0)) return;
        int units = EditorPolicy.previousCodePointLength(connection.getTextBeforeCursor(2, 0));
        if (units > 0) connection.deleteSurroundingText(units, 0);
        else sendKey(KeyEvent.KEYCODE_DEL);
    }

    private void space() {
        if (session.composing()) commitPreferred();
        else {
            InputConnection connection = getCurrentInputConnection();
            if (connection != null) connection.commitText(" ", 1);
        }
    }

    private void enter() {
        if (session.composing()) {
            // Chinese Enter preserves the typed pinyin, matching the web core's explicit raw commit.
            if (session.language() == KeyboardSession.Language.CHINESE) commitRaw(); else commitPreferred();
            return;
        }
        InputConnection connection = getCurrentInputConnection();
        if (connection == null) return;
        int action = editor == null ? -1 : EditorPolicy.editorAction(editor.imeOptions, editor.actionId, editor.actionLabel != null);
        if (action != -1 && connection.performEditorAction(action)) return;
        if (editor != null && editor.inputType == 0) sendKey(KeyEvent.KEYCODE_ENTER);
        else connection.commitText("\n", 1);
    }

    private void move(int code) { commitPreferred(); sendKey(code); }
    private void sendKey(int code) {
        InputConnection connection = getCurrentInputConnection();
        if (connection != null) {
            connection.sendKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, code));
            connection.sendKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, code));
        }
    }

    private void switchLanguage() {
        commitPreferred(); session.cycleLanguage(); shift = false;
        rebuildKeys(); renderToolbar();
    }

    private String languageName() {
        if (!composingAllowed) return EditorPolicy.password(editor == null ? 0 : editor.inputType) ? "密码 · ABC" : "ABC";
        return session.language() == KeyboardSession.Language.CHINESE ? "简中 · 拼音"
                : session.language() == KeyboardSession.Language.JAPANESE ? "日本語 · かな" : "English";
    }

    private void rebuildKeys() {
        if (keyArea == null) return;
        Configuration config = getResources().getConfiguration();
        rowHeight = EditorPolicy.rowHeightDp(config.screenWidthDp, config.screenHeightDp, comfortable);
        keyArea.removeAllViews();
        if (symbols) {
            addCharacters("1234567890");
            addCharacters(alternateSymbols ? "[]{}<>^|~" : "@#$%&*()-");
            LinearLayout row = newRow();
            addKey(row, alternateSymbols ? "1/2" : "2/2", 1.25f, () -> { alternateSymbols = !alternateSymbols; rebuildKeys(); }, true);
            for (String value : (alternateSymbols ? new String[]{"_", "=", "+", "\\", "/", "`", "\""} : new String[]{"!", "?", ":", ";", "'", "\"", "/"}))
                addKey(row, value, 1, () -> letter(value), false);
            addBackspace(row);
        } else {
            addCharacters("qwertyuiop"); addCharacters("asdfghjkl");
            LinearLayout row = newRow();
            addKey(row, shift ? "⇧ •" : "⇧", 1.35f, () -> { shift = !shift; rebuildKeys(); }, true);
            for (char c : "zxcvbnm".toCharArray()) {
                String value = String.valueOf(c);
                addKey(row, shift ? value.toUpperCase(Locale.ROOT) : value, 1, () -> letter(value), false);
            }
            addBackspace(row);
        }
        LinearLayout bottom = newRow();
        addKey(bottom, symbols ? "ABC" : "123", 1.25f, () -> { commitPreferred(); symbols = !symbols; rebuildKeys(); renderToolbar(); }, true);
        addKey(bottom, "文/A", 1.25f, this::switchLanguage, true);
        addKey(bottom, ",", 0.8f, () -> letter(","), false);
        addKey(bottom, languageName(), 3.8f, this::space, false);
        addKey(bottom, ".", 0.8f, () -> letter("."), false);
        addKey(bottom, enterLabel(), 1.5f, this::enter, true);
    }

    private String enterLabel() {
        int action = editor == null ? 0 : editor.imeOptions & EditorInfo.IME_MASK_ACTION;
        if (editor != null && (editor.imeOptions & EditorInfo.IME_FLAG_NO_ENTER_ACTION) != 0) return "↵";
        if (action == EditorInfo.IME_ACTION_SEARCH) return "搜索";
        if (action == EditorInfo.IME_ACTION_SEND) return "发送";
        if (action == EditorInfo.IME_ACTION_GO) return "前往";
        if (action == EditorInfo.IME_ACTION_NEXT) return "下一项";
        if (action == EditorInfo.IME_ACTION_DONE) return "完成";
        return "↵";
    }

    private void addCharacters(String characters) {
        LinearLayout row = newRow();
        for (char c : characters.toCharArray()) {
            String value = String.valueOf(c);
            addKey(row, shift ? value.toUpperCase(Locale.ROOT) : value, 1, () -> letter(value), false);
        }
    }

    private LinearLayout newRow() {
        LinearLayout row = new LinearLayout(this); row.setGravity(Gravity.CENTER);
        keyArea.addView(row, new LinearLayout.LayoutParams(-1, dp(rowHeight)));
        return row;
    }

    private Button addKey(LinearLayout row, String label, float weight, Runnable action, boolean special) {
        Button key = makeButton(label, special);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(0, -1, weight);
        params.setMargins(dp(2), dp(2), dp(2), dp(2)); row.addView(key, params);
        key.setOnClickListener(view -> action.run()); return key;
    }

    private Button makeButton(String label, boolean special) {
        Button key = new Button(this);
        key.setText(label); key.setAllCaps(false); key.setTextColor(special ? BLUE : INK);
        key.setTextSize(label.length() > 4 ? 12 : label.length() > 2 ? 14 : 20);
        key.setMinWidth(0); key.setMinimumWidth(0); key.setMinHeight(0); key.setMinimumHeight(0);
        key.setPadding(dp(1), 0, dp(1), 0); key.setFocusable(false); key.setFocusableInTouchMode(false);
        key.setContentDescription(label); key.setElevation(dp(1));
        GradientDrawable shape = new GradientDrawable(); shape.setCornerRadius(dp(8));
        shape.setColor(special ? Color.rgb(211, 225, 246) : Color.WHITE);
        key.setBackground(shape); return key;
    }

    private void addBackspace(LinearLayout row) {
        Button key = addKey(row, "⌫", 1.35f, this::backspace, true);
        key.setContentDescription("删除 / Backspace");
        key.setOnTouchListener((view, event) -> {
            if (event.getActionMasked() == MotionEvent.ACTION_DOWN) {
                stopRepeat(); backspaceHeld = true; repeatHandler.postDelayed(repeatDelete, 420);
            } else if (event.getActionMasked() == MotionEvent.ACTION_UP || event.getActionMasked() == MotionEvent.ACTION_CANCEL) stopRepeat();
            return false;
        });
    }
    private void stopRepeat() { backspaceHeld = false; repeatHandler.removeCallbacks(repeatDelete); }

    private void renderToolbar() {
        if (toolbar == null) return;
        toolbar.removeAllViews();
        if (session.composing()) {
            TextView preedit = new TextView(this); preedit.setText(session.raw()); preedit.setTextColor(INK);
            preedit.setTextSize(13); preedit.setMaxLines(1); preedit.setPadding(dp(5), 0, dp(5), 0);
            toolbar.addView(preedit, new LinearLayout.LayoutParams(dp(80), -2));
            HorizontalScrollView scroller = new HorizontalScrollView(this); scroller.setHorizontalScrollBarEnabled(false);
            LinearLayout candidateRow = new LinearLayout(this);
            List<String> values = session.visibleCandidates();
            if (values.isEmpty()) {
                Button raw = makeButton(session.preedit(), true); raw.setTextSize(16);
                candidateRow.addView(raw, new LinearLayout.LayoutParams(-2, -1)); raw.setOnClickListener(view -> commitPreferred());
            } else for (int index = 0; index < values.size(); index++) {
                final int chosen = index;
                Button button = makeButton((index + 1) + " " + values.get(index), index == 0); button.setTextSize(16);
                button.setPadding(dp(10), 0, dp(10), 0);
                LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-2, -1); params.setMargins(dp(2), dp(1), dp(2), dp(1));
                candidateRow.addView(button, params); button.setOnClickListener(view -> candidate(chosen));
            }
            scroller.addView(candidateRow, new ViewGroup.LayoutParams(-2, -1));
            toolbar.addView(scroller, new LinearLayout.LayoutParams(0, -1, 1));
            if (session.pageCount() > 1) toolbarKey((session.page() + 1) + "/" + session.pageCount(), () -> { session.nextPage(); renderToolbar(); });
            toolbarKey("×", this::cancel);
        } else {
            TextView brand = new TextView(this); brand.setText("WebWindows"); brand.setTextSize(13);
            brand.setTypeface(Typeface.DEFAULT, Typeface.BOLD); brand.setTextColor(INK); brand.setPadding(dp(5), 0, dp(2), 0);
            toolbar.addView(brand, new LinearLayout.LayoutParams(0, -2, 1));
            toolbarKey("←", () -> move(KeyEvent.KEYCODE_DPAD_LEFT));
            toolbarKey("→", () -> move(KeyEvent.KEYCODE_DPAD_RIGHT));
            toolbarKey(comfortable ? "紧凑" : "加高", () -> {
                comfortable = !comfortable;
                getSharedPreferences("keyboard-layout", MODE_PRIVATE).edit().putBoolean("comfortable", comfortable).apply();
                rebuildKeys(); renderToolbar();
            });
            toolbarKey("⌄", () -> requestHideSelf(0));
        }
    }
    private void toolbarKey(String label, Runnable action) {
        Button key = makeButton(label, true); key.setTextSize(13);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(dp(42), -1); params.setMargins(dp(2), dp(1), dp(2), dp(1));
        toolbar.addView(key, params); key.setOnClickListener(view -> action.run());
    }
    private int dp(float value) { return Math.round(getResources().getDisplayMetrics().density * value); }
}
