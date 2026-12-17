'use strict';

const FETCH_TIMEOUT_MS = 10000;
const OFFSCREEN_DOCUMENT_PATH = 'offscreen/offscreen.html';
let creatingOffscreenPromise = null;

function isValidChannelId(id) {
  return typeof id === 'string' && /^[0-9A-Za-z_-]{1,64}$/.test(id);
}

function isValidVideoNo(no) {
  return typeof no === 'string' && /^\d{1,20}$/.test(no);
}

function isSafeAudioDataUrl(url) {
  return (
    typeof url === 'string' &&
    /^data:audio\/(wav|webm|ogg);base64,[A-Za-z0-9+/=]+$/.test(url)
  );
}

function isSafeAudioFilename(name) {
  return (
    typeof name === 'string' &&
    !name.includes('..') &&
    /^[A-Za-z0-9_.-]+\.(wav|webm|ogg)$/.test(name)
  );
}

function isExtensionPageSender(sender) {
  if (!sender || sender.id !== chrome.runtime.id) return false;
  if (sender.tab) return false;
  const extOrigin = chrome.runtime.getURL('');
  return typeof sender.url === 'string' && sender.url.startsWith(extOrigin);
}

async function fetchJsonWithFallback(urls, timeoutMs) {
  const limitMs = Number.isFinite(timeoutMs) ? timeoutMs : FETCH_TIMEOUT_MS;
  let lastError = null;
  for (const url of urls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), limitMs);
    try {
      const response = await fetch(url, {
        method: 'GET',
        credentials: 'omit',
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });
      if (!response.ok) {
        lastError = new Error(`HTTP ${response.status}`);
        continue;
      }
      const data = await response.json();
      if (data && data.code === 200 && data.content) {
        return data.content;
      }
      lastError = new Error((data && data.message) || 'Empty CHZZK API content');
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError || new Error('Failed to fetch CHZZK API');
}

