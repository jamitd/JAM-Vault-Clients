/** Where the newest test versions of the apps are published. The file names there never change. */
const TEST_DOWNLOADS =
  "https://github.com/jamitd/JAM-Vault-Clients/releases/download/test-downloads";

/** The Android app is published from its own repository, in the same way. */
const ANDROID_TEST_DOWNLOADS =
  "https://github.com/jamitd/JAM-Vault-Android/releases/download/test-downloads";

/**
 * Links that start downloading an installer. The file names are set in .github/workflows/jam-apps.yml
 * and, for Android, in jam-android.yml in the JAM-Vault-Android repository.
 */
export const AppDownloads = Object.freeze({
  Windows: `${TEST_DOWNLOADS}/JAM-Vault-Test-Windows.exe`,
  LinuxDeb: `${TEST_DOWNLOADS}/JAM-Vault-Test-Linux.deb`,
  LinuxRpm: `${TEST_DOWNLOADS}/JAM-Vault-Test-Linux.rpm`,
  LinuxAppImage: `${TEST_DOWNLOADS}/JAM-Vault-Test-Linux.AppImage`,
  CommandLineWindows: `${TEST_DOWNLOADS}/JAM-Vault-Test-Command-Line-Windows.zip`,
  CommandLineLinux: `${TEST_DOWNLOADS}/JAM-Vault-Test-Command-Line-Linux.zip`,
  Android: `${ANDROID_TEST_DOWNLOADS}/JAM-Vault-Test-Android.apk`,
});

/** The page that lists every test download. */
export const APP_DOWNLOADS_PAGE =
  "https://github.com/jamitd/JAM-Vault-Clients/releases/tag/test-downloads";
