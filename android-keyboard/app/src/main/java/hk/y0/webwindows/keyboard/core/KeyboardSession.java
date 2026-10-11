package hk.y0.webwindows.keyboard.core;

import java.util.Collections;
import java.util.List;

/** Editor-independent composition/candidate state. UI and InputConnection live outside this class. */
public final class KeyboardSession {
    public enum Language { ENGLISH, CHINESE, JAPANESE }
    public static final int PAGE_SIZE = 9;
    public static final int MAX_COMPOSITION = 64;
    private final PinyinEngine pinyin = new PinyinEngine();
    private final RomajiEngine romaji = new RomajiEngine();
    private Language language = Language.ENGLISH;
    private String raw = "";
    private List<String> candidates = Collections.emptyList();
    private int page;
    private long candidateVersion;

    public Language language() { return language; }
    public void language(Language value) { clear(); language = value; }
    public void cycleLanguage() { language(Language.values()[(language.ordinal() + 1) % Language.values().length]); }
    public String raw() { return raw; }
    public boolean composing() { return !raw.isEmpty(); }
    public String preedit() { return language == Language.JAPANESE ? romaji.hiragana(raw, false) : raw; }
    public List<String> candidates() { return candidates; }
    public int page() { return page; }
    public long candidateVersion() { return candidateVersion; }
    public int pageCount() { return Math.max(1, (candidates.size() + PAGE_SIZE - 1) / PAGE_SIZE); }
    public List<String> visibleCandidates() {
        int start = page * PAGE_SIZE;
        return candidates.subList(start, Math.min(candidates.size(), start + PAGE_SIZE));
    }
    public void nextPage() { page = (page + 1) % pageCount(); }
    public boolean append(char letter) {
        if (language == Language.ENGLISH || raw.length() >= MAX_COMPOSITION) return false;
        if (!(letter >= 'a' && letter <= 'z') && letter != '\'' && !(language == Language.JAPANESE && letter == '-')) return false;
        if (letter == '\'' && (raw.isEmpty() || raw.endsWith("'"))) return false;
        raw += letter; refresh(); return true;
    }
    public boolean backspace() {
        if (raw.isEmpty()) return false;
        raw = raw.substring(0, raw.length() - 1); refresh(); return true;
    }
    public String takeCandidate(int indexOnPage) {
        int index = page * PAGE_SIZE + indexOnPage;
        if (index < 0 || index >= candidates.size()) return null;
        String value = candidates.get(index); clear(); return value;
    }
    public String takePreferred() {
        String value = candidates.isEmpty() ? (language == Language.JAPANESE ? romaji.hiragana(raw, true) : raw) : candidates.get(page * PAGE_SIZE);
        clear(); return value;
    }
    public String takeRaw() { String value = raw; clear(); return value; }
    public void clear() { raw = ""; candidates = Collections.emptyList(); page = 0; candidateVersion++; }

    /** Publish asynchronous engine results only while they still belong to this composition. */
    public boolean updateCandidates(long expectedVersion, String expectedRaw, List<String> values) {
        if (expectedVersion != candidateVersion || !raw.equals(expectedRaw)
                || language != Language.CHINESE || values == null || values.isEmpty()) return false;
        candidates = Collections.unmodifiableList(new java.util.ArrayList<>(values));
        page = 0;
        return true;
    }

    private void refresh() {
        page = 0; candidateVersion++;
        candidates = language == Language.CHINESE ? pinyin.candidates(raw)
                : language == Language.JAPANESE ? romaji.candidates(raw) : Collections.emptyList();
    }
}