async function fetchLiveDetail(channelId) {
  if (!isValidChannelId(channelId)) {
    return { ok: false, error: 'Invalid channelId' };
  }
  const encodedId = encodeURIComponent(channelId);
  const urls = [
    `https://api.chzzk.naver.com/service/v3/channels/${encodedId}/live-detail`,
    `https://api.chzzk.naver.com/service/v2/channels/${encodedId}/live-detail`
  ];
  try {
    const c = await fetchJsonWithFallback(urls, FETCH_TIMEOUT_MS);
    return {
      ok: true,
      content: {
        liveId: c.liveId ?? null,
        liveTitle: typeof c.liveTitle === 'string' ? c.liveTitle : '',
        status: typeof c.status === 'string' ? c.status : '',
        openDate: typeof c.openDate === 'string' ? c.openDate : null,
        channelName: (c.channel && typeof c.channel.channelName === 'string' && c.channel.channelName) || ''
      }
    };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

async function fetchVideoDetail(videoNo) {
  const normalizedNo = videoNo !== undefined && videoNo !== null ? String(videoNo) : '';
  if (!isValidVideoNo(normalizedNo)) {
    return { ok: false, error: 'Invalid videoNo' };
  }
  const encodedNo = encodeURIComponent(normalizedNo);
  const urls = [
    `https://api.chzzk.naver.com/service/v3/videos/${encodedNo}`,
    `https://api.chzzk.naver.com/service/v2/videos/${encodedNo}`
  ];
  try {
    const c = await fetchJsonWithFallback(urls, FETCH_TIMEOUT_MS);
    return {
      ok: true,
      content: {
        videoNo: c.videoNo ?? normalizedNo,
        videoTitle: typeof c.videoTitle === 'string' ? c.videoTitle : '',
        duration: Number.isFinite(c.duration) ? c.duration : null,
        channelName: (c.channel && typeof c.channel.channelName === 'string' && c.channel.channelName) || ''
      }
    };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

async function hasOffscreenDocument() {
  if (typeof chrome.runtime.getContexts === 'function') {
    const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH);
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [offscreenUrl]
    });
    return contexts.length > 0;
  }
  return false;
}

async function ensureOffscreenDocument() {
  if (await hasOffscreenDocument()) return;
  if (creatingOffscreenPromise) {
    await creatingOffscreenPromise;
    return;
  }
  creatingOffscreenPromise = chrome.offscreen.createDocument({
    url: OFFSCREEN_DOCUMENT_PATH,
    reasons: ['USER_MEDIA'],
    justification: 'Record CHZZK tab audio when video.captureStream is unavailable'
  });
  try {
    await creatingOffscreenPromise;
  } finally {
    creatingOffscreenPromise = null;
  }
}

async function closeOffscreenDocument() {
  try {
    if (await hasOffscreenDocument()) {
      await chrome.offscreen.closeDocument();
    }
  } catch (_) {}
}

async function downloadAudioUrl(dataUrl, filename) {
  if (!isSafeAudioDataUrl(dataUrl) || !isSafeAudioFilename(filename)) {
    return { ok: false, error: 'Invalid audio download payload' };
  }
  try {
    const downloadId = await chrome.downloads.download({
      url: dataUrl,
      filename,
      saveAs: false
    });
    return { ok: true, downloadId };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!sender || sender.id !== chrome.runtime.id) return false;
  if (!message || typeof message.type !== 'string') return false;

  if (message.type === 'FETCH_LIVE_DETAIL') {
    fetchLiveDetail(message.channelId).then(sendResponse);
    return true;
  }

  if (message.type === 'FETCH_VIDEO_DETAIL') {
    fetchVideoDetail(message.videoNo).then(sendResponse);
    return true;
  }

  if (message.type === 'START_TAB_RECORDING') {
    if (!isExtensionPageSender(sender)) {
      sendResponse({ ok: false, error: 'Unauthorized sender' });
      return false;
    }
    (async () => {
      try {
        await ensureOffscreenDocument();
        const res = await chrome.runtime.sendMessage({
          target: 'offscreen',
          type: 'OFFSCREEN_START_RECORDING',
          streamId: typeof message.streamId === 'string' ? message.streamId : '',
          timestampStr: typeof message.timestampStr === 'string' ? message.timestampStr : '',
          lang: typeof message.lang === 'string' ? message.lang : ''
        });
        if (!res || !res.ok) {
          await closeOffscreenDocument();
        }
        sendResponse(res || { ok: false, error: 'No response from offscreen' });
      } catch (err) {
        await closeOffscreenDocument();
        sendResponse({ ok: false, error: err && err.message ? err.message : String(err) });
      }
    })();
    return true;
  }

  if (message.type === 'STOP_TAB_RECORDING') {
    if (!isExtensionPageSender(sender)) {
      sendResponse({ ok: false, error: 'Unauthorized sender' });
      return false;
    }
    (async () => {
      try {
        if (!(await hasOffscreenDocument())) {
          sendResponse({ ok: false, error: 'Tab recording is not active' });
          return;
        }
        const res = await chrome.runtime.sendMessage({
          target: 'offscreen',
          type: 'OFFSCREEN_STOP_RECORDING'
        });
        if (!res || !res.ok) {
          sendResponse(res || { ok: false, error: 'Failed to stop recording' });
          return;
        }
        const dl = await downloadAudioUrl(res.dataUrl, res.filename);
        if (!dl.ok) {
          sendResponse({ ok: false, error: dl.error || 'Download failed' });
          return;
        }
        sendResponse({
          ok: true,
          filename: res.filename,
          ext: res.ext,
          durationMs: res.durationMs,
          isSilent: res.isSilent
        });
      } catch (err) {
        sendResponse({ ok: false, error: err && err.message ? err.message : String(err) });
      } finally {
        await closeOffscreenDocument();
      }
    })();
    return true;
  }

  if (message.type === 'OFFSCREEN_RECORDING_ENDED') {
    if (!isExtensionPageSender(sender)) {
      sendResponse({ ok: false, error: 'Unauthorized sender' });
      return false;
    }
    (async () => {
      try {
        if (message.dataUrl && message.filename) {
          await downloadAudioUrl(message.dataUrl, message.filename);
        }
      } finally {
        await closeOffscreenDocument();
        sendResponse({ ok: true });
      }
    })();
    return true;
  }

  if (message.type === 'GET_TAB_RECORDING_STATE') {
    if (!isExtensionPageSender(sender)) {
      sendResponse({ recording: false });
      return false;
    }
    (async () => {
      try {
        if (!(await hasOffscreenDocument())) {
          sendResponse({ recording: false });
          return;
        }
        const res = await chrome.runtime.sendMessage({
          target: 'offscreen',
          type: 'OFFSCREEN_GET_STATE'
        });
        sendResponse(res || { recording: false });
      } catch (_) {
        sendResponse({ recording: false });
      }
    })();
    return true;
  }

  return false;
});

chrome.commands.onCommand.addListener(async (command) => {
  const actionType =
    command === 'stamp-now'
      ? 'STAMP_NOW'
      : command === 'toggle-panel'
      ? 'TOGGLE_PANEL'
      : command === 'toggle-record'
      ? 'TOGGLE_RECORD'
      : null;
  if (!actionType) return;

  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs && tabs[0];
    if (!tab || !tab.id || !tab.url || !tab.url.startsWith('https://chzzk.naver.com/')) {
      return;
    }
    await chrome.tabs.sendMessage(tab.id, { type: actionType, fromCommand: true });
  } catch (_) {
    // Content script may not be ready on non-player routes
  }
});
