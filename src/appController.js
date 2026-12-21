/**
 * Wires the layers together for the page.
 *
 * The controller owns the state, decides when each view is redrawn and calls
 * the use cases. It is the only place that knows about both the DOM and the
 * application services, which is what keeps the other layers independent.
 */

import { $, setDisplay, setText } from "./presentation/dom.js";
import * as devicesView from "./presentation/views/devicesView.js";
import * as expiredView from "./presentation/views/expiredView.js";
import * as bannerView from "./presentation/views/bannerView.js";
import * as trashView from "./presentation/views/trashView.js";
import * as reportsView from "./presentation/views/reportsView.js";
import * as statsView from "./presentation/views/statsView.js";
import * as letterView from "./presentation/views/letterView.js";
import { createThemeView } from "./presentation/views/themeView.js";
import { STATUS_LINES } from "./presentation/messages.js";
import { todayISO } from "./domain/dates.js";
import { liveDevices } from "./domain/device.js";
import { createDeviceController } from "./presentation/controllers/deviceController.js";
import { createReportController } from "./presentation/controllers/reportController.js";
import { createTrashController } from "./presentation/controllers/trashController.js";
import { createLetterController } from "./presentation/controllers/letterController.js";
import { createBackupController } from "./presentation/controllers/backupController.js";
import { createSettingsController } from "./presentation/controllers/settingsController.js";
import { createAuthController } from "./presentation/controllers/authController.js";

