# Stop Letters Tracker

A desktop app (Windows and macOS) for keeping track of the stop letters issued for every production unit, with the letter itself, the reports log, and statistics in one place, synced through the cloud.

![Dashboard](docs/screenshots/03-dashboard.png)

> Screenshots in this README use sample data.

---

## Features

### Devices register
- Add a device with its name, run date, stop date, and the stop letter as a file attachment (up to 700 KB).
- Every row shows a live status badge: valid, near expiry, or expired, with the remaining days.
- "Warn me before (days)" sets how early a letter counts as near expiry, so the amber badge follows your own margin.
- Click any row to expand its details: dates, remaining days, the letter link, and its size.
- Edit or delete from the row, without opening it.

### Alerts and banner
- A red banner at the top names the expired letters and the ones close to expiry, and points to the expired section below.
- The banner and the badges recalculate on their own while the app is open, and again when you come back to the window.
- Optional browser notifications, plus a tray icon that keeps the app running in the background.

### Expired letters section
- Expired letters leave the main table and get their own collapsible section, so they never mix with the letters still valid.
- The section header shows a red count badge, remembers whether you left it open or closed, and hides completely when nothing has expired.
- Expired rows keep every action: expand, edit, delete, and open the letter file.
- A letter moves to the section on its own when its date passes, even if the app stays open past midnight.

![Expired letters](docs/screenshots/07-expired-letters.png)

### Reports log
- Record a report with its date, reason, immediate actions taken, and an optional attachment.
- Edit or delete any report, and open its attachment straight from the table.

![Reports](docs/screenshots/08-reports.png)

### Statistics
A standalone section with two panels, updated from the same data:

- **Reports:** total reports, this month with the previous month for comparison, this year, with and without an attachment, a bar chart of the last six months, the top three recurring reasons with their counts, and the date of the last report.
- **Letters:** total devices, with and without a letter, average days remaining, devices in the trash, a donut for coverage (share of devices with a letter attached), a stacked bar for the status split (valid, near expiry using your warning setting, expired), and the nearest expiry with the device name and days left.

Both panels count up on load, respect `prefers-reduced-motion`, stack to one column under 860 px, and show a short friendly line instead of empty charts when there is nothing to show yet.

![Statistics](docs/screenshots/09-statistics.png)

### Letter composer
- An A4 sheet built from the original Word file: letterhead, date, subject, addressee, body area, closing sentence, and signature block, at 210 × 297 mm.
- Pick a device and insert its data into the body with one click; the draft is saved per device, so nothing is lost between sessions.
- The sheet stays in sync with the body text, and it warns when the text grows past the five lines the original layout allows.
- Print or save as PDF from the same screen, with a zoom toggle for the preview. If you print while the section is collapsed, it opens first so the sheet is included.
- The closing sentence is printed on the sheet, so if it is typed into the body as well it is dropped from the printed text instead of appearing twice.

![Letter](docs/screenshots/11-letter.png)

### Trash
- Deleting a device moves it to the trash instead of removing it, with an undo button in the toast.
- One grace period shared by every device (1 to 365 days), stored in the database so all devices agree.
- After the grace period ends, the device is deleted for good on the next open or sync.
- Restore or delete permanently from inside the trash.

![Trash](docs/screenshots/12-trash.png)

### Backup and export
- **Export Excel:** the devices table with dates, remaining days, status, and letter file name, as a CSV that opens directly in Excel.
- **Download letter files:** saves each attached letter file, named after its device.
- **JSON backup:** every device outside the trash in one JSON file you can import later. Importing adds them to the existing devices without deleting anything.

![Backup and alerts](docs/screenshots/13-backup-and-alerts.png)

### Cloud sync and sign in
- Data lives in Firebase (Authentication + Firestore), so every device that signs in with the same account sees the same records.
- The app opens on a sign-in screen, and only the signed-in account can read or write the records.
- Firestore keeps a local cache, so the last data is still readable while the connection is down.

### Look and feel
- Arabic right-to-left interface with Arabic-Indic digits.
- Light and dark themes, following the system setting by default and remembered once you toggle it.
- Responsive down to phone width, with the tables scrolling sideways on small screens.

---

## Screenshots

| Sign in | Sign in, dark |
| --- | --- |
| ![Sign in](docs/screenshots/01-login.png) | ![Sign in dark](docs/screenshots/02-login-dark.png) |

| Devices | Row details |
| --- | --- |
| ![Devices](docs/screenshots/04-devices.png) | ![Row details](docs/screenshots/05-device-details.png) |

| Devices, dark | Statistics, dark |
| --- | --- |
| ![Devices dark](docs/screenshots/06-devices-dark.png) | ![Statistics dark](docs/screenshots/10-statistics-dark.png) |

Phone width:

