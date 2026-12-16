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

## Android & GitHub Actions Build (APK + AAB)

Solar Drift is pre-configured as a portrait-only Capacitor Android app (`com.solardrift.app`) with `@capacitor-community/admob` synced (`src/solar/ads.ts`, `android/app/src/main/AndroidManifest.xml`).

Push this repository to GitHub (`main` or `master` branch) and the **Build Solar Drift Android Bundle** workflow (`.github/workflows/build-android.yml`) will automatically build, verify signatures, and upload the consolidated **`solar-drift-android-package`** artifact containing:

- **`solar-drift-test.apk`** — release-signed APK configured with Google test rewarded ads for device testing.
- **`solar-drift-playstore.aab`** — release-signed Android App Bundle configured for Google Play Console upload.
- **`play-store-assets/`** — `512×512` app icon, `1024×500` feature graphic, `7` `1080×1920` screenshots, and ZIP packs.
- **`signing-key/`** *(first run when no secrets are configured)* — newly generated upload keystore (`solar-drift-upload.jks`), `ANDROID_KEYSTORE_BASE64.txt`, and setup instructions (`GITHUB_SECRETS_SETUP.txt`).

### Saving Your Upload Keystore for Future Play Store Updates

1. Push to `main` (or trigger **Actions → Build Solar Drift Android Bundle → Run workflow**).
2. Download the **`solar-drift-android-package`** artifact and save the `signing-key/` folder in a safe offline location.
3. Add these 4 repository secrets under **Settings → Secrets and variables → Actions**:

| Secret | Description |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Single-line base64 string from `ANDROID_KEYSTORE_BASE64.txt` |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password from `GITHUB_SECRETS_SETUP.txt` |
| `ANDROID_KEY_ALIAS` | Key alias (`solar-drift-upload`) |
| `ANDROID_KEY_PASSWORD` | Key password from `GITHUB_SECRETS_SETUP.txt` |

4. Delete the first-run artifact that contains `signing-key/` after backing it up. Every subsequent push (or `v*` tag for an automatic GitHub Release) reuses your saved upload keystore.
