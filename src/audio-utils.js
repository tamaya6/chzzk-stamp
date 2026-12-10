(function (root) {
  'use strict';

  const SILENCE_THRESHOLD = 0.0005;

  /**
   * Mix multiple channels to mono and downsample via linear interpolation.
   * @param {Array<Float32Array|number[]>} channelDataList
   * @param {number} inputSampleRate
   * @param {number} [targetSampleRate=16000]
   * @returns {Float32Array}
   */
  function downsampleMono(channelDataList, inputSampleRate, targetSampleRate) {
    const targetRate = targetSampleRate || 16000;
    if (!Array.isArray(channelDataList) || channelDataList.length === 0) {
      return new Float32Array(0);
    }

    const numChannels = channelDataList.length;
    const inputLength = channelDataList[0].length || 0;
    if (inputLength === 0) {
      return new Float32Array(0);
    }

    // Mix down to mono
    const mono = new Float32Array(inputLength);
    if (numChannels === 1) {
      const ch0 = channelDataList[0];
      for (let i = 0; i < inputLength; i++) {
        mono[i] = ch0[i];
      }
    } else {
      for (let i = 0; i < inputLength; i++) {
        let sum = 0;
        for (let c = 0; c < numChannels; c++) {
          sum += channelDataList[c][i] || 0;
        }
        mono[i] = sum / numChannels;
      }
    }

    if (!inputSampleRate || inputSampleRate === targetRate || inputSampleRate <= 0) {
      return mono;
    }

    const ratio = inputSampleRate / targetRate;
    const outputLength = Math.max(1, Math.floor(inputLength / ratio));
    const result = new Float32Array(outputLength);

    for (let i = 0; i < outputLength; i++) {
      const srcPos = i * ratio;
      const idx = Math.floor(srcPos);
      const frac = srcPos - idx;
      const s0 = mono[idx] !== undefined ? mono[idx] : 0;
      const s1 = mono[idx + 1] !== undefined ? mono[idx + 1] : s0;
      result[i] = s0 + (s1 - s0) * frac;
    }

    return result;
  }

  /**
   * Compute peak absolute amplitude (0.0 to 1.0+) for silence detection.
   * @param {Float32Array|number[]} samples
   * @returns {number}
   */
  function computePeakAmplitude(samples) {
    if (!samples || samples.length === 0) return 0;
    let peak = 0;
    for (let i = 0; i < samples.length; i++) {
      const abs = Math.abs(samples[i]);
      if (abs > peak) peak = abs;
    }
    return peak;
  }

  /**
   * Encode mono Float32 PCM samples into a 16-bit RIFF/WAVE Uint8Array.
   * @param {Float32Array|number[]} samples
   * @param {number} [sampleRate=16000]
   * @returns {Uint8Array}
   */
  function encodeWav(samples, sampleRate) {
    const rate = sampleRate || 16000;
    const len = samples ? samples.length : 0;
    const dataLength = len * 2;
    const buffer = new ArrayBuffer(44 + dataLength);
    const view = new DataView(buffer);

    function writeAscii(offset, str) {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    }

    writeAscii(0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    writeAscii(8, 'WAVE');
    writeAscii(12, 'fmt ');
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // Audio format = 1 (PCM)
    view.setUint16(22, 1, true); // Channels = 1 (Mono)
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true); // ByteRate = SampleRate * NumChannels * BitsPerSample/8
    view.setUint16(32, 2, true); // BlockAlign = NumChannels * BitsPerSample/8
    view.setUint16(34, 16, true); // BitsPerSample = 16
    writeAscii(36, 'data');
    view.setUint32(40, dataLength, true);

    let offset = 44;
    for (let i = 0; i < len; i++) {
      const s = Math.max(-1, Math.min(1, samples[i] || 0));
      const int16 = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
      view.setInt16(offset, Math.max(-32768, Math.min(32767, int16)), true);
      offset += 2;
    }

    return new Uint8Array(buffer);
  }

  /**
   * Build a safe download filename for a recorded snippet.
   * @param {{ timestampStr?: string|null, date?: Date, ext?: string }} [params]
   * @returns {string}
   */
  function buildRecordingFilename(params) {
    const opts = params || {};
    const rawExt = typeof opts.ext === 'string' ? opts.ext : 'wav';
    const ext = rawExt.replace(/[^0-9A-Za-z]/g, '').toLowerCase() || 'wav';
    const d = opts.date instanceof Date ? opts.date : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const datePart = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;

    const rawTs = typeof opts.timestampStr === 'string' ? opts.timestampStr.trim() : '';
    const safeTs = rawTs.replace(/:/g, '-').replace(/[^0-9A-Za-z_-]/g, '');
    const prefix = safeTs ? `chzzk_${safeTs}` : 'chzzk_rec';

    return `${prefix}_${datePart}.${ext}`;
  }

  /**
   * Pick the best supported MediaRecorder audio MIME type.
   * @returns {string}
   */
  function pickSupportedMimeType() {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
      return '';
    }
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus'
    ];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    }
    return '';
  }

  function normalizeFallbackAudioFormat(rawMime) {
    const mimeLower = typeof rawMime === 'string' ? rawMime.toLowerCase() : '';
    if (mimeLower.includes('ogg')) {
      return { ext: 'ogg', mime: 'audio/ogg' };
    }
    return { ext: 'webm', mime: 'audio/webm' };
  }

  /**
   * Decode a recorded Blob via AudioContext and encode as 16kHz mono WAV bytes.
   * Falls back to raw Blob bytes if Web Audio decoding fails.
   * @param {Blob} rawBlob
   * @param {number} [targetSampleRate=16000]
   * @returns {Promise<{ bytes: Uint8Array, ext: string, mime: string, peak: number, isSilent: boolean }>}
   */
  async function decodeBlobToWavBytes(rawBlob, targetSampleRate) {
    const rate = targetSampleRate || 16000;
    const AudioCtx =
      typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
    if (!AudioCtx) {
      const ab = await rawBlob.arrayBuffer();
      const fb = normalizeFallbackAudioFormat(rawBlob && rawBlob.type);
      return {
        bytes: new Uint8Array(ab),
        ext: fb.ext,
        mime: fb.mime,
        peak: 1,
        isSilent: false
      };
    }

    const ctx = new AudioCtx();
    try {
      const ab = await rawBlob.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(ab);
      const channels = [];
      for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
        channels.push(audioBuffer.getChannelData(c));
      }
      const mono = downsampleMono(channels, audioBuffer.sampleRate, rate);
      const peak = computePeakAmplitude(mono);
      const wavBytes = encodeWav(mono, rate);
      return {
        bytes: wavBytes,
        ext: 'wav',
        mime: 'audio/wav',
        peak,
        isSilent: peak < SILENCE_THRESHOLD
      };
    } catch (_) {
      const ab = await rawBlob.arrayBuffer();
      const fb = normalizeFallbackAudioFormat(rawBlob && rawBlob.type);
      return {
        bytes: new Uint8Array(ab),
        ext: fb.ext,
        mime: fb.mime,
        peak: 1,
        isSilent: false
      };
    } finally {
      try {
        await ctx.close();
      } catch (_) {}
    }
  }

  /**
   * Convert a Uint8Array to base64 safely in chunks (avoids call stack overflow).
   * @param {Uint8Array} bytes
   * @returns {string}
   */
  function uint8ArrayToBase64(bytes) {
    if (!bytes || bytes.length === 0) return '';
    const chunkSize = 0x8000;
    const parts = [];
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const slice = bytes.subarray(i, i + chunkSize);
      parts.push(String.fromCharCode.apply(null, slice));
    }
    const binary = parts.join('');
    if (typeof btoa === 'function') {
      return btoa(binary);
    }
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(bytes).toString('base64');
    }
    throw new Error('Base64 encoder is not available');
  }

  const AudioUtils = {
    SILENCE_THRESHOLD,
    downsampleMono,
    computePeakAmplitude,
    encodeWav,
    buildRecordingFilename,
    uint8ArrayToBase64,
    pickSupportedMimeType,
    normalizeFallbackAudioFormat,
    decodeBlobToWavBytes
  };

  if (typeof root !== 'undefined' && root) {
    root.ChzzkStamp = root.ChzzkStamp || {};
    root.ChzzkStamp.AudioUtils = AudioUtils;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AudioUtils;
  }
})(typeof window !== 'undefined' ? window : globalThis);
