package hk.y0.webwindows.keyboard.engine;

import android.content.Context;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;

/** Offline Sime dictionary + GRU candidate decoder. All methods are called on one worker thread. */
public final class SimePinyinDecoder {
    private static final String ASSET_DIRECTORY = "ime/";
    private static final String[] MODEL_FILES = {
            "sime.dict", "sime.cnt", "gru.embedding.i8",
            "gru.pinyin.ncnn.param", "gru.pinyin.ncnn.bin",
            "gru.t9.ncnn.param", "gru.t9.ncnn.bin"
    };

    private static boolean libraryLoaded;
    private volatile boolean ready;

    public boolean initialize(Context context) {
        if (ready) return true;
        if (!ensureLibraryLoaded()) return false;
        try {
            File modelDirectory = new File(context.getFilesDir(), "webwindows-ime/sime-v1");
            if (!modelDirectory.isDirectory() && !modelDirectory.mkdirs()) return false;
            for (String name : MODEL_FILES) {
                File target = new File(modelDirectory, name);
                if (!target.isFile() || target.length() == 0) copyAsset(context, name, target);
            }
            ready = nativeInitialize(modelDirectory.getAbsolutePath());
        } catch (IOException | LinkageError | RuntimeException failure) {
            ready = false;
        }
        return ready;
    }

    public boolean isReady() { return ready; }

    private static synchronized boolean ensureLibraryLoaded() {
        if (libraryLoaded) return true;
        try {
            System.loadLibrary("webwindows_sime");
            libraryLoaded = true;
        } catch (LinkageError unavailable) {
            return false;
        }
        return true;
    }

    /** Returns the ranked first three pages; callers discard stale results by composition version. */
    public List<String> candidates(String pinyin) {
        if (!ready || pinyin == null || pinyin.isEmpty()) return Collections.emptyList();
        try {
            String[] decoded = nativeDecode(pinyin, 26);
            if (decoded == null || decoded.length == 0) return Collections.emptyList();
            LinkedHashSet<String> unique = new LinkedHashSet<>();
            for (String value : decoded) if (value != null && !value.isEmpty()) unique.add(value);
            return new ArrayList<>(unique);
        } catch (LinkageError | RuntimeException failure) {
            ready = false;
            return Collections.emptyList();
        }
    }

    private static void copyAsset(Context context, String name, File target) throws IOException {
        File temporary = new File(target.getParentFile(), name + ".tmp");
        long copied = 0;
        try (InputStream input = context.getAssets().open(ASSET_DIRECTORY + name);
             FileOutputStream output = new FileOutputStream(temporary)) {
            byte[] buffer = new byte[64 * 1024];
            int count;
            while ((count = input.read(buffer)) != -1) {
                output.write(buffer, 0, count);
                copied += count;
            }
            output.getFD().sync();
        }
        if (copied == 0 || (target.exists() && !target.delete()) || !temporary.renameTo(target)) {
            temporary.delete();
            throw new IOException("Could not stage offline IME model: " + name);
        }
    }

    private static native boolean nativeInitialize(String modelDirectory);
    private static native String[] nativeDecode(String pinyin, int extraCandidates);
}
