(function () {
  'use strict';

  const { Core, Storage, I18n } = window.ChzzkStamp;
  const activeSection = document.getElementById('activeSection');
  const activeBadge = document.getElementById('activeBadge');
  const activeTitle = document.getElementById('activeTitle');
  const togglePanelBtn = document.getElementById('togglePanelBtn');
  const stampNowBtn = document.getElementById('stampNowBtn');
  const tabRecordBtn = document.getElementById('tabRecordBtn');
  const tabRecHint = document.getElementById('tabRecHint');
  const langSelect = document.getElementById('langSelect');
  const exportBtn = document.getElementById('exportBtn');
  const listHeaderLabel = document.getElementById('listHeaderLabel');
  const memoListEl = document.getElementById('memoList');
  const memoCountEl = document.getElementById('memoCount');
  const confirmOverlay = document.getElementById('confirmOverlay');
  const confirmTitleEl = document.getElementById('confirmTitle');
  const confirmMsgEl = document.getElementById('confirmMsg');
  const confirmCancelBtn = document.getElementById('confirmCancelBtn');
  const confirmOkBtn = document.getElementById('confirmOkBtn');
  const toastEl = document.getElementById('toast');

  const MEMO_PAGE_SIZE = 20;
  const IPC_TIMEOUT_MS = 5000;

  let activeTabId = null;
  let activeTimestampStr = '';
  let isTabRecording = false;
  let tabRecStartedAt = 0;
  let tabRecTimer = null;
  let toastTimer = null;
  let confirmCallback = null;
  let cachedMemos = [];
  let renderedCount = 0;

  function t(key, params) {
    return I18n ? I18n.t(key, params) : key;
  }

  function applyPopupTranslations() {
    document.documentElement.lang = I18n ? I18n.getLanguage() : 'en';
    exportBtn.textContent = t('popupExportBtn');
    exportBtn.title = t('popupExportTitle');
    togglePanelBtn.textContent = t('popupTogglePanelBtn');
    stampNowBtn.textContent = t('popupStampNowBtn');
    listHeaderLabel.textContent = t('popupSavedListHeader');
    confirmCancelBtn.textContent = t('cancelBtn');
    updateTabRecButton();
  }

  function openConfirm({ title, message, confirmLabel, onConfirm }) {
    confirmCallback = typeof onConfirm === 'function' ? onConfirm : null;
    confirmTitleEl.textContent = title || '';
    confirmMsgEl.textContent = message || '';
    confirmCancelBtn.textContent = t('cancelBtn');
    confirmOkBtn.textContent = confirmLabel || t('popupDeleteBtn');
    confirmOverlay.classList.remove('hidden');
    setTimeout(() => {
      try {
        confirmCancelBtn.focus();
      } catch (_) {}
    }, 20);
  }

  function closeConfirm() {
    confirmCallback = null;
    confirmOverlay.classList.add('hidden');
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 1800);
  }

  function formatDateTime(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function applyBadge(el, type) {
    el.className = 'badge';
    if (type === 'live') {
      el.textContent = 'LIVE';
      el.classList.add('live');
    } else if (type === 'vod') {
      el.textContent = 'VOD';
      el.classList.add('vod');
    } else if (type === 'clip') {
      el.textContent = 'CLIP';
      el.classList.add('clip');
    } else {
      el.textContent = 'CHZZK';
    }
  }

  function updateTabRecButton() {
    if (!tabRecordBtn) return;
    if (isTabRecording) {
      const sec = Math.max(0, Math.floor((Date.now() - tabRecStartedAt) / 1000));
      const m = String(Math.floor(sec / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      tabRecordBtn.classList.add('recording');
      tabRecordBtn.textContent = t('popupTabRecStopBtn', { ts: `${m}:${s}` });
      if (tabRecHint) tabRecHint.textContent = t('popupTabRecHintActive');
    } else {
      tabRecordBtn.classList.remove('recording');
      tabRecordBtn.textContent = t('popupTabRecStartBtn');
      if (tabRecHint) tabRecHint.textContent = t('popupTabRecHintIdle');
    }
  }

  function startTabRecTicker() {
    clearInterval(tabRecTimer);
    tabRecTimer = setInterval(updateTabRecButton, 250);
    updateTabRecButton();
  }

  function stopTabRecTicker() {
    clearInterval(tabRecTimer);
    tabRecTimer = null;
    updateTabRecButton();
  }

  function withTimeout(promise, ms) {
    return new Promise((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(null);
        }
      }, ms);
      Promise.resolve(promise)
        .then((val) => {
          if (!settled) {
            settled = true;
            resolve(val);
          }
        })
        .catch(() => {
          if (!settled) {
            settled = true;
            resolve(null);
          }
        })
        .finally(() => clearTimeout(timer));
    });
  }

  function applyTabRecordingState(state) {
    if (state && state.recording) {
      isTabRecording = true;
      tabRecStartedAt = state.startedAt || Date.now();
      startTabRecTicker();
    } else {
      isTabRecording = false;
      stopTabRecTicker();
    }
  }

  async function initActiveTab() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      if (!tab || !tab.id || !tab.url || !tab.url.startsWith('https://chzzk.naver.com/')) {
        return;
      }
      activeTabId = tab.id;
      const statusTask = withTimeout(
        chrome.tabs.sendMessage(activeTabId, { type: 'GET_PAGE_STATUS' }),
        IPC_TIMEOUT_MS
      ).then((status) => {
        if (status && status.ok) {
          activeSection.classList.remove('hidden');
          applyBadge(activeBadge, status.mode);
          activeTitle.textContent = status.title || 'CHZZK';
          activeTimestampStr = status.currentFormatted || '';
        }
      });

      const recTask = withTimeout(
        chrome.runtime.sendMessage({ type: 'GET_TAB_RECORDING_STATE' }),
        IPC_TIMEOUT_MS
      ).then((recState) => {
        if (recState !== null) {
          applyTabRecordingState(recState);
        }
      });

      await Promise.allSettled([statusTask, recTask]);
    } catch (_) {
      // Tab might not have content script ready
    }
  }

  function summarizeMemoText(text) {
    let lineCount = 0;
    const previewLines = [];
    let start = 0;
    const len = text.length;
    while (start <= len) {
      const nl = text.indexOf('\n', start);
      const end = nl === -1 ? len : nl;
      const line = text.slice(start, end);
      if (previewLines.length < 3) {
        previewLines.push(line);
      }
      if (line.trim() !== '') {
        lineCount++;
      }
      if (nl === -1) break;
      start = nl + 1;
    }
    return {
      lineCount,
      previewText: previewLines.join('\n')
    };
  }

  function createMemoCard(memo, index) {
    const card = document.createElement('div');
    card.className = 'memo-item';

    const top = document.createElement('div');
    top.className = 'memo-top';

    const badge = document.createElement('span');
    applyBadge(badge, memo.type);

    const title = document.createElement('span');
    title.className = 'memo-title';
    title.textContent = memo.title || memo.key;
    title.title = memo.title || memo.key;

    top.appendChild(badge);
    top.appendChild(title);
    card.appendChild(top);

    const { lineCount, previewText } = summarizeMemoText(memo.text);
    const info = document.createElement('div');
    info.className = 'memo-info';
    const countSpan = document.createElement('span');
    countSpan.textContent = t('popupLineCount', { count: lineCount });
    const dateSpan = document.createElement('span');
    dateSpan.textContent = formatDateTime(memo.updatedAt);
    info.appendChild(countSpan);
    info.appendChild(dateSpan);
    card.appendChild(info);

    const preview = document.createElement('div');
    preview.className = 'memo-preview';
    preview.textContent = previewText;
    card.appendChild(preview);

    const actions = document.createElement('div');
    actions.className = 'memo-actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-sub';
    copyBtn.textContent = t('popupCopyBtn');
    copyBtn.dataset.action = 'copy';
    copyBtn.dataset.memoIndex = String(index);

    const hasSafeUrl = Boolean(Core && Core.isSafeChzzkUrl(memo.url));
    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'btn btn-sub';
    openBtn.textContent = t('popupOpenBtn');
    openBtn.disabled = !hasSafeUrl;
    openBtn.dataset.action = 'open';
    openBtn.dataset.memoIndex = String(index);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-sub btn-danger';
    delBtn.textContent = t('popupDeleteBtn');
    delBtn.dataset.action = 'delete';
    delBtn.dataset.memoIndex = String(index);

    actions.appendChild(copyBtn);
    actions.appendChild(openBtn);
    actions.appendChild(delBtn);
    card.appendChild(actions);

    return card;
  }

  function appendNextMemoPage() {
    const existingLoadMore = document.getElementById('loadMoreBtn');
    if (existingLoadMore) existingLoadMore.remove();

    const end = Math.min(cachedMemos.length, renderedCount + MEMO_PAGE_SIZE);
    const fragment = document.createDocumentFragment();
    for (let i = renderedCount; i < end; i++) {
      fragment.appendChild(createMemoCard(cachedMemos[i], i));
    }
    renderedCount = end;

    if (renderedCount < cachedMemos.length) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.id = 'loadMoreBtn';
      moreBtn.className = 'btn btn-sub load-more-btn';
      moreBtn.dataset.action = 'load-more';
      moreBtn.textContent = t('popupLoadMoreBtn', { count: cachedMemos.length - renderedCount });
      fragment.appendChild(moreBtn);
    }

    memoListEl.appendChild(fragment);
  }

  function renderMemosFromList(memos) {
    cachedMemos = (memos || []).filter((m) => m.text && m.text.trim() !== '');
    memoCountEl.textContent = t('popupMemoCount', { count: cachedMemos.length });
    memoListEl.innerHTML = '';
    renderedCount = 0;

    if (cachedMemos.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = t('popupEmptyList');
      memoListEl.appendChild(empty);
      return;
    }

    appendNextMemoPage();
  }

  async function renderMemos() {
    const memos = await Storage.listMemos();
    renderMemosFromList(memos);
  }

  memoListEl.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || !memoListEl.contains(btn)) return;

    const action = btn.dataset.action;
    if (action === 'load-more') {
      appendNextMemoPage();
      return;
    }

    const index = Number(btn.dataset.memoIndex);
    const memo = Number.isInteger(index) ? cachedMemos[index] : null;
    if (!memo) return;

    if (action === 'copy') {
      try {
        await navigator.clipboard.writeText(memo.text);
        showToast(t('popupToastCopied'));
      } catch (_) {}
    } else if (action === 'open') {
      if (Core && Core.isSafeChzzkUrl(memo.url)) {
        chrome.tabs.create({ url: memo.url });
      }
    } else if (action === 'delete') {
      const displayTitle = memo.title || memo.key;
      openConfirm({
        title: t('popupDeleteConfirmTitle'),
        message: t('popupDeleteConfirmMsg', { title: displayTitle }),
        confirmLabel: t('popupDeleteConfirmOkBtn'),
        onConfirm: async () => {
          await Storage.deleteMemo(memo.key);
          showToast(t('popupToastDeleted'));
          await renderMemos();
        }
      });
    }
  });

  togglePanelBtn.addEventListener('click', async () => {
    if (!activeTabId) return;
    try {
      await chrome.tabs.sendMessage(activeTabId, { type: 'TOGGLE_PANEL' });
      window.close();
    } catch (_) {
      showToast(t('popupToastReloadPage'));
    }
  });

  stampNowBtn.addEventListener('click', async () => {
    if (!activeTabId) return;
    try {
      const res = await chrome.tabs.sendMessage(activeTabId, { type: 'STAMP_NOW' });
      if (res && res.ok) {
        showToast(t('toastStamped', { ts: res.timestamp }));
        await renderMemos();
      }
    } catch (_) {
      showToast(t('popupToastReloadPage'));
    }
  });

  tabRecordBtn.addEventListener('click', () => {
    if (!activeTabId) return;

    if (!isTabRecording) {
      // Must call getMediaStreamId synchronously inside the user gesture without preceding awaits
      chrome.tabCapture.getMediaStreamId({ targetTabId: activeTabId }, (streamId) => {
        if (chrome.runtime.lastError || !streamId) {
          showToast(
            (chrome.runtime.lastError && chrome.runtime.lastError.message) ||
              t('popupToastTabRecPermissionErr')
          );
          return;
        }
        chrome.runtime.sendMessage(
          {
            type: 'START_TAB_RECORDING',
            streamId,
            timestampStr: activeTimestampStr,
            lang: I18n ? I18n.getLanguage() : 'en'
          },
          (res) => {
            if (res && res.ok) {
              isTabRecording = true;
              tabRecStartedAt = res.startedAt || Date.now();
              startTabRecTicker();
              showToast(t('popupToastTabRecStarted'));
            } else {
              showToast((res && res.error) || t('popupToastTabRecStartErr'));
            }
          }
        );
      });
      return;
    }

    tabRecordBtn.disabled = true;
    tabRecordBtn.textContent = t('popupTabRecConverting');
    chrome.runtime.sendMessage({ type: 'STOP_TAB_RECORDING' }, async (res) => {
      tabRecordBtn.disabled = false;
      isTabRecording = false;
      stopTabRecTicker();
      if (!res || !res.ok) {
        showToast((res && res.error) || t('popupToastTabRecStopErr'));
        return;
      }
      if (res.isSilent) {
        showToast(t('popupToastTabRecSilent'));
      } else {
        showToast(t('toastSavedFile', { filename: res.filename }));
      }
    });
  });

  exportBtn.addEventListener('click', async () => {
    const memos = await Storage.listMemos();
    const nonEmpty = memos.filter((m) => m.text && m.text.trim() !== '');
    const blob = new Blob([JSON.stringify(nonEmpty, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chzzk-stamp-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t('popupToastJsonSaved'));
  });

  langSelect.addEventListener('change', async () => {
    const nextLang = langSelect.value || 'auto';
    if (I18n) I18n.setLanguage(nextLang);
    applyPopupTranslations();
    renderMemosFromList(cachedMemos);
    await Storage.saveSettings({ language: nextLang });
  });

  confirmCancelBtn.addEventListener('click', closeConfirm);
  confirmOverlay.addEventListener('click', (e) => {
    if (e.target === confirmOverlay) {
      closeConfirm();
    }
  });
  confirmOkBtn.addEventListener('click', async () => {
    const cb = confirmCallback;
    closeConfirm();
    if (cb) await cb();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !confirmOverlay.classList.contains('hidden')) {
      e.preventDefault();
      closeConfirm();
    }
  });

  async function init() {
    const activeTabPromise = initActiveTab();
    const { settings, memos } = await Storage.getSettingsAndMemos();
    const langSetting = (settings && settings.language) || 'auto';
    if (I18n) {
      I18n.setLanguage(langSetting);
      langSelect.value = I18n.normalizeLang(langSetting) || 'auto';
    }
    applyPopupTranslations();
    renderMemosFromList(memos);
    await activeTabPromise;
  }

  init();
})();
