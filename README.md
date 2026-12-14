# Suru Day Planner

A privacy-first student planner prototype built with HTML, CSS, JavaScript and Capacitor.

## Features
- Daily tasks saved locally on the device
- Calendar completion status: green (all), yellow (some), red (none)
- Focus timer with configurable duration
- In-app PIN lock
- Theme colour customization and dark mode
- App selection list for focus planning (does not forcibly block other apps)

## Build
Pushes to main trigger the Android debug APK workflow. Download the APK from the workflow's Artifacts section.

## Important Android limitation
Android does not allow an ordinary app to silently lock or unlock arbitrary other apps. The app-selection feature is a focus list only; it does not intercept other apps. Do not grant accessibility or device-admin permissions to imitate this capability.