export function createAppController({ services, store }) {
  const { devices, reports, settings, auth, stats } = services;

  const state = {
    user: null,
    devices: [],
    reports: [],
    loading: false,
    firstSyncDone: false,
    alertDays: store.getAlertDays(),
    openRows: new Set(),
    openTrashRows: new Set(),
    editingDeviceId: null,
    editingReportId: null,
    letterId: null,
    letterZoom: false,
    retentionHoldUntil: 0
  };

  const theme = createThemeView(store);
  let unsubscribeDevices = null;
  let unsubscribeReports = null;
  let unsubscribeSettings = null;

  const currentStats = () =>
    stats.overview({
      devices: state.devices,
      reports: state.reports,
      alertDays: state.alertDays
    });

  function renderStats() {
    statsView.renderStatistics(() => ({ stats: currentStats(), loading: state.loading }));
  }

  function renderReportsTable() {
    reportsView.renderReports(state.reports);
    renderStats();
  }

  function renderTrash() {
    trashView.renderTrash({
      devices: state.devices,
      alertDays: state.alertDays,
      trashDays: settings.getTrashDays(),
      openRows: state.openTrashRows
    });
  }

  /** Redraws the whole dashboard. */
  function render() {
    if (state.loading) {
      devicesView.renderDevicesTable({
        devices: state.devices,
        alertDays: state.alertDays,
        openRows: state.openRows,
        loading: true
      });
      expiredView.renderExpiredSection({
        devices: state.devices,
        alertDays: state.alertDays,
        openRows: state.openRows,
        loading: true
      });
      renderTrash();
      state.letterId = letterView.renderDeviceOptions(state.devices, state.letterId);
      renderStats();
      return;
    }

    // Rows that no longer exist must not stay marked as open.
    const liveIds = new Set(liveDevices(state.devices).map((device) => device.id));
    state.openRows.forEach((id) => {
      if (!liveIds.has(id)) state.openRows.delete(id);
    });

    devicesView.renderDevicesTable({
      devices: state.devices,
      alertDays: state.alertDays,
      openRows: state.openRows,
      loading: false
    });
    expiredView.renderExpiredSection({
      devices: state.devices,
      alertDays: state.alertDays,
      openRows: state.openRows,
      loading: false
    });
    bannerView.renderBanner({ devices: state.devices, alertDays: state.alertDays });
    renderTrash();
    state.letterId = letterView.renderDeviceOptions(state.devices, state.letterId);
    renderStats();
  }

  /** Deletes trashed devices whose grace period has run out. */
  async function purgeTrash() {
    if (!settings.isReady()) return;
    await devices.purgeExpired(state.devices, settings.getTrashDays());
  }

  function setRetentionStatus(message, isError) {
    const element = $("trashRetentionStatus");
    if (!element) return;
    element.className = isError ? "small err" : "small";
    setText(element, message);
  }

  /** Keeps the trash badges in step with a new grace period. */
  function applyTrashDays(days) {
    trashView.renderTrashDays(days);
    renderTrash();
  }

  function startSettingsSync() {
    unsubscribeSettings = settings.subscribe({
      onValue: ({ days, changed, exists }) => {
        applyTrashDays(days);
        if (exists && Date.now() >= state.retentionHoldUntil) {
          setRetentionStatus(
            changed ? STATUS_LINES.retentionChangedFromOther(days) : STATUS_LINES.retentionSaved,
            false
          );
        }
        purgeTrash();
      },
      onError: () => {
        applyTrashDays(settings.getTrashDays());
        setRetentionStatus(STATUS_LINES.retentionUnreadable, true);
      },
      onMissing: () => settings.seedFromCache()
    });
  }

  function stopSubscriptions() {
    if (unsubscribeDevices) unsubscribeDevices();
    if (unsubscribeReports) unsubscribeReports();
    if (unsubscribeSettings) unsubscribeSettings();
    unsubscribeDevices = unsubscribeReports = unsubscribeSettings = null;
  }

  /** Starts the live subscriptions for the signed in account. */
  function startSync() {
    state.loading = true;
    setText($("sync"), STATUS_LINES.loadingDevices);
    render();
    startSettingsSync();

    unsubscribeDevices = devices.subscribe(
      (list, meta) => {
        state.devices = list;
        state.loading = false;
        purgeTrash();
        setText(
          $("sync"),
          meta && meta.fromCache && meta.hasPendingWrites ? STATUS_LINES.syncing : ""
        );
        render();
        if (!state.firstSyncDone) {
          state.firstSyncDone = true;
          bannerView.notifyExpiring({ devices: state.devices, alertDays: state.alertDays });
        }
      },
      () => {
        state.loading = false;
        setText($("sync"), STATUS_LINES.syncFailed);
        render();
      }
    );

    unsubscribeReports = reports.subscribe(
      (list) => {
        state.reports = list;
        renderReportsTable();
      },
      () => {
        if (!$("sync").textContent) setText($("sync"), STATUS_LINES.reportsFailed);
      }
    );
  }

  const ctx = {
    state,
    store,
    services,
    render,
    renderTrash,
    renderStats,
    purgeTrash,
    applyTrashDays,
    setRetentionStatus,
    toast: trashView.showToast,
    hideToast: trashView.hideToast
  };

  const deviceController = createDeviceController(ctx);
  const reportController = createReportController(ctx);
  const trashController = createTrashController(ctx);
  const letterController = createLetterController(ctx);
  const backupController = createBackupController(ctx);
  const settingsController = createSettingsController(ctx);
  const authController = createAuthController(ctx);

  function onSignedOut() {
    state.devices = [];
    state.reports = [];
    state.loading = false;
    state.firstSyncDone = false;
    state.editingDeviceId = null;
    state.editingReportId = null;
    settings.reset();
    applyTrashDays(settings.getTrashDays());
  }

  /** Binds every control on the page once. */
  function bind() {
    theme.bind();
    authController.bind();
    deviceController.bind();
    reportController.bind();
    trashController.bind();
    letterController.bind();
    backupController.bind();
    settingsController.bind();
    expiredView.bindExpiredSection(store);

    // A letter that expires while the app is open moves to its section on its own.
    let lastDay = todayISO();
    setInterval(() => {
      const today = todayISO();
      if (today !== lastDay) {
        lastDay = today;
        render();
      }
    }, 60 * 1000);

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) render();
    });

    setInterval(() => {
      if (state.user) {
        bannerView.notifyExpiring({ devices: state.devices, alertDays: state.alertDays });
      }
    }, 6 * 3600 * 1000);
  }

  /** Starts the app: controls first, then follow the signed in state. */
  function start() {
    bind();
    auth.onUserChanged((user) => {
      state.user = user;
      setDisplay($("login"), !user);
      setDisplay($("app"), !!user);
      if (user) {
        setText($("loginErr"), "");
        $("loginBtn").disabled = false;
        setText($("loginBtn"), "تسجيل الدخول");
      }
      stopSubscriptions();
      if (user) startSync();
      else onSignedOut();
    });
    letterController.initialise();
  }

  return { start, state, render };
}
