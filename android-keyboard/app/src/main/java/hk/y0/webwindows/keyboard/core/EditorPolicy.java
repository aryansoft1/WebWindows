package hk.y0.webwindows.keyboard.core;

/** Kept free of android.jar so edge cases can be verified on a regular JVM. */
public final class EditorPolicy {
    private EditorPolicy() {}
    public static boolean password(int inputType) {
        int type = inputType & 0xf, variation = inputType & 0xff0;
        return type == 1 && (variation == 0x80 || variation == 0x90 || variation == 0xe0)
                || type == 2 && variation == 0x10;
    }
    public static boolean numeric(int inputType) {
        int type = inputType & 0xf;
        return type == 2 || type == 3 || type == 4;
    }
    public static boolean allowComposition(int inputType) {
        int variation = inputType & 0xff0;
        return !password(inputType) && !numeric(inputType) && (inputType & 0xf) == 1
                && variation != 0x20 && variation != 0xd0 && variation != 0x10
                && (inputType & 0x80000) == 0;
    }
    public static int previousCodePointLength(CharSequence text) {
        if (text == null || text.length() == 0) return 0;
        int length = text.length();
        return length >= 2 && Character.isSurrogatePair(text.charAt(length - 2), text.charAt(length - 1)) ? 2 : 1;
    }
    /** -1 means insert newline; constants match EditorInfo but require no android.jar to test. */
    public static int editorAction(int imeOptions, int customActionId, boolean hasCustomLabel) {
        if ((imeOptions & 0x40000000) != 0) return -1;
        if (hasCustomLabel && customActionId != 0) return customActionId;
        int action = imeOptions & 0xff;
        return action == 0 || action == 1 ? -1 : action;
    }
    public static int rowHeightDp(int widthDp, int heightDp, boolean comfortable) {
        int desired = comfortable ? 50 : heightDp < widthDp ? 40 : 46;
        // Keep the editable surface visible even on small landscape displays.
        return Math.min(desired, Math.max(30, (heightDp * 45 / 100 - 38) / 4));
    }
}
