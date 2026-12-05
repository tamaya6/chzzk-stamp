(function () {
  'use strict';

  const AudioUtils = window.ChzzkStamp && window.ChzzkStamp.AudioUtils;
  const I18n = window.ChzzkStamp && window.ChzzkStamp.I18n;
  const MAX_RECORDING_BYTES = 25 * 1024 * 1024;

  function msg(key, params) {
    return I18n ? I18n.t(key, params) : key;
  }

  let activeStream = null;
  let passthroughCtx = null;
  let mediaRecorder = null;
  let chunks = [];
  let recordedBytes = 0;
  let startedAt = 0;
  let startTimestampStr = '';
  let mimeType = '';

  async function cleanup() {
    if (activeStream) {
      for (const track of activeStream.getTracks()) {
        try {
          track.stop();
        } catch (_) {}
      }
      activeStream = null;
    }
    if (passthroughCtx) {
      try {
        await passthroughCtx.close();
      } catch (_) {}
      passthroughCtx = null;
    }
    mediaRecorder = null;
  }

  async function startRecording({ streamId, timestampStr, lang }) {
    if (I18n && lang) {
      I18n.setLanguage(lang);
    }
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      return { ok: false, error: msg('recErrAlready') };
    }
    if (!streamId || typeof streamId !== 'string') {
      return { ok: false, error: msg('tabRecErrNoStreamId') };
    }

    try {
      activeStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          mandatory: {
            chromeMediaSource: 'tab',
            chromeMediaSourceId: streamId
          }
        },
        video: false
      });
    } catch (err) {
      return {
        ok: false,
        error: msg('tabRecErrGetUserMedia', { detail: err && err.message ? err.message : String(err) })
      };
    }

    // Pass audio through to destination so the user keeps hearing the stream
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      passthroughCtx = new AudioCtx();
      const source = passthroughCtx.createMediaStreamSource(activeStream);
      source.connect(passthroughCtx.destination);
    } catch (_) {
      // Non-fatal if passthrough fails, continue recording
    }

    chunks = [];
    recordedBytes = 0;
    mimeType = AudioUtils ? AudioUtils.pickSupportedMimeType() : '';
    startTimestampStr = typeof timestampStr === 'string' ? timestampStr : '';

    try {
      mediaRecorder = mimeType
        ? new MediaRecorder(activeStream, { mimeType })
        : new MediaRecorder(activeStream);
    } catch (err) {
      await cleanup();
      return {
        ok: false,
        error: msg('tabRecErrInitFailed', { detail: err && err.message ? err.message : String(err) })
      };
    }

    mediaRecorder.ondataavailable = (e) => {
      if (!e.data || e.data.size === 0) return;
      if (recordedBytes + e.data.size <= MAX_RECORDING_BYTES) {
        chunks.push(e.data);
        recordedBytes += e.data.size;
      }
    };

    mediaRecorder.onerror = () => {
      cleanup();
    };

    startedAt = Date.now();
    mediaRecorder.start(250);
    return { ok: true, startedAt };
  }

  function stopRecording() {
    if (!mediaRecorder || mediaRecorder.state === 'inactive') {
      return Promise.resolve({ ok: false, error: msg('tabRecErrNotRecording') });
    }

    const recorder = mediaRecorder;
    const recStart = startedAt;
    const tsStr = startTimestampStr;
    const fallbackMime = mimeType || 'audio/webm';

    return new Promise((resolve) => {
      recorder.onstop = async () => {
        const durationMs = Math.max(0, Date.now() - recStart);
        const rawBlob = new Blob(chunks, { type: recorder.mimeType || fallbackMime });
        chunks = [];
        recordedBytes = 0;
        startedAt = 0;
        startTimestampStr = '';
        await cleanup();

        if (rawBlob.size === 0) {
          resolve({ ok: false, error: msg('recErrEmptyData') });
          return;
        }

        const encoded = await AudioUtils.decodeBlobToWavBytes(rawBlob, 16000);
        const base64 = AudioUtils.uint8ArrayToBase64(encoded.bytes);
        const dataUrl = `data:${encoded.mime};base64,${base64}`;
        const filename = AudioUtils.buildRecordingFilename({
          timestampStr: tsStr,
          date: new Date(),
          ext: encoded.ext
        });

        resolve({
          ok: true,
          dataUrl,
          filename,
          ext: encoded.ext,
          durationMs,
          isSilent: encoded.isSilent
        });
      };

      try {
        recorder.stop();
      } catch (err) {
        chunks = [];
        recordedBytes = 0;
        cleanup().then(() => {
          resolve({
            ok: false,
            error: msg('recErrStopFailed', { detail: err && err.message ? err.message : String(err) })
          });
        });
      }
    });
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!sender || sender.id !== chrome.runtime.id) return false;
    if (!message || message.target !== 'offscreen') return false;

    if (message.type === 'OFFSCREEN_START_RECORDING') {
      startRecording(message).then(sendResponse);
      return true;
    }

    if (message.type === 'OFFSCREEN_STOP_RECORDING') {
      stopRecording().then(sendResponse);
      return true;
    }

    if (message.type === 'OFFSCREEN_GET_STATE') {
      sendResponse({
        recording: Boolean(mediaRecorder && mediaRecorder.state === 'recording'),
        startedAt
      });
      return false;
    }

    return false;
  });
})();
