/**
 * Composition root.
 *
 * This is the only file that decides which adapter to build. Everything above
 * it works against interfaces, so a different backend or a different storage
 * would be a change here and nowhere else.
 */

import { isConfigured, initFirebase } from "./infrastructure/firebase/client.js";
import { createLocalStore } from "./infrastructure/storage/localStore.js";
import { createDeviceRepository } from "./infrastructure/firebase/deviceRepository.js";
import { createReportRepository } from "./infrastructure/firebase/reportRepository.js";
import { createSettingsRepository } from "./infrastructure/firebase/settingsRepository.js";
import { createAuthGateway } from "./infrastructure/firebase/authGateway.js";
import { createDeviceService } from "./application/deviceService.js";
import { createReportService } from "./application/reportService.js";
import { createSettingsService } from "./application/settingsService.js";
import { createBackupService } from "./application/backupService.js";
import { createAuthService } from "./application/authService.js";
import { createStatsService } from "./application/statsService.js";
import { createAppController } from "./appController.js";
import { $, setDisplay, setText } from "./presentation/dom.js";
import { STARTUP_FAILED } from "./presentation/messages.js";
import * as files from "./infrastructure/files/files.js";
import { installPrintOverride } from "./infrastructure/platform/androidHost.js";

const store = createLocalStore();

// Inside the APK, window.print() is a silent no-op; point it at Android's print
// dialog. On the desktop nothing changes: the override is not installed.
installPrintOverride();

/** Brings the app up once the SDK is in place. */
function startApp({ auth, db, sdk }) {
  const services = {
    devices: createDeviceService({
      deviceRepository: createDeviceRepository({ db, sdk })
    }),
    reports: createReportService({
      reportRepository: createReportRepository({ db, sdk })
    }),
    settings: createSettingsService({
      settingsRepository: createSettingsRepository({ db, sdk }),
      cache: {
        read: () => store.getTrashDaysCache(),
        write: (value) => store.setTrashDaysCache(value)
      }
    }),
    backup: createBackupService(),
    auth: createAuthService({ authGateway: createAuthGateway({ auth, sdk }) }),
    stats: createStatsService(),
    files
  };

  createAppController({ services, store }).start();
}

/**
 * The SDK is loaded from its CDN at start-up, so a missing connection would
 * otherwise leave a blank page. Show the sign-in card with one plain sentence
 * instead, and leave the form disabled.
 */
function showStartupFailure() {
  setDisplay($("login"), true);
  setText($("loginErr"), STARTUP_FAILED);
  const button = $("loginBtn");
  if (button) button.disabled = true;
}

if (!isConfigured()) {
  // Without project settings there is nothing to sign in to; say so plainly.
  setDisplay($("setup"), true);
} else {
  initFirebase().then(startApp).catch(showStartupFailure);
}
