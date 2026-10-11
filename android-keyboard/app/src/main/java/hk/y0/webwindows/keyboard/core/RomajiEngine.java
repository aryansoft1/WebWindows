package hk.y0.webwindows.keyboard.core;

import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Romaji to hiragana/katakana only. This is deliberately not a Japanese kanji converter. */
public final class RomajiEngine {
    private final Map<String, String> kana = new HashMap<>();
    public RomajiEngine() {
        row("", "あいうえお"); row("k", "かきくけこ"); row("s", "さしすせそ");
        row("t", "たちつてと"); row("n", "なにぬねの"); row("h", "はひふへほ");
        row("m", "まみむめも"); row("r", "らりるれろ"); row("g", "がぎぐげご");
        row("z", "ざじずぜぞ"); row("d", "だぢづでど"); row("b", "ばびぶべぼ");
        row("p", "ぱぴぷぺぽ");
        kana.put("ya", "や"); kana.put("yu", "ゆ"); kana.put("yo", "よ");
        kana.put("wa", "わ"); kana.put("wo", "を"); kana.put("wi", "うぃ"); kana.put("we", "うぇ");
        kana.put("shi", "し"); kana.put("chi", "ち"); kana.put("tsu", "つ");
        kana.put("fu", "ふ"); kana.put("ji", "じ"); kana.put("si", "し"); kana.put("ti", "ち");
        kana.put("tu", "つ"); kana.put("hu", "ふ");
        for (String prefix : Arrays.asList("ky", "gy", "ny", "hy", "by", "py", "my", "ry")) {
            String head = kana.get(prefix.substring(0, 1) + "i");
            kana.put(prefix + "a", head + "ゃ"); kana.put(prefix + "u", head + "ゅ"); kana.put(prefix + "o", head + "ょ");
        }
        for (String prefix : Arrays.asList("sh", "sy", "ch", "ty", "j", "jy", "zy")) {
            String head = prefix.startsWith("s") ? "し" : prefix.startsWith("c") || prefix.startsWith("t") ? "ち" : "じ";
            kana.put(prefix + "a", head + "ゃ"); kana.put(prefix + "u", head + "ゅ"); kana.put(prefix + "o", head + "ょ");
        }
        for (String prefix : Arrays.asList("x", "l")) {
            for (int i = 0; i < 5; i++) kana.put(prefix + "aiueo".charAt(i), "ぁぃぅぇぉ".substring(i, i + 1));
            kana.put(prefix + "ya", "ゃ"); kana.put(prefix + "yu", "ゅ"); kana.put(prefix + "yo", "ょ");
            kana.put(prefix + "tsu", "っ"); kana.put(prefix + "tu", "っ");
        }
        kana.put("fa", "ふぁ"); kana.put("fi", "ふぃ"); kana.put("fe", "ふぇ"); kana.put("fo", "ふぉ");
        kana.put("va", "ゔぁ"); kana.put("vi", "ゔぃ"); kana.put("vu", "ゔ"); kana.put("ve", "ゔぇ"); kana.put("vo", "ゔぉ");
        kana.put("-", "ー");
    }
    private void row(String consonant, String characters) {
        for (int i = 0; i < 5; i++) kana.put(consonant + "aiueo".charAt(i), characters.substring(i, i + 1));
    }
    public String hiragana(String raw, boolean finalizeN) {
        String text = raw.toLowerCase(Locale.ROOT);
        StringBuilder output = new StringBuilder();
        for (int index = 0; index < text.length();) {
            char c = text.charAt(index);
            if (c == 'n') {
                if (index + 1 == text.length()) {
                    output.append(finalizeN ? "ん" : "n"); index++; continue;
                }
                char next = text.charAt(index + 1);
                if (next == '\'') { output.append("ん"); index += 2; continue; }
                if (next == 'n') {
                    output.append("ん");
                    // nna = んな; isolated nn = ん.
                    index += index + 2 == text.length() ? 2 : 1; continue;
                }
                if ("aiueoy".indexOf(next) < 0) { output.append("ん"); index++; continue; }
            }
            if (index + 1 < text.length() && c == text.charAt(index + 1)
                    && "bcdfghjklmpqrstvwxyz".indexOf(c) >= 0) {
                output.append("っ"); index++; continue;
            }
            boolean matched = false;
            for (int size = Math.min(4, text.length() - index); size > 0; size--) {
                String syllable = text.substring(index, index + size);
                if (kana.containsKey(syllable)) {
                    output.append(kana.get(syllable)); index += size; matched = true; break;
                }
            }
            if (!matched) { output.append(c); index++; }
        }
        return output.toString();
    }
    public String katakana(String hiragana) {
        StringBuilder output = new StringBuilder();
        for (int i = 0; i < hiragana.length(); i++) {
            char c = hiragana.charAt(i);
            output.append(c >= 'ぁ' && c <= 'ゖ' ? (char) (c + 0x60) : c);
        }
        return output.toString();
    }
    public List<String> candidates(String raw) {
        if (raw.isEmpty()) return Collections.emptyList();
        String h = hiragana(raw, true);
        return Arrays.asList(h, katakana(h), raw);
    }
}
