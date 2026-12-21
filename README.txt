Stop Letters Tracker (Windows, macOS and Android)

Android APK, built on GitHub
1) Create a free account on github.com and a new private repository.
2) Upload the contents of this folder, including the hidden .github directory.
3) The workflow "Build Android APK" starts by itself on every push. To run it by hand:
   Actions tab -> "Build Android APK" -> Run workflow.
4) After five to ten minutes open the repository's Releases page and download
   StopLetters-1.0.0.apk from the newest release.
5) On the phone: open the downloaded file and allow installing from this source
   when Android asks (Settings -> Apps -> Special access -> Install unknown apps).

The APK needs Android 7.0 or newer. It is signed with the Android test key, which
installs and runs on a phone but is not a Play Store upload.

Android on your own machine (needs Node.js 22 and the Android SDK)
  npm install
  npm run android:sync   (rebuild the bundle, fill www/, copy it into android/)
  npm run android:apk    (writes android/app/build/outputs/apk/debug/app-debug.apk)

Desktop apps, built without installing anything (GitHub Actions)
1) Upload the contents of this folder to the repository.
2) In the Actions tab choose "Build desktop apps" and run the workflow.
3) After five to ten minutes, open the run and download the artifacts:
   - app-windows-latest : the .exe installer for Windows
   - app-macos-latest   : the .dmg files for macOS (one for Apple Silicon, one for Intel)

Desktop apps on your own machine (Node.js required)
  npm install
  npm start            (run the app)
  npm run build:win    (on Windows, output in dist)
  npm run build:mac    (on macOS, output in dist)

To open index.html directly from the folder (no install, no server):
  npm run bundle       (joins the files in src into app.bundle.js)
  then double-click index.html

Security warnings (the desktop builds are not code signed):
- Windows: SmartScreen says "Windows protected your PC". Choose More info, then Run anyway.
- macOS: drag the app to Applications, right click it, choose Open, then Open.
  If it still refuses, allow it from System Settings, Privacy & Security, Open Anyway.

Printing on Android uses Android's own print dialog (which also offers "Save as PDF"),
because a WebView has no browser print dialog of its own. Downloads and attachments
go through the Android share sheet, so you choose where the file lands.

The Firebase settings live in src/infrastructure/firebase/client.js. If you change them, rebuild the app. Publish firestore.rules in the Firebase console before first use.

Full documentation, features and screenshots: README.md
