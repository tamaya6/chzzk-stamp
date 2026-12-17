(function (root) {
  'use strict';

  const { Core, I18n, AudioUtils, Storage, Recorder, Bridge, Panel } = root.ChzzkStamp || {};
  if (!Core || !I18n || !AudioUtils || !Storage || !Recorder || !Bridge || !Panel) {
    return;
  }

  let bridge = null;
  let panel = null;
  let recorder = null;
  let recTimer = null;
  let recordingStartTimestamp = '';
  let currentKey = null;
  let currentPageInfo = Core.parseChzzkUrl(location.href);
  let currentLiveId = null;
  let currentPageTitle = '';
  let currentPageUrl = location.href;
  let saveTimer = null;
  let lastShortcutAt = 0;
  let stoppingRecording = false;

  function captureCurrentPageMeta() {
    currentPageTitle = bridge.getTitle();
    currentLiveId =
      currentPageInfo.type === 'live' && bridge.liveDetail ? bridge.liveDetail.liveId : null;
    currentPageUrl = location.href;
  }

  function buildMetaSnapshot() {
    return {
      key: currentKey,
      type: currentPageInfo.type,
      channelId: currentPageInfo.channelId || null,
      liveId: currentLiveId,
      videoNo: currentPageInfo.videoNo || null,
      clipId: currentPageInfo.clipId || null,
      title: currentPageTitle || bridge.getTitle(),
      url: currentPageUrl || location.href
    };
  }

  async function persistCurrentMemo(textOverride, metaOverride) {
    const meta = metaOverride || buildMetaSnapshot();
    if (!meta.key || !Storage.isExtensionContextValid()) return;
    const text = typeof textOverride === 'string' ? textOverride : panel.getText();
    try {
      if (text.trim() === '') {
        await Storage.deleteMemo(meta.key);
      } else {
        await Storage.saveMemo({
          ...meta,
          text,
          liveOffsetSeconds: panel.getLiveOffset(),
          updatedAt: Date.now()
        });
      }
      if (!metaOverride || metaOverride.key === currentKey) {
        panel.setStatusKey('statusSaved', true);
      }
    } catch (err) {
      console.error('[ChzzkStamp] saveMemo failed:', err);
      if (!metaOverride || metaOverride.key === currentKey) {
        panel.setStatusKey('statusSaveError', false);
      }
    }
  }

  async function saveSettingsSafe(partial) {
    if (!Storage.isExtensionContextValid()) return;
    try {
      await Storage.saveSettings(partial);
    } catch (err) {
      console.error('[ChzzkStamp] saveSettings failed:', err);
    }
  }

  function scheduleSave(text) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      persistCurrentMemo(text);
    }, 300);
  }

  function flushPendingMemo() {
    if (saveTimer !== null) {
      clearTimeout(saveTimer);
      saveTimer = null;
      if (currentKey && Storage.isExtensionContextValid()) {
        persistCurrentMemo(panel.getText());
      }
    }
  }

  async function loadMemoForCurrentPage(options) {
    if (!Storage.isExtensionContextValid()) return;
    const opts = options || {};
    const pageInfo = bridge.pageInfo;
    currentPageInfo = pageInfo;

    const liveId = pageInfo.type === 'live' && bridge.liveDetail ? bridge.liveDetail.liveId : null;
    const targetKey = Core.buildStorageKey(pageInfo, liveId);
    const prevKey = currentKey;
    const prevText = opts.carryTextIfMigrating ? panel.getText() : '';

    currentKey = targetKey;
    captureCurrentPageMeta();
    panel.setPageMeta({
      mode: pageInfo.type,
      title: currentPageTitle
    });

    if (!targetKey) {
      panel.setText('');
      panel.setStatusKey('statusUnsupported', false);
      return;
    }

    const existing = await Storage.getMemo(targetKey);
    let nextText = existing ? existing.text || '' : '';

    // Seamless migration when liveId becomes known after user already stamped on provisional key
    if (
      opts.carryTextIfMigrating &&
      prevKey &&
      prevKey !== targetKey &&
      prevText.trim() !== '' &&
      prevKey === Core.buildStorageKey(pageInfo, null)
    ) {
      if (!nextText.trim()) {
        nextText = prevText;
      } else if (nextText !== prevText && !nextText.includes(prevText)) {
        nextText = `${nextText}\n${prevText}`;
      }
      await Storage.deleteMemo(prevKey);
    }

    panel.setText(nextText);
    if (existing && Number.isFinite(existing.liveOffsetSeconds)) {
      panel.setLiveOffset(existing.liveOffsetSeconds, false);
    }
    panel.setStatusKey('statusSaved', true);

    if (opts.carryTextIfMigrating && nextText.trim() !== '') {
      await persistCurrentMemo(nextText);
    }
  }

  function triggerStamp(openPanel) {
    const info = bridge.getCurrentTimeInfo(panel.getLiveOffset());
    const ts = panel.insertTimestamp(info.seconds);
    if (openPanel) {
      panel.setOpen(true);
    } else {
      panel.showToast(I18n.t('toastStamped', { ts }));
    }
    clearTimeout(saveTimer);
    saveTimer = null;
    persistCurrentMemo(panel.getText());
    return ts;
  }

  function guardShortcut() {
    const now = Date.now();
    if (now - lastShortcutAt < 150) return false;
    lastShortcutAt = now;
    return true;
  }

  function downloadBlobLocally(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    (document.body || document.documentElement).appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  async function stopRecordingAndSave(reason) {
    if (stoppingRecording || !recorder || !recorder.isRecording()) {
      return { ok: false, error: 'Not recording' };
    }
    stoppingRecording = true;
    try {
      clearInterval(recTimer);
      recTimer = null;
      panel.setRecordingState(false, 0);
      panel.setStatusKey('statusConverting', false);

      const stopped = await recorder.stop();
      if (!stopped.ok) {
        panel.setStatusKey('statusSaved', true);
        panel.showToast(stopped.error || I18n.t('toastRecStopFailed'));
        return stopped;
      }

      const filename = AudioUtils.buildRecordingFilename({
        timestampStr: recordingStartTimestamp,
        date: new Date(),
        ext: stopped.ext
      });
      recordingStartTimestamp = '';

      downloadBlobLocally(stopped.blob, filename);
      panel.setRecordedAudio({
        blob: stopped.blob,
        filename,
        isSilent: stopped.isSilent
      });
      panel.setStatusKey('statusSaved', true);

      if (stopped.isSilent) {
        panel.showToast(I18n.t('toastRecSilent'));
      } else if (reason === 'limit') {
        panel.showToast(I18n.t('toastRecLimitReached', { filename }));
      } else {
        panel.showToast(I18n.t('toastSavedFile', { filename }));
      }
      return { ok: true, recording: false, filename, isSilent: stopped.isSilent };
    } finally {
      stoppingRecording = false;
    }
  }

  async function toggleRecording() {
    if (!recorder) return { ok: false, error: 'Recorder unavailable' };
    if (stoppingRecording) return { ok: false, error: 'Stopping recording' };

    if (!recorder.isRecording()) {
      const video = bridge.getVideoElement();
      const res = recorder.start(video, {
        onLimitReached: () => stopRecordingAndSave('limit')
      });
      if (!res.ok) {
        panel.setOpen(true);
        panel.showToast(res.error);
        return res;
      }
      const info = bridge.getCurrentTimeInfo(panel.getLiveOffset());
      recordingStartTimestamp = Core.formatTimestamp(info.seconds, panel.getFormatOptions());
      panel.setOpen(true);
      panel.setRecordingState(true, 0);
      clearInterval(recTimer);
      recTimer = setInterval(() => {
        if (recorder && recorder.isRecording()) {
          panel.setRecordingState(true, recorder.getElapsedMs());
        }
      }, 250);
      panel.showToast(I18n.t('toastRecStarted'));
      return { ok: true, recording: true };
    }

    return stopRecordingAndSave('manual');
  }

  async function init() {
    if (root.__chzzkStampInitialized) return;
    root.__chzzkStampInitialized = true;

    const settings = await Storage.getSettings();
    I18n.setLanguage(settings.language || 'auto');

    bridge = new Bridge();
    recorder = new Recorder();
    panel = new Panel({
      getTimeInfo: () => bridge.getCurrentTimeInfo(panel.getLiveOffset()),
      onStamp: () => triggerStamp(true),
      onToggleRecord: () => toggleRecording(),
      onSeekTo: (sec) => bridge.seekTo(sec),
      onSeekBy: (delta) => bridge.seekBy(delta),
      onTextChange: (text) => scheduleSave(text),
      onLiveOffsetChange: (offset) => {
        saveSettingsSafe({ liveOffsetSeconds: offset });
        scheduleSave(panel.getText());
      },
      onLanguageChange: () => {
        bridge.updateButtonLabels();
      },
      onOpenChange: (isOpen) => {
        bridge.setButtonActive(isOpen);
      },
      onSettingsChange: (partial) => {
        saveSettingsSafe(partial);
      }
    });

    panel.applySettings(settings);

    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (!Storage.isExtensionContextValid() || areaName !== 'local') return;
        if (changes[Storage.SETTINGS_KEY]) {
          const newVal = changes[Storage.SETTINGS_KEY].newValue;
          if (newVal && newVal.language && newVal.language !== panel.languageSetting) {
            panel.applyLanguage(newVal.language);
            bridge.updateButtonLabels();
          }
        }
        if (
          currentKey &&
          changes[currentKey] &&
          changes[currentKey].newValue === undefined &&
          panel.getText().trim() !== ''
        ) {
          clearTimeout(saveTimer);
          saveTimer = null;
          panel.closeConfirm();
          panel.setText('');
          panel.setStatusKey('statusSaved', true);
        }
      });
    }

    bridge.onUrlChange(async () => {
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
        await persistCurrentMemo(panel.getText(), buildMetaSnapshot());
      }
      if (recorder && recorder.isRecording()) {
        clearInterval(recTimer);
        recTimer = null;
        recordingStartTimestamp = '';
        recorder.cancel();
        panel.setRecordingState(false, 0);
      }
      panel.closeConfirm();
      panel.clearRecordedAudio();
      if (!Storage.isExtensionContextValid()) return;
      await loadMemoForCurrentPage({ carryTextIfMigrating: false });
    });

    bridge.onDetailUpdate(async ({ pageInfo }) => {
      if (!Storage.isExtensionContextValid()) return;
      currentPageInfo = pageInfo;
      captureCurrentPageMeta();
      panel.setPageMeta({
        mode: pageInfo.type,
        title: currentPageTitle
      });
      if (pageInfo.type === 'live' && bridge.liveDetail && bridge.liveDetail.liveId) {
        const expectedKey = Core.buildStorageKey(pageInfo, bridge.liveDetail.liveId);
        if (expectedKey && expectedKey !== currentKey) {
          await loadMemoForCurrentPage({ carryTextIfMigrating: true });
        }
      }
    });

    bridge.start({
      onLeftClick: () => panel.toggleOpen(),
      onRightClick: () => triggerStamp(false),
      isActive: () => Boolean(panel && panel.isOpen)
    });

    await loadMemoForCurrentPage({ carryTextIfMigrating: false });

    // Global keyboard shortcut fallback (Alt+S / Alt+Shift+S / Alt+R)
    window.addEventListener(
      'keydown',
      (e) => {
        const action = Core.matchShortcut(e);
        if (!action || !guardShortcut()) return;
        e.preventDefault();
        e.stopPropagation();
        if (action === 'toggle-panel') {
          panel.toggleOpen();
        } else if (action === 'stamp-now') {
          triggerStamp(true);
        } else if (action === 'toggle-record') {
          toggleRecording();
        }
      },
      true
    );

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        flushPendingMemo();
      }
    });

    window.addEventListener('pagehide', () => {
      flushPendingMemo();
    });

    window.addEventListener('beforeunload', () => {
      flushPendingMemo();
      if (recorder && recorder.isRecording()) {
        clearInterval(recTimer);
        recTimer = null;
        recordingStartTimestamp = '';
        recorder.cancel();
      }
    });

    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (!sender || sender.id !== chrome.runtime.id) return false;
        if (!message || !message.type) return false;
        if (message.type === 'STAMP_NOW') {
          if (message.fromCommand && !guardShortcut()) {
            sendResponse({ ok: true, skipped: true });
            return false;
          }
          const ts = triggerStamp(true);
          sendResponse({ ok: true, timestamp: ts });
          return false;
        }
        if (message.type === 'TOGGLE_PANEL') {
          if (message.fromCommand && !guardShortcut()) {
            sendResponse({ ok: true, skipped: true });
            return false;
          }
          panel.toggleOpen();
          sendResponse({ ok: true, isOpen: panel.isOpen });
          return false;
        }
        if (message.type === 'TOGGLE_RECORD') {
          if (message.fromCommand && !guardShortcut()) {
            sendResponse({ ok: true, skipped: true });
            return false;
          }
          toggleRecording().then(sendResponse);
          return true;
        }
        if (message.type === 'GET_PAGE_STATUS') {
          const info = bridge.getCurrentTimeInfo(panel.getLiveOffset());
          sendResponse({
            ok: true,
            mode: currentPageInfo.type,
            title: bridge.getTitle(),
            isOpen: panel.isOpen,
            currentFormatted: Core.formatTimestamp(info.seconds, panel.getFormatOptions()),
            key: currentKey
          });
          return false;
        }
        return false;
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
