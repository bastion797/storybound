# Storybound Android app

Built automatically by `.github/workflows/android.yml` (Capacitor 9). The APK carries a copy of the web app, so it works offline from the first launch.

Signed with the `STORYBOUND_KEYSTORE_B64` repository secret and published as a GitHub release. Without that secret the workflow keeps an unsigned test build for 7 days instead.

Keep a backup of the keystore: Android only installs updates signed with the same key.
