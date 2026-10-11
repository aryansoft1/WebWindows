#include "sime.h"

#include <jni.h>

#include <algorithm>
#include <filesystem>
#include <memory>
#include <mutex>
#include <string>
#include <vector>

namespace {

// The Java service serializes initialize/decode calls on one worker executor.
std::unique_ptr<sime::Sime> engine;
std::mutex engineMutex;

std::string fromJava(JNIEnv* env, jstring value) {
    if (value == nullptr) return {};
    const char* chars = env->GetStringUTFChars(value, nullptr);
    if (chars == nullptr) return {};
    std::string result(chars);
    env->ReleaseStringUTFChars(value, chars);
    return result;
}

jstring toJava(JNIEnv* env, const std::string& value) {
    return env->NewStringUTF(value.c_str());
}

}  // namespace

extern "C" JNIEXPORT jboolean JNICALL
Java_hk_y0_webwindows_keyboard_engine_SimePinyinDecoder_nativeInitialize(
        JNIEnv* env, jclass, jstring modelDirectory) {
    std::lock_guard<std::mutex> lock(engineMutex);
    try {
        const std::filesystem::path directory(fromJava(env, modelDirectory));
        auto next = std::make_unique<sime::Sime>(directory / "sime.dict", directory / "sime.cnt");
        if (!next->Ready() || !next->GruReady()) {
            engine.reset();
            return JNI_FALSE;
        }
        // Explicitly keep selection history disabled; WebWindows does not persist typed text.
        next->SetUserSentenceEnabled(false);
        engine = std::move(next);
        return JNI_TRUE;
    } catch (...) {
        engine.reset();
        return JNI_FALSE;
    }
}

extern "C" JNIEXPORT jobjectArray JNICALL
Java_hk_y0_webwindows_keyboard_engine_SimePinyinDecoder_nativeDecode(
        JNIEnv* env, jclass, jstring pinyin, jint extraCandidates) {
    std::lock_guard<std::mutex> lock(engineMutex);
    if (engine == nullptr || !engine->Ready()) {
        return env->NewObjectArray(0, env->FindClass("java/lang/String"), nullptr);
    }
    try {
        const std::string input = fromJava(env, pinyin);
        const auto extra = static_cast<std::size_t>(std::clamp(extraCandidates, 0, 35));
        const std::vector<sime::DecodeResult> decoded = engine->DecodeSentence(input, extra);
        jclass stringClass = env->FindClass("java/lang/String");
        if (stringClass == nullptr) return nullptr;
        jobjectArray output = env->NewObjectArray(static_cast<jsize>(decoded.size()), stringClass, nullptr);
        if (output == nullptr) return nullptr;
        for (jsize index = 0; index < static_cast<jsize>(decoded.size()); ++index) {
            jstring text = toJava(env, decoded[static_cast<std::size_t>(index)].text);
            if (text == nullptr) return nullptr;
            env->SetObjectArrayElement(output, index, text);
            env->DeleteLocalRef(text);
        }
        return output;
    } catch (...) {
        jclass stringClass = env->FindClass("java/lang/String");
        return stringClass == nullptr ? nullptr : env->NewObjectArray(0, stringClass, nullptr);
    }
}
