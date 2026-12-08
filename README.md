# Solar Drift

<p align="center">
  <img src="public/assets/aistudio/file_00000000536482108fe85c7bf6dd613d_bd27cb43.png" alt="Solar Drift cover art" width="360" />
</p>

A high-speed 3D desert canyon hover-racing game built with React, TypeScript, Tailwind CSS, and Three.js.

## Features

- **Procedural 3D Canyon World**: Stratified sandstone mesas, soaring natural arches, scrolling desert runway textures, horizon fog, and dynamic PBR lighting with `RoomEnvironment` reflections.
- **Custom Multi-Part Hovercraft**: 12-part procedural craft with articulated airbrake flaps, twin plasma exhaust plumes, and three selectable finishes (`Alpine White`, `Solar Copper`, `Obsidian`).
- **Arcade Gameplay**: Smooth drift physics, Nitro afterburner (`Space` / `Shift` / left-click hold), solar boost rings, jump ramps over sweeping laser barriers, near-miss combo multipliers, and shield repair cells.
- **Atmospheres & Cameras**: Switch between `Golden Mesa`, `Twilight Gorge`, and `Cobalt Noon` lighting presets plus `Chase` and `Low Wing` camera angles (`C`).
- **Procedural Web Audio**: Speed-reactive twin-turbine engine hum, toggleable synth bass groove, and arcade sound effects with zero external audio files.

## Controls

- **Steer**: Mouse, Touch drag, `A` / `D`, or `Left` / `Right` arrows
- **Nitro Boost**: `Space`, `Shift`, `W`, `Up` arrow, or hold Left-Click (thumb button on mobile)
- **Camera Angle**: `C`
- **Pause**: `P` or `Esc`
- **Toggle Title Controls**: `H`

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Android / Google AdMob Rewarded Ads

Solar Drift includes a cross-platform AdMob bridge (`src/solar/ads.ts`) supporting Capacitor (`@capacitor-community/admob`), Cordova (`admob-plus`), and custom Android WebView bridges, with an interactive fallback modal in standard web browsers.

- **AdMob App ID**: `ca-app-pub-7953133690157762~2347543188`
- **Rewarded Ad Unit ID**: `ca-app-pub-7953133690157762/4143840585`
- **app-ads.txt**: Served at `/app-ads.txt` (`public/app-ads.txt`)
- **Rewarded Placements**: Emergency Revive (`REVIVE_SHIELD`), 3× Run Payout Boost (`DOUBLE_RUN_CREDITS`), Lucky Supply Wheel 3× Bonus Spin (`LUCKY_WHEEL_SPIN`), Overdrive Headstart (`OVERDRIVE_HEADSTART`), and Store Fuel Drop (`STORE_FUEL_DROP`).

The AdMob App ID is pre-configured in `android/app/src/main/AndroidManifest.xml` with `@capacitor-community/admob` synced.

## Building Android APK & AAB on GitHub

Push this repository to GitHub and the **Build Android APK & AAB** workflow (`.github/workflows/build-android.yml`) will automatically build, strictly signature-verify, and upload **only signed artifacts** (unsigned APKs and unsigned AABs are never uploaded). Unzip the GitHub `.zip` download before installing:

- `solar-drift-test-apk` → **`solar-drift-test.apk`** — signed installable test APK configured with **Google Test Ads only** (`ca-app-pub-3940256099942544/5224354917`)
- `solar-drift-playstore-aab` → **`solar-drift-playstore.aab`** — release-signed Google Play App Bundle configured with **real AdMob ads** (`ca-app-pub-7953133690157762/4143840585`). Built and uploaded only after the 4 signing secrets below are configured.

Push a version tag (e.g. `v1.0.0`) once signing secrets are configured to attach both signed files directly to a GitHub Release.

### Generate & Set Up Your Upload Key (Required for Google Play & Future Updates)

Never commit `.jks` keystores or passwords to Git. Instead:

1. In GitHub, open **Actions → Generate Upload Keystore → Run workflow** once.
2. Download the `solar-drift-upload-keystore-BACKUP-AND-DELETE` artifact (auto-expires in 1 day), **save `solar-drift-upload.jks` and `GITHUB_SECRETS_SETUP.txt` safely for all future updates**, then delete the artifact from GitHub.
3. Add these 4 secrets under **Settings → Secrets and variables → Actions**:

| Secret | Description |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Single-line base64 contents from `ANDROID_KEYSTORE_BASE64.txt` |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password from `GITHUB_SECRETS_SETUP.txt` |
| `ANDROID_KEY_ALIAS` | Key alias (default `solar-drift-upload`) |
| `ANDROID_KEY_PASSWORD` | Key password from `GITHUB_SECRETS_SETUP.txt` |

4. Re-run **Build Android APK & AAB** to produce your release-signed `solar-drift-test.apk` and `solar-drift-playstore.aab`.

