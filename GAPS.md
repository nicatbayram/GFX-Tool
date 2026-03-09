# GFX Tool — Known Gaps & Future Work

## Assumptions

1. **Target games use `.ini` format** — The parser handles `key=value` pairs, `[Section]` headers, and `#`/`;` comments. Other config formats (XML, JSON, binary) are not supported.
2. **SAF access is available** — The app requires Android 10+ (API 29) and uses the Storage Access Framework for all file operations. It does not support legacy direct file paths.
3. **Single file editing** — The app edits one config file at a time. Batch editing or multi-file profiles are not implemented.
4. **English only** — All UI strings and error messages are in English. Only English resources are bundled to minimize APK size.

## Known Limitations

1. **Recovery Manager requires tree URI** — The `GFXRecoveryManager.checkAndRecover()` function needs a tree URI from `ACTION_OPEN_DOCUMENT_TREE`. The current UI uses single-document picker, so automatic recovery scanning is limited. Users can manually use the recovery banner if they know about interrupted writes.
2. **No game-specific presets** — The app provides a generic set of fields (fps, resolution, etc.) but does not ship with game-specific profiles or default values.
3. **No cloud backup** — Backup files (`.bak`) are stored locally alongside the config file. There is no cloud sync or export functionality.
4. **Proguard + Flipper removed** — The Flipper debugging integration was removed to reduce APK size. Debug builds lose React Native Flipper support.
5. **Test coverage** — Unit tests cover validation logic, INI merging, and MD5 hashing. The full 8-step atomic write flow (B1/B2 test cases) requires instrumented tests with mocked SAF context, which is complex to set up in JUnit 5 pure unit tests.

## Recommended Next Steps

1. **Game-Specific Presets** — Add a preset system with per-game profiles (e.g., PUBG Mobile, Genshin Impact, COD Mobile) with recommended safe values.
2. **Cloud Backup** — Integrate Firebase or a simple API to back up `.bak` files to the cloud.
3. **Per-Game Ban Rules** — Create a ban-rule profile system where each game has its own set of allowed value ranges, going beyond the generic validators.
4. **Instrumented Tests** — Add Android instrumented tests (`androidTest`) for the full write flow using `InstrumentationRegistry` and a real file system.
5. **Multiple Config Files** — Support opening and managing multiple config files with a file browser.
6. **Import/Export Settings** — Allow users to share settings profiles as JSON files.
7. **Dark/Light Theme Toggle** — Currently hardcoded dark theme; could add user preference.
8. **Localization** — Add multi-language support (Turkish, Russian, etc.) with Android resource qualifiers.
