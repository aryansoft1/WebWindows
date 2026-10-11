package hk.y0.webwindows.keyboard.core;

import org.junit.Test;
import static org.junit.Assert.*;

public final class KeyboardCoreTest {
    private KeyboardSession compose(KeyboardSession.Language language, String text) {
        KeyboardSession session = new KeyboardSession(); session.language(language);
        for (char letter : text.toCharArray()) assertTrue(session.append(letter));
        return session;
    }
    @Test public void chineseCompositionStaysSeparateUntilSingleCommit() {
        KeyboardSession session = compose(KeyboardSession.Language.CHINESE, "nihao");
        assertEquals("nihao", session.preedit()); assertTrue(session.composing());
        assertEquals("你好", session.candidates().get(0));
        assertEquals("你好", session.takePreferred());
        assertFalse(session.composing()); assertTrue(session.candidates().isEmpty());
        assertEquals("", session.takePreferred());
    }
    @Test public void numericCandidateAndPaginationUseCurrentPage() {
        KeyboardSession session = compose(KeyboardSession.Language.CHINESE, "ni");
        assertEquals(2, session.pageCount()); assertEquals("尼", session.takeCandidate(1));
        session = compose(KeyboardSession.Language.CHINESE, "ni"); session.nextPage();
        assertEquals(1, session.page()); assertEquals("霓", session.takeCandidate(0));
        session = compose(KeyboardSession.Language.CHINESE, "ni"); session.nextPage();
        assertEquals("霓", session.takePreferred());
    }
    @Test public void invalidCandidateDoesNotDiscardComposition() {
        KeyboardSession session = compose(KeyboardSession.Language.CHINESE, "nihao");
        assertNull(session.takeCandidate(4)); assertEquals("nihao", session.raw());
    }
    @Test public void asynchronousCandidatesCannotOverwriteNewerComposition() {
        KeyboardSession session = compose(KeyboardSession.Language.CHINESE, "ni");
        long oldVersion = session.candidateVersion();
        assertTrue(session.append('h'));
        assertFalse(session.updateCandidates(oldVersion, "ni", java.util.Arrays.asList("尼")));
        long currentVersion = session.candidateVersion();
        assertTrue(session.updateCandidates(currentVersion, "nih", java.util.Arrays.asList("你好")));
        assertEquals("你好", session.candidates().get(0));
    }
    @Test public void backspaceRefreshesCandidatesAndClearsAtEmpty() {
        KeyboardSession session = compose(KeyboardSession.Language.CHINESE, "nihao");
        assertTrue(session.backspace()); assertEquals("niha", session.raw());
        for (int index = 0; index < 4; index++) session.backspace();
        assertFalse(session.composing()); assertTrue(session.candidates().isEmpty());
        assertFalse(session.backspace());
    }
    @Test public void rawCommitCancelAndLanguageChangeNeverLeakOldState() {
        KeyboardSession session = compose(KeyboardSession.Language.CHINESE, "nihao");
        assertEquals("nihao", session.takeRaw());
        session.append('n'); session.clear(); assertFalse(session.composing());
        session.append('n'); session.language(KeyboardSession.Language.ENGLISH);
        assertFalse(session.composing()); assertFalse(session.append('a'));
        session.cycleLanguage(); assertEquals(KeyboardSession.Language.CHINESE, session.language());
    }
    @Test public void pinyinHandlesSyllableBoundariesAndUnknownSequences() {
        PinyinEngine engine = new PinyinEngine();
        assertEquals("你好", engine.candidates("ni'hao").get(0));
        assertEquals("西安", engine.candidates("xi'an").get(0));
        assertEquals("你好吗", engine.candidates("nihaoma").get(0));
        assertEquals("输入法", engine.candidates("shurufa").get(0));
        assertTrue(engine.candidates("qwerty").isEmpty());
    }
    @Test public void boundedCompositionDoesNotGrowWithoutLimit() {
        KeyboardSession session = new KeyboardSession(); session.language(KeyboardSession.Language.CHINESE);
        assertFalse(session.append('\''));
        for (int index = 0; index < KeyboardSession.MAX_COMPOSITION; index++) assertTrue(session.append('n'));
        assertFalse(session.append('n')); assertEquals(KeyboardSession.MAX_COMPOSITION, session.raw().length());
    }
    @Test public void japaneseKanaSupportsNAndDoubleConsonants() {
        RomajiEngine engine = new RomajiEngine();
        assertEquals("こんにちは", engine.hiragana("konnichiha", true));
        assertEquals("がっこう", engine.hiragana("gakkou", true));
        assertEquals("しんよう", engine.hiragana("shin'you", true));
        assertEquals("にほn", engine.hiragana("nihon", false));
        assertEquals("にほん", engine.hiragana("nihon", true));
        assertEquals("ん", engine.hiragana("nn", true));
        assertEquals("キャット", engine.katakana(engine.hiragana("kyatto", true)));
    }
    @Test public void japaneseCandidatesIncludeHiraganaKatakanaAndRaw() {
        KeyboardSession session = compose(KeyboardSession.Language.JAPANESE, "nihon");
        assertEquals("にほn", session.preedit()); assertEquals("にほん", session.candidates().get(0));
        assertEquals("ニホン", session.takeCandidate(1)); assertFalse(session.composing());
    }
    @Test public void privateFieldsCannotRunLanguageComposition() {
        int[] passwords = {0x81, 0x91, 0xe1, 0x12};
        for (int inputType : passwords) {
            assertTrue(EditorPolicy.password(inputType)); assertFalse(EditorPolicy.allowComposition(inputType));
        }
        assertFalse(EditorPolicy.allowComposition(0x21)); // email
        assertFalse(EditorPolicy.allowComposition(0x11)); // URI
        assertFalse(EditorPolicy.allowComposition(0x80001)); // no suggestions
        assertTrue(EditorPolicy.allowComposition(0x20001)); // multiline plain text
        assertTrue(EditorPolicy.numeric(2)); assertTrue(EditorPolicy.numeric(3));
    }
    @Test public void unicodeDeletionNeverSplitsSurrogatePair() {
        assertEquals(2, EditorPolicy.previousCodePointLength("😀"));
        assertEquals(1, EditorPolicy.previousCodePointLength("你好"));
        assertEquals(1, EditorPolicy.previousCodePointLength("a"));
        assertEquals(0, EditorPolicy.previousCodePointLength(""));
    }
    @Test public void enterUsesEditorActionOrNewlineIncludingCustomAndMultiline() {
        for (int action : new int[]{2, 3, 4, 5, 6, 7}) assertEquals(action, EditorPolicy.editorAction(action, 0, false));
        assertEquals(-1, EditorPolicy.editorAction(0, 0, false));
        assertEquals(-1, EditorPolicy.editorAction(1, 0, false));
        assertEquals(-1, EditorPolicy.editorAction(0x40000004, 0, false));
        assertEquals(81, EditorPolicy.editorAction(3, 81, true));
        assertEquals(-1, EditorPolicy.editorAction(0x40000003, 81, true));
    }
    @Test public void keyboardHeightIsCompactAcrossPhoneTabletAndLandscape() {
        assertEquals(46, EditorPolicy.rowHeightDp(393, 800, false));
        assertEquals(40, EditorPolicy.rowHeightDp(1200, 800, false));
        assertTrue(EditorPolicy.rowHeightDp(800, 393, false) * 4 + 38 <= 393 * 0.45);
        assertTrue(EditorPolicy.rowHeightDp(393, 800, true) > EditorPolicy.rowHeightDp(393, 800, false));
    }
}
