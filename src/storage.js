(function (root) {
  'use strict';

  const Core = root.ChzzkStamp && root.ChzzkStamp.Core;
  const SETTINGS_KEY = 'chzzk_stamp_settings';
  const MEMO_PREFIX = 'memo:';
  const MAX_KEY_LENGTH = 200;

  const DEFAULT_SETTINGS = {
    alwaysHours: false,
    panelPos: { right: 24, bottom: 80 },
    panelSize: { width: 340, height: 420 },
    panelOpen: false,
    liveOffsetSeconds: 0,
    language: 'auto',
    autoCopyAiPrompt: true,
    aiPrompt: ''
  };

  function getStorageArea() {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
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

  function sanitizeSettings(raw, base) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const out = {
      alwaysHours: base.alwaysHours,
      panelPos: { ...base.panelPos },
      panelSize: { ...base.panelSize },
      panelOpen: base.panelOpen,
      liveOffsetSeconds: base.liveOffsetSeconds,
      language: base.language,
      autoCopyAiPrompt: base.autoCopyAiPrompt,
      aiPrompt: base.aiPrompt
    };

    if (typeof src.alwaysHours === 'boolean') out.alwaysHours = src.alwaysHours;
    if (typeof src.panelOpen === 'boolean') out.panelOpen = src.panelOpen;
    if (typeof src.autoCopyAiPrompt === 'boolean') out.autoCopyAiPrompt = src.autoCopyAiPrompt;
    if (Number.isFinite(src.liveOffsetSeconds)) out.liveOffsetSeconds = Math.trunc(src.liveOffsetSeconds);
    if (typeof src.language === 'string' && src.language.length <= 16) out.language = src.language;
    if (typeof src.aiPrompt === 'string') out.aiPrompt = src.aiPrompt.slice(0, 2000);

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
    const result = await area.get(key);
    return result && result[key] ? result[key] : null;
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
      await area.set({ [payload.key]: payload });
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
    await area.remove(key);
  }

  /**
   * List all saved memos sorted by updatedAt descending.
   * @returns {Promise<Array<object>>}
   */
  async function listMemos() {
    const area = getStorageArea();
    if (!area) return [];
    const all = await area.get(null);
    const memos = [];
    for (const [key, val] of Object.entries(all || {})) {
      if (isSafeMemoKey(key) && val && typeof val === 'object') {
        memos.push(val);
      }
    }
    memos.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    return memos;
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
    const result = await area.get(SETTINGS_KEY);
    const saved = (result && result[SETTINGS_KEY]) || null;
    return sanitizeSettings(saved, DEFAULT_SETTINGS);
  }

  /**
   * Partially update extension settings (whitelisted fields only).
   * @param {object} partial
   * @returns {Promise<object>}
   */
  async function saveSettings(partial) {
    const current = await getSettings();
    const next = sanitizeSettings(partial, current);
    const area = getStorageArea();
    if (area) {
      await area.set({ [SETTINGS_KEY]: next });
    }
    return next;
  }

  root.ChzzkStamp = root.ChzzkStamp || {};
  root.ChzzkStamp.Storage = {
    SETTINGS_KEY,
    MEMO_PREFIX,
    DEFAULT_SETTINGS,
    isSafeMemoKey,
    getMemo,
    saveMemo,
    deleteMemo,
    listMemos,
    getSettings,
    saveSettings
  };
})(typeof window !== 'undefined' ? window : globalThis);
