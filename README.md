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
