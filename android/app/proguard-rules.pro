-keep class com.gfxtool.GFXSafeWriterModule { *; }
-keepclassmembers class com.gfxtool.GFXSafeWriterModule { *; }
-keep,allowobfuscation @interface com.facebook.proguard.annotations.DoNotStrip
-keep @com.facebook.proguard.annotations.DoNotStrip class *
-keepclassmembers class * { @com.facebook.proguard.annotations.DoNotStrip *; }
-keep class androidx.documentfile.provider.** { *; }
-keep class com.gfxtool.core.GfxResult { *; }
-keep class com.gfxtool.core.GfxResult$* { *; }
-keep class com.gfxtool.core.GFXSafeWriter$GfxResult { *; }
-keep class com.gfxtool.core.GFXSafeWriter$GfxResult$* { *; }
-dontwarn com.facebook.react.**
-dontwarn com.facebook.hermes.**
-assumenosideeffects class android.util.Log {
    public static int v(...);
    public static int d(...);
}
