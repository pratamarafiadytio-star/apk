import java.util.Properties
plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

val signingDir = System.getenv("NADI_SIGNING_DIR")?.let { file(it) } ?: rootProject.projectDir
val nadiKeyFile = signingDir.resolve("key.properties")
val nadiKeyProps = Properties()
if (nadiKeyFile.exists()) nadiKeyFile.inputStream().use { nadiKeyProps.load(it) }
if (System.getenv("NADI_RELEASE_BUILD") == "1" && !nadiKeyFile.exists()) {
    throw GradleException("Release memerlukan key.properties")
}

android {
    signingConfigs {
        if (nadiKeyFile.exists()) {
            create("release") {
                keyAlias = nadiKeyProps.getProperty("keyAlias")
                keyPassword = nadiKeyProps.getProperty("keyPassword")
                storeFile = signingDir.resolve("app").resolve(nadiKeyProps.getProperty("storeFile")).normalize()
                storePassword = nadiKeyProps.getProperty("storePassword")
            }
        }
    }
    // Compress Flutter libraries for direct APK delivery.
    packaging { jniLibs { useLegacyPackaging = true } }
    namespace = "id.daysheet.nadi"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "id.daysheet.nadi"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = 29
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.findByName("release")
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}
