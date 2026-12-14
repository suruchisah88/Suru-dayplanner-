# Suru Day Planner

A privacy-first student planner prototype built with HTML, CSS, JavaScript and Capacitor.

## Included features
- Daily tasks saved locally on the device
- Calendar status: green (all tasks complete), yellow (some complete), red (none complete)
- Focus timer with 25, 45 and 60 minute options
- In-app PIN screen lock
- Accent colour choices and dark appearance
- Selectable distraction-reminder list

## Build an Android APK
Every push to `main` starts the **Build Android APK** GitHub Actions workflow. Open the repository's Actions tab, select the latest successful run, and download the `suru-day-planner-debug-apk` artifact.

## Important limitations
- The distraction list is a reminder only. It does not block other installed apps.
- The PIN protects the planner screen only; it is not a device-wide lock or biometric lock.
- This is a debug APK for testing, not a Play Store release.
- The APK still needs to be installed and tested on a physical Android device.


## Experimental native Android blocker
The Android build includes a user-enabled AccessibilityService and display-over-other-apps overlay. The service checks only the foreground package name (not screen text, messages, or keystrokes) and displays a block screen for apps selected by the user. The user must manually enable the service and overlay permission in Android Settings. The user can disable the service at any time.

This is a sideload testing prototype. Google Play restricts Accessibility API use and broad installed-app visibility; Play Store approval is not guaranteed. The feature has not yet been validated on a physical OnePlus device.