| Dashboard | Statistics | Letter |
| --- | --- | --- |
| <img src="docs/screenshots/14-mobile-dashboard.png" width="240"> | <img src="docs/screenshots/15-mobile-statistics.png" width="240"> | <img src="docs/screenshots/16-mobile-letter.png" width="240"> |

---

## How it is built

The code is split into layers that only point inwards: `domain` knows the rules, `application` knows the use cases, `infrastructure` knows Firebase, `presentation` knows the page, and `main.js` wires them together. Nothing above `infrastructure` ever sees a Firebase error or a Firestore call.

| Part | What it does |
| --- | --- |
| `index.html` | Markup and styles only: layout, the letter sheet, statistics panels. It loads one script: `app.bundle.js`. |
| `src/main.js` | Composition root: picks the adapters, builds the services, starts the app. The only file that knows which backend is used. |
| `app.bundle.js` | Built file, generated from `src/` by `scripts/bundle.mjs`. This is what the page runs. Do not edit it by hand. |
| `src/domain/` | Entities and rules: devices, reports, attachments, dates, status, letter text, statistics, validation, error kinds. Pure functions, no DOM and no network. |
| `src/application/` | Use cases: save a device, move it to the trash, restore it, purge it, save a report, change the grace period, import and export, sign in. Written against ports, so storage can be replaced. |
| `src/infrastructure/` | Adapters: Firestore repositories, the auth gateway, the error mapping, local storage, file helpers, CSV export, and the Android bridge. |
| `src/presentation/` | Views that draw the page and controllers that bind it, with every user-facing sentence in `messages.js`. |
| `src/appController.js` | Owns the page state and the render order: the one place that knows about both the DOM and the use cases. |
| `main.js` | The Electron shell: window, tray menu, launch at login, single instance, and all the security decisions. |
| `capacitor.config.json` | The Android wrapper settings: app id, app name, and the folder of the page it ships. |
| `android/` | The native Android project. `android/app/src/main/java/com/corc/stopletters/` holds `MainActivity` and `AndroidHost`, the small native bridge the page uses to print and to save a file. |
| `www/` | Built folder for the APK: `index.html` and `app.bundle.js`, generated by `scripts/prepare-android.mjs`. Never edited by hand. |
| `preload.js` | The whole bridge the page gets: a frozen object with the platform and versions. No file system, no IPC. |
| `firestore.rules` | The database rules: who may read, and the shape, length and size of every document that may be written. |
| `package.json` | Scripts and the electron-builder setup for the Windows installer and the macOS disk images. |
| `.github/workflows/build.yml` | Builds the Windows and macOS apps on GitHub and uploads them as downloadable artifacts. |
| `.github/workflows/android.yml` | Builds the APK on GitHub and attaches it to a release, so the download link is permanent. |
| `icon.png`, `build/icon.png` | App and installer icons. |
| `scripts/bundle.mjs` | The build step: flattens the layered modules in `src/` into the single `app.bundle.js`. No dependencies. |
| `scripts/prepare-android.mjs` | Build step: fills `www/` with the two files the APK ships. No dependencies. |
| `scripts/icons.py` | Helper that regenerates the Android launcher icons from `icon.png` (run it once the Android project exists). |

Stack: Electron 31, the Firebase JS SDK 10.12.2 (App, Auth, Firestore), and electron-builder 24. No framework and no bundler dependency: the layers in `src/` are plain ES modules, and `scripts/bundle.mjs` joins them into `app.bundle.js`.

Why a built file instead of loading the modules directly: a browser refuses to load an ES module from a `file://` page, and this app has to open by double-clicking `index.html` as well as from Electron. `index.html` therefore loads one classic script, which the browser runs from the folder and from the packaged app alike. The layers stay untouched, each module keeps its own scope in the bundle, and the build step has no dependencies, so nothing new to install.

### Security

| Area | What it does |
| --- | --- |
| The window | Context isolation on, Node off, the renderer sandboxed, and no devtools in a packaged build. The page cannot reach the file system, the shell or the network stack. |
| Content policy | A strict `Content-Security-Policy`: scripts only from the app itself and the Firebase CDN, no inline scripts, no objects, no framing, no base tag, form submissions refused. |
| Navigation | The window may only show the app. Anything else is refused, and a web address is handed to the real browser instead. Popups are limited to in-memory blobs and get the same hardened settings. |
| Permissions | Only desktop notifications are granted; camera, microphone, location, clipboard and the rest are refused. |
| Attachments | A stored file is handed back with a sanitised type: PDF and images open in their own window, anything else is downloaded. An uploaded page can never run inside the app. |
| Input | Names, reasons, actions and dates are validated and length capped; an attachment must be a base64 data URL of at most 700 KB; an import must be a real backup and is checked record by record. |
| Errors | A backend failure becomes one plain Arabic sentence. No codes, no console paths, no project details, and nothing that tells a stranger whether an address exists. |
| The database | `firestore.rules` requires a signed-in account and validates every field, length and size on write, then denies everything else. |
| The Android shell | The WebView refuses mixed content, has WebView debugging off, and runs the same page under the same strict content policy as the desktop app. |
| The native bridge | Inside the APK the page can reach exactly three native calls: print this page, save a file, open a file. No file system, no shell, no network stack, nothing else. |

