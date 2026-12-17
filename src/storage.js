(function (root) {
  'use strict';

  const Core = root.ChzzkStamp && root.ChzzkStamp.Core;
  const SETTINGS_KEY = 'chzzk_stamp_settings';
  const MEMO_PREFIX = 'memo:';
  const MAX_KEY_LENGTH = 200;

  const VALID_TIME_FORMATS = ['auto', 'h:mm:ss', 'hh:mm:ss'];
  const SETLIST_SLOT_COUNT = 5;
  const MAX_SETLIST_HEADER_LENGTH = 500;
  const DEFAULT_SETLIST_HEADERS = ['♫SETLIST♫', '', '', '', ''];
  let settingsWriteQueue = Promise.resolve();

  const DEFAULT_SETTINGS = {
    timeFormat: 'auto',
    alwaysHours: false,
    panelPos: { right: 24, bottom: 80 },
    panelSize: { width: 340, height: 420 },
    panelOpen: false,
    liveOffsetSeconds: 0,
    language: 'auto',
    setlistHeaders: DEFAULT_SETLIST_HEADERS.slice(),
    activeSetlistIndex: 0
  };

  function isExtensionContextValid() {
    try {
      return typeof chrome !== 'undefined' && Boolean(chrome.runtime && chrome.runtime.id);
    } catch (_) {
      return false;
    }
  }

  function isContextInvalidatedError(err) {
    return Boolean(err && String(err.message || err).includes('Extension context invalidated'));
  }

  function getStorageArea() {
    if (isExtensionContextValid() && chrome.storage && chrome.storage.local) {
      return chrome.storage.local;
    }
    return null;
  }

  function isSafeMemoKey(key) {
    return (
      typeof key === 'string' &&
      key.startsWith(MEMO_PREFIX) &&
      key.length > MEMO_PREFIX.length &&
      key.length <= MAX_KEY_LENGTH &&
      key !== '__proto__' &&
      key !== 'constructor' &&
      key !== 'prototype'
    );
  }

  function sanitizeUrl(url) {
    if (typeof url !== 'string' || !url) return '';
    if (Core && typeof Core.isSafeChzzkUrl === 'function') {
      return Core.isSafeChzzkUrl(url) ? url : '';
    }
    return url.startsWith('https://chzzk.naver.com/') ? url : '';
  }

  function normalizeSetlistHeaders(arr, fallback) {
    const baseArr = Array.isArray(fallback) ? fallback : DEFAULT_SETLIST_HEADERS;
    const out = [];
    for (let i = 0; i < SETLIST_SLOT_COUNT; i++) {
      const val = arr && typeof arr[i] === 'string' ? arr[i] : baseArr[i];
      out.push(typeof val === 'string' ? val.slice(0, MAX_SETLIST_HEADER_LENGTH) : '');
    }
    return out;
  }

  function sanitizeSettings(raw, base) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const out = {
      timeFormat: base.timeFormat,
      alwaysHours: base.alwaysHours,
      panelPos: { ...base.panelPos },
      panelSize: { ...base.panelSize },
      panelOpen: base.panelOpen,
      liveOffsetSeconds: base.liveOffsetSeconds,
      language: base.language,
      setlistHeaders: normalizeSetlistHeaders(base.setlistHeaders, DEFAULT_SETLIST_HEADERS),
      activeSetlistIndex: base.activeSetlistIndex
    };

    if (typeof src.timeFormat === 'string' && VALID_TIME_FORMATS.includes(src.timeFormat)) {
      out.timeFormat = src.timeFormat;
      out.alwaysHours = src.timeFormat === 'hh:mm:ss';
    } else if (typeof src.alwaysHours === 'boolean') {
      out.alwaysHours = src.alwaysHours;
      out.timeFormat = src.alwaysHours ? 'hh:mm:ss' : 'auto';
    }
    if (typeof src.panelOpen === 'boolean') out.panelOpen = src.panelOpen;
    if (Number.isFinite(src.liveOffsetSeconds)) out.liveOffsetSeconds = Math.trunc(src.liveOffsetSeconds);
    if (typeof src.language === 'string' && src.language.length <= 16) out.language = src.language;
    if (Array.isArray(src.setlistHeaders)) {
      out.setlistHeaders = normalizeSetlistHeaders(src.setlistHeaders, out.setlistHeaders);
    }
    if (Number.isFinite(src.activeSetlistIndex)) {
      out.activeSetlistIndex = Math.max(
        0,
        Math.min(SETLIST_SLOT_COUNT - 1, Math.trunc(src.activeSetlistIndex))
      );
    }

    if (src.panelPos && typeof src.panelPos === 'object') {
      if (Number.isFinite(src.panelPos.right)) out.panelPos.right = src.panelPos.right;
      if (Number.isFinite(src.panelPos.bottom)) out.panelPos.bottom = src.panelPos.bottom;
    }
    if (src.panelSize && typeof src.panelSize === 'object') {
      if (Number.isFinite(src.panelSize.width)) out.panelSize.width = src.panelSize.width;
      if (Number.isFinite(src.panelSize.height)) out.panelSize.height = src.panelSize.height;
    }

    return out;
  }

  /**
   * Get a single memo object by storage key.
   * @param {string} key
   * @returns {Promise<object|null>}
   */
  async function getMemo(key) {
    if (!isSafeMemoKey(key)) return null;
    const area = getStorageArea();
    if (!area) return null;
    try {
      const result = await area.get(key);
      return result && result[key] ? result[key] : null;
    } catch (err) {
      if (isContextInvalidatedError(err)) return null;
      throw err;
    }
  }

  /**
   * Save a memo object under memoObj.key.
   * @param {object} memoObj
   * @returns {Promise<object>}
   */
  async function saveMemo(memoObj) {
    if (!memoObj || !isSafeMemoKey(memoObj.key)) {
      throw new Error('Invalid memo key');
    }
    const payload = {
      key: memoObj.key,
      type: typeof memoObj.type === 'string' ? memoObj.type : 'other',
      channelId: memoObj.channelId ? String(memoObj.channelId) : null,
      liveId: memoObj.liveId !== undefined && memoObj.liveId !== null ? memoObj.liveId : null,
      videoNo: memoObj.videoNo ? String(memoObj.videoNo) : null,
      clipId: memoObj.clipId ? String(memoObj.clipId) : null,
      title: typeof memoObj.title === 'string' ? memoObj.title : '',
      url: sanitizeUrl(memoObj.url),
      text: typeof memoObj.text === 'string' ? memoObj.text : '',
      liveOffsetSeconds: Number.isFinite(memoObj.liveOffsetSeconds) ? memoObj.liveOffsetSeconds : 0,
      updatedAt: Number.isFinite(memoObj.updatedAt) ? memoObj.updatedAt : Date.now()
    };
    const area = getStorageArea();
    if (area) {
      try {
        await area.set({ [payload.key]: payload });
      } catch (err) {
        if (!isContextInvalidatedError(err)) throw err;
      }
    }
    return payload;
  }

  /**
   * Delete a memo by storage key.
   * @param {string} key
   * @returns {Promise<void>}
   */
  async function deleteMemo(key) {
    if (!isSafeMemoKey(key)) return;
    const area = getStorageArea();
    if (!area) return;
    try {
      await area.remove(key);
    } catch (err) {
      if (!isContextInvalidatedError(err)) throw err;
    }
  }

  /**
   * List all saved memos sorted by updatedAt descending.
   * @returns {Promise<Array<object>>}
   */
  async function listMemos() {
    const area = getStorageArea();
    if (!area) return [];
    try {
      const all = await area.get(null);
      const memos = [];
      for (const [key, val] of Object.entries(all || {})) {
        if (isSafeMemoKey(key) && val && typeof val === 'object') {
          memos.push(val);
        }
      }
      memos.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      return memos;
    } catch (err) {
      if (isContextInvalidatedError(err)) return [];
      throw err;
    }
  }

  /**
   * Get extension settings merged with defaults.
   * @returns {Promise<object>}
   */
  async function getSettings() {
    const area = getStorageArea();
    if (!area) {
      return sanitizeSettings(null, DEFAULT_SETTINGS);
    }
    try {
      const result = await area.get(SETTINGS_KEY);
      const saved = (result && result[SETTINGS_KEY]) || null;
      return sanitizeSettings(saved, DEFAULT_SETTINGS);
    } catch (err) {
      if (isContextInvalidatedError(err)) {
        return sanitizeSettings(null, DEFAULT_SETTINGS);
      }
      throw err;
    }
  }

  /**
   * Get extension settings and all saved memos in a single storage read.
   * @returns {Promise<{ settings: object, memos: Array<object> }>}
   */
  async function getSettingsAndMemos() {
    const area = getStorageArea();
    if (!area) {
      return { settings: sanitizeSettings(null, DEFAULT_SETTINGS), memos: [] };
    }
    try {
      const all = await area.get(null);
      const saved = (all && all[SETTINGS_KEY]) || null;
      const settings = sanitizeSettings(saved, DEFAULT_SETTINGS);
      const memos = [];
      for (const [key, val] of Object.entries(all || {})) {
        if (isSafeMemoKey(key) && val && typeof val === 'object') {
          memos.push(val);
        }
      }
      memos.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      return { settings, memos };
    } catch (err) {
      if (isContextInvalidatedError(err)) {
        return { settings: sanitizeSettings(null, DEFAULT_SETTINGS), memos: [] };
      }
      throw err;
    }
  }

  /**
   * Partially update extension settings (whitelisted fields only).
   * @param {object} partial
   * @returns {Promise<object>}
   */
  function saveSettings(partial) {
    const run = async () => {
      const current = await getSettings();
      const next = sanitizeSettings(partial, current);
      const area = getStorageArea();
      if (area) {
        try {
          await area.set({ [SETTINGS_KEY]: next });
        } catch (err) {
          if (!isContextInvalidatedError(err)) throw err;
        }
      }
      return next;
    };
    const result = settingsWriteQueue.then(run, run);
    settingsWriteQueue = result.catch(() => {});
    return result;
  }

  root.ChzzkStamp = root.ChzzkStamp || {};
  root.ChzzkStamp.Storage = {
    SETTINGS_KEY,
    MEMO_PREFIX,
    DEFAULT_SETTINGS,
    isExtensionContextValid,
    isSafeMemoKey,
    getMemo,
    saveMemo,
    deleteMemo,
    listMemos,
    getSettings,
    getSettingsAndMemos,
    saveSettings
  };
})(typeof window !== 'undefined' ? window : globalThis);
