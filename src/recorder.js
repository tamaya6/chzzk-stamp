(function (root) {
  'use strict';

  const AudioUtils = root.ChzzkStamp && root.ChzzkStamp.AudioUtils;
  const I18n = root.ChzzkStamp && root.ChzzkStamp.I18n;
  const MAX_RECORDING_BYTES = 25 * 1024 * 1024;

  function msg(key, params) {
    return I18n ? I18n.t(key, params) : key;
  }

  class AudioRecorder {
    constructor() {
      this._recorder = null;
      this._clonedTracks = [];
      this._chunks = [];
      this._recordedBytes = 0;
      this._startedAt = 0;
      this._mimeType = '';
      this._onLimitReached = null;
      this._limitTriggered = false;
    }

    isRecording() {
      return Boolean(this._recorder && this._recorder.state === 'recording');
    }

    getElapsedMs() {
      if (!this.isRecording() || !this._startedAt) return 0;
      return Math.max(0, Date.now() - this._startedAt);
    }

    start(videoElement, options) {
      if (this.isRecording()) {
        return { ok: false, error: msg('recErrAlready') };
      }
      if (!videoElement) {
        return { ok: false, error: msg('recErrNoVideo') };
      }

      const captureFn =
        typeof videoElement.captureStream === 'function'
          ? () => videoElement.captureStream()
          : typeof videoElement.mozCaptureStream === 'function'
          ? () => videoElement.mozCaptureStream()
          : null;

      if (!captureFn) {
        return { ok: false, error: msg('recErrNoCaptureStream') };
      }

      let sourceStream;
      try {
        sourceStream = captureFn();
      } catch (_) {
        return { ok: false, error: msg('recErrStreamFailed') };
      }

      const audioTracks = sourceStream ? sourceStream.getAudioTracks() : [];
      if (!audioTracks || audioTracks.length === 0) {
        return { ok: false, error: msg('recErrNoAudioTrack') };
      }

      this._clonedTracks = audioTracks.map((t) => t.clone());
      const clonedStream = new MediaStream(this._clonedTracks);
      this._chunks = [];
      this._recordedBytes = 0;
      this._onLimitReached = options && typeof options.onLimitReached === 'function' ? options.onLimitReached : null;
      this._limitTriggered = false;
      this._mimeType = AudioUtils ? AudioUtils.pickSupportedMimeType() : '';

      try {
        this._recorder = this._mimeType
          ? new MediaRecorder(clonedStream, { mimeType: this._mimeType })
          : new MediaRecorder(clonedStream);
      } catch (err) {
        this._cleanupTracks();
        return {
          ok: false,
          error: msg('recErrInitFailed', { detail: err && err.message ? err.message : String(err) })
        };
      }

      this._recorder.ondataavailable = (e) => {
        if (!e.data || e.data.size === 0) return;
        if (this._recordedBytes + e.data.size <= MAX_RECORDING_BYTES) {
          this._chunks.push(e.data);
          this._recordedBytes += e.data.size;
        } else if (!this._limitTriggered) {
          this._limitTriggered = true;
          if (this._onLimitReached) {
            const cb = this._onLimitReached;
            setTimeout(() => cb(), 0);
          }
        }
      };

      this._recorder.onerror = () => {
        this._cleanupTracks();
      };

      this._startedAt = Date.now();
      this._recorder.start(250);
      return { ok: true };
    }

    stop() {
      if (!this._recorder || this._recorder.state === 'inactive') {
        this._cleanupTracks();
        return Promise.resolve({ ok: false, error: msg('recErrNotRecording') });
      }

      const recorder = this._recorder;
      const startedAt = this._startedAt;
      const fallbackMime = this._mimeType || 'audio/webm';

      return new Promise((resolve) => {
        recorder.onstop = async () => {
          try {
            const durationMs = Math.max(0, Date.now() - startedAt);
            const rawBlob = new Blob(this._chunks, { type: recorder.mimeType || fallbackMime });
            this._chunks = [];
            this._recordedBytes = 0;
            this._recorder = null;
            this._startedAt = 0;
            this._onLimitReached = null;
            this._limitTriggered = false;
            this._cleanupTracks();

            if (rawBlob.size === 0) {
              resolve({ ok: false, error: msg('recErrEmptyData') });
              return;
            }

            if (!AudioUtils) {
              resolve({
                ok: true,
                blob: rawBlob,
                ext: 'webm',
                durationMs,
                peak: 1,
                isSilent: false
              });
              return;
            }

            const encoded = await AudioUtils.decodeBlobToWavBytes(rawBlob, 16000);
            const blob = new Blob([encoded.bytes], { type: encoded.mime });
            resolve({
              ok: true,
              blob,
              ext: encoded.ext,
              durationMs,
              peak: encoded.peak,
              isSilent: encoded.isSilent
            });
          } catch (err) {
            resolve({
              ok: false,
              error: msg('recErrStopFailed', { detail: err && err.message ? err.message : String(err) })
            });
          }
        };

        try {
          recorder.stop();
        } catch (err) {
          this._recorder = null;
          this._startedAt = 0;
          this._chunks = [];
          this._recordedBytes = 0;
          this._cleanupTracks();
          resolve({
            ok: false,
            error: msg('recErrStopFailed', { detail: err && err.message ? err.message : String(err) })
          });
        }
      });
    }

    cancel() {
      if (!this._recorder) {
        this._cleanupTracks();
        this._chunks = [];
        this._recordedBytes = 0;
        this._startedAt = 0;
        return;
      }
      const recorder = this._recorder;
      this._recorder = null;
      this._startedAt = 0;
      this._chunks = [];
      this._recordedBytes = 0;
      this._onLimitReached = null;
      this._limitTriggered = false;
      recorder.onstop = null;
      recorder.ondataavailable = null;
      recorder.onerror = null;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch (_) {}
      }
      this._cleanupTracks();
    }

    _cleanupTracks() {
      for (const track of this._clonedTracks) {
        try {
          track.stop();
        } catch (_) {}
      }
      this._clonedTracks = [];
    }
  }

  root.ChzzkStamp = root.ChzzkStamp || {};
  root.ChzzkStamp.Recorder = AudioRecorder;
})(typeof window !== 'undefined' ? window : globalThis);