Deploy the rules once per project: Firebase console → **Firestore Database → Rules**, paste `firestore.rules`, publish. The file starts with `knownUsers()`, an empty list that means "any signed-in account"; put your account's UID there to lock the database to it.

### Data model (Firestore)

| Path | Fields |
| --- | --- |
| `devices/{id}` | `name`, `start` (YYYY-MM-DD), `stop` (YYYY-MM-DD), `file` (`name`, `type`, `data` as a data URL), `deletedAt` (timestamp, present only in the trash) |
| `reports/{id}` | `date`, `reason`, `actions`, `file` (same shape as above) |
| `settings/app` | `trashGracePeriodDays` (1 to 365, shared by every device) |

---

## Getting started

### Run it locally

```bash
npm install
npm start
```

`npm start` rebuilds `app.bundle.js` first, so the app always runs the current source. Node.js 18 or newer runs and builds the desktop app; the Android build wants Node.js 22 or newer.

After changing anything in `src/`, run the build step on its own before opening `index.html` straight from the folder:

```bash
npm run bundle
```

Opening `index.html` by double-clicking works, with no server and no install.

### Point it at your Firebase project

1. Create a Firebase project and add a Web app.
2. Enable **Authentication → Sign-in method → Email/Password**, then add your account under **Authentication → Users**.
3. Create a **Firestore** database.
4. Copy the project settings into `FIREBASE_CONFIG` in `src/infrastructure/firebase/client.js`:

```js
const FIREBASE_CONFIG = {
  apiKey: "...",
  authDomain: "<project>.firebaseapp.com",
  projectId: "<project>",
  appId: "..."
};
```

The settings are baked into the file at build time, so rebuild and reinstall after changing them.

5. Publish `firestore.rules` (see **Security** above). Without it the database falls back to whatever rules the project already has.

### Build the desktop apps

On your own machine:

```bash
npm run build:win    # rebuilds the bundle, then the Windows installer in dist/
npm run build:mac    # rebuilds the bundle, then the macOS disk images in dist/
```

Or without installing anything, using GitHub Actions:

1. Create a private repository on GitHub.
2. Upload the whole folder, including the hidden `.github` directory.
3. Open the **Actions** tab, choose **Build desktop apps**, and run the workflow.
4. After five to ten minutes, download the artifacts from the run: `app-windows-latest` for the `.exe` installer and `app-macos-latest` for the `.dmg` files (Apple Silicon and Intel).

The builds are not code signed, so:

- **Windows:** SmartScreen shows "Windows protected your PC". Choose **More info**, then **Run anyway**.
- **macOS:** drag the app to Applications, right click it, choose **Open**, then **Open** again. If macOS still refuses, allow it from **System Settings → Privacy & Security → Open Anyway**.

### Build the Android app

The same code base ships as an APK. Capacitor wraps the page in a native WebView, and the `android/` folder is that project.

On GitHub there is nothing to set up: the **Build Android APK** workflow runs on every push and on every tag, builds the APK, and attaches it to a release.

1. Push your change, or open the **Actions** tab, choose **Build Android APK** and run it.
2. After five to ten minutes, open **Releases** on the repository home page.
3. Download `StopLetters-1.0.0.apk` from the newest release.

On the phone, open the downloaded file and allow installing from this source when Android asks. The switch lives in **Settings → Apps → Special access → Install unknown apps**.

On your own machine (needs Node.js 22 and the Android SDK):

```bash
npm install
npm run android:sync   # rebuild the bundle, fill www/, copy it into android/
npm run android:apk    # writes android/app/build/outputs/apk/debug/app-debug.apk
```

After changing anything in `src/`, run `npm run android:sync` before building again, exactly as the desktop build re-runs `npm run bundle`.

What is different inside the APK, and why:

- **Printing** uses Android's own print dialog, which also offers **Save as PDF**. A WebView has no browser around it, so `window.print()` does nothing on its own; the shell hands the page to Android instead. The letter sheet still prints on A4 with no margins.
- **Downloads and attachments** go through Android's share sheet, so you pick where a CSV, a backup or a letter file lands. "Download all letter files" hands every file over in one go.
- Everything else is the same code: sign in, the devices register, reports, statistics, the letter composer, the trash and the theme.

The APK is signed with the Android test key kept in `android/app/keystore/debug.keystore`, so every build, from GitHub or from your own machine, installs over the previous one instead of asking you to uninstall first. It is a test key: fine for installing on a phone, not for a Play Store upload. The app needs Android 7.0 (API 24) or newer.

---

## License

MIT License

Copyright (c) 2026 En.Galal Ahmed

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

The full text is also in the [LICENSE](LICENSE) file.
