package hk.y0.webwindows.keyboard;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.provider.Settings;
import android.text.InputType;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** User-controlled enable/select flow and an entirely local native/WebView compatibility lab. */
public final class SetupActivity extends Activity {
    private TextView status;
    @Override public void onCreate(Bundle savedState) {
        super.onCreate(savedState);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                | (android.os.Build.VERSION.SDK_INT >= 26 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0));
        ScrollView scroll = new ScrollView(this);
        LinearLayout content = new LinearLayout(this); content.setOrientation(LinearLayout.VERTICAL);
        int padding = dp(18); content.setPadding(padding, padding, padding, padding);
        scroll.addView(content); setContentView(scroll);
        if (android.os.Build.VERSION.SDK_INT >= 35) scroll.setOnApplyWindowInsetsListener((view, insets) -> {
            android.graphics.Insets bars = insets.getInsets(android.view.WindowInsets.Type.systemBars());
            int keyboard = insets.getInsets(android.view.WindowInsets.Type.ime()).bottom;
            // With enforced edge-to-edge, resize the scroll viewport using IME insets explicitly.
            scroll.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard));
            return insets;
        });
        text(content, "WebWindows Keyboard", 25);
        text(content, "紧凑离线键盘 · English / 简中拼音 / 日本語かな\n① 在系统设置中启用，② 选择 WebWindows Keyboard。键盘不申请网络权限，不保存输入内容。", 15);
        status = text(content, "", 14);
        button(content, "① 打开系统设置，启用键盘", () -> startActivity(new Intent(Settings.ACTION_INPUT_METHOD_SETTINGS)));
        button(content, "② 选择 WebWindows Keyboard", () -> ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).showInputMethodPicker());
        text(content, "文/A 切换语言；123 切换数字符号；⌄ 隐藏；加高调整尺寸。默认输入法在首次启用时由 Android 系统设置确认。\n简中：输入 nihao，点候选或空格提交“你好”；回车保留拼音。日语：konnichiha → こんにちは，支持片假名候选，暂不支持汉字转换。", 14);
        text(content, "原生输入框", 18);
        edit(content, "单行搜索 / 搜索动作", InputType.TYPE_CLASS_TEXT, EditorInfo.IME_ACTION_SEARCH);
        edit(content, "多行文本 / 换行", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE, EditorInfo.IME_ACTION_NONE);
        edit(content, "密码（直接 ASCII，无候选）", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD, EditorInfo.IME_ACTION_DONE);
        edit(content, "数字", InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL, EditorInfo.IME_ACTION_DONE);
        text(content, "WebView / iframe 测试区", 18);
        WebView web = new WebView(this);
        WebSettings settings = web.getSettings(); settings.setJavaScriptEnabled(false);
        settings.setAllowFileAccess(false); settings.setAllowContentAccess(false); settings.setBlockNetworkLoads(true);
        web.setBackgroundColor(Color.WHITE);
        content.addView(web, new LinearLayout.LayoutParams(-1, dp(450)));
        web.loadDataWithBaseURL("https://keyboard.webwindows.invalid/", "<!doctype html><html><meta name='viewport' content='width=device-width,initial-scale=1'><style>body{font:16px sans-serif;margin:8px}input,textarea,[contenteditable]{box-sizing:border-box;width:100%;min-height:42px;font:18px sans-serif;border:1px solid #9aa9bf;border-radius:6px;margin:6px 0;padding:8px}iframe{width:100%;height:130px;border:1px solid #9aa9bf}label{display:block}</style><label>input<input placeholder='nihao → 你好'></label><label>textarea<textarea placeholder='多行文本'></textarea></label><label>contenteditable<div contenteditable='true' aria-label='WebView rich text'></div></label><label>同源 iframe</label><iframe srcdoc=\"<input aria-label='iframe input' placeholder='iframe input' style='font:18px sans-serif;width:95%;padding:8px'><div contenteditable='true' aria-label='iframe rich text' style='font:18px sans-serif;min-height:42px;border:1px solid #9aa9bf;margin-top:6px;padding:8px'></div>\"></iframe></html>", "text/html", "UTF-8", null);
    }
    @Override protected void onResume() {
        super.onResume(); if (status == null) return;
        InputMethodManager manager = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
        boolean enabled = false;
        for (InputMethodInfo item : manager.getEnabledInputMethodList()) if (getPackageName().equals(item.getPackageName())) enabled = true;
        String selected = Settings.Secure.getString(getContentResolver(), Settings.Secure.DEFAULT_INPUT_METHOD);
        boolean active = selected != null && selected.startsWith(getPackageName() + "/");
        status.setText(active ? "状态：WebWindows Keyboard 已选择" : enabled ? "状态：已启用，请点击②选择" : "状态：尚未启用，请点击①");
    }
    private TextView text(LinearLayout parent, String value, int size) {
        TextView view = new TextView(this); view.setText(value); view.setTextSize(size);
        view.setTextColor(Color.rgb(26, 39, 58)); view.setPadding(0, dp(8), 0, dp(8)); parent.addView(view); return view;
    }
    private void button(LinearLayout parent, String label, Runnable action) {
        Button view = new Button(this); view.setText(label); view.setAllCaps(false);
        parent.addView(view, new LinearLayout.LayoutParams(-1, -2)); view.setOnClickListener(clicked -> action.run());
    }
    private void edit(LinearLayout parent, String hint, int type, int action) {
        EditText view = new EditText(this); view.setHint(hint); view.setInputType(type); view.setImeOptions(action);
        view.setSingleLine((type & InputType.TYPE_TEXT_FLAG_MULTI_LINE) == 0);
        parent.addView(view, new LinearLayout.LayoutParams(-1, -2));
    }
    private int dp(float value) { return Math.round(value * getResources().getDisplayMetrics().density); }
}
