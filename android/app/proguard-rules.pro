# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# --- MIMEDU.AZ ---
# react-native-config .env dəyərlərini BuildConfig-dən reflection ilə oxuyur.
-keep class az.mimedu.app.BuildConfig { *; }

# Native modullar (reflection / JNI).
-keep class com.oblador.keychain.** { *; }
-keep class com.ReactNativeBlobUtil.** { *; }
-keep class com.reactnativecommunity.webview.** { *; }

-dontwarn okhttp3.**
-dontwarn okio.**
