# LifeOS Mobile & KMP Architecture

## 1. iOS UI Evaluation: SwiftUI vs. Compose Multiplatform

| Criterion | Option A: Native SwiftUI + KMP `shared` (Chosen) | Option B: Compose Multiplatform |
| :--- | :--- | :--- |
| **Native Feel** | 100% native iOS (SF Symbols, Keychain, Face ID, DocumentPicker) | Material-like rendering on iOS |
| **Maintenance** | Clean separation: `shared` owns networking/models/logic; `ios` owns SwiftUI | Single UI codebase, but iOS-specific bugs & interop still require Swift |
| **Build Complexity** | Standard Xcode + `LifeOSShared.xcframework` | Extra Compose Multiplatform compiler/Skiko overhead |
| **Solo Dev Practicality** | Best balance: Jetpack Compose on Android, SwiftUI on iOS, KMP `shared` for logic | Forces UI compromises on iOS |

## 2. Build Commands (All caches on E: drive)

### Android Debug APK
```powershell
$env:GRADLE_USER_HOME = "E:\Codes-Projects\reverse engineering\LifeOs\.gradle-cache"
gradle :apps:android:assembleDebug
```
Output APK: `apps/android/build/outputs/apk/debug/android-debug.apk`

### Android Release APK / AAB
```powershell
$env:GRADLE_USER_HOME = "E:\Codes-Projects\reverse engineering\LifeOs\.gradle-cache"
gradle :apps:android:assembleRelease
gradle :apps:android:bundleRelease
```

### iOS (Requires macOS + Xcode)
```bash
./gradlew :shared:assembleXCFramework
# Open apps/ios in Xcode and link shared/build/XCFrameworks/release/LifeOSShared.xcframework
```
