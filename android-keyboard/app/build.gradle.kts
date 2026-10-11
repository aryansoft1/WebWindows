import org.gradle.api.tasks.Copy

plugins { id("com.android.application") }

val legacyDependencyRoot = rootProject.file("build/SimeApp/require")
val pinnedDependencyRoot = rootProject.file("build/ime-deps")
val simeRoot = legacyDependencyRoot.resolve("Sime").takeIf { it.resolve("CMakeLists.txt").isFile }
    ?: pinnedDependencyRoot.resolve("Sime")
val ncnnRoot = legacyDependencyRoot.resolve("ncnn").takeIf { it.resolve("CMakeLists.txt").isFile }
    ?: pinnedDependencyRoot.resolve("ncnn")
require(simeRoot.resolve("CMakeLists.txt").isFile && ncnnRoot.resolve("CMakeLists.txt").isFile) {
    "Run tools/prepare-ime.ps1 first to fetch the pinned offline Pinyin engine sources."
}
val generatedImeAssets = layout.buildDirectory.dir("generated/ime-assets")
val runtimeModelNames = listOf(
    "sime.dict", "sime.cnt", "gru.embedding.i8",
    "gru.pinyin.ncnn.param", "gru.pinyin.ncnn.bin",
    "gru.t9.ncnn.param", "gru.t9.ncnn.bin"
)
val prepareImeAssets by tasks.registering(Copy::class) {
    from(simeRoot.resolve("save")) {
        include(runtimeModelNames)
        into("ime")
    }
    from(simeRoot.resolve("LICENSE")) {
        into("licenses")
        rename { "Sime-LICENSE.txt" }
    }
    from(ncnnRoot.resolve("LICENSE.txt")) {
        into("licenses")
        rename { "ncnn-LICENSE.txt" }
    }
    into(generatedImeAssets)
}

android {
    namespace = "hk.y0.webwindows.keyboard"
    compileSdk = 35
    defaultConfig {
        applicationId = "hk.y0.webwindows.keyboard"
        minSdk = 23
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"
        ndk { abiFilters += listOf("arm64-v8a", "x86_64") }
        externalNativeBuild {
            cmake {
                arguments(
                    "-DSIME_ENGINE_ROOT=${simeRoot.absolutePath}",
                    "-DSIME_NCNN_SOURCE_DIR=${ncnnRoot.absolutePath}",
                    "-DCMAKE_BUILD_TYPE=Release"
                )
            }
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    testOptions { unitTests.all { it.useJUnit() } }
    externalNativeBuild {
        cmake {
            path = file("src/main/cpp/CMakeLists.txt")
            version = "3.22.1"
        }
    }
    ndkVersion = "30.0.16248370"
    sourceSets.getByName("main").assets.srcDir(generatedImeAssets)
}

tasks.named("preBuild").configure { dependsOn(prepareImeAssets) }
dependencies { testImplementation("junit:junit:4.13.2") }
