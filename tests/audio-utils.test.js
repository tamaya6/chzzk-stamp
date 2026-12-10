'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const AudioUtils = require('../src/audio-utils.js');

test('downsampleMono mixes stereo to mono and downsamples 48kHz to 16kHz', () => {
  // 48000 Hz -> 16000 Hz (ratio 3): 9 samples -> 3 samples
  const left = new Float32Array([0.0, 0.2, 0.4, 0.6, 0.8, 1.0, 0.4, 0.2, 0.0]);
  const right = new Float32Array([0.2, 0.4, 0.6, 0.8, 1.0, 0.8, 0.6, 0.4, 0.2]);
  const out = AudioUtils.downsampleMono([left, right], 48000, 16000);

  assert.equal(out.length, 3);
  assert.ok(Math.abs(out[0] - 0.1) < 1e-5);
  assert.ok(Math.abs(out[1] - 0.7) < 1e-5);
  assert.ok(Math.abs(out[2] - 0.5) < 1e-5);

  // Same sample rate mixes without resampling
  const sameRate = AudioUtils.downsampleMono([left, right], 16000, 16000);
  assert.equal(sameRate.length, 9);
  assert.ok(Math.abs(sameRate[0] - 0.1) < 1e-5);
});

test('computePeakAmplitude returns max absolute sample amplitude', () => {
  assert.equal(AudioUtils.computePeakAmplitude(new Float32Array([0, 0, 0])), 0);
  assert.ok(Math.abs(AudioUtils.computePeakAmplitude(new Float32Array([0.1, -0.75, 0.4])) - 0.75) < 1e-6);
  assert.equal(AudioUtils.computePeakAmplitude([]), 0);
});

test('encodeWav writes valid RIFF/WAVE 16-bit PCM header and clipped samples', () => {
  const samples = new Float32Array([0, 1.5, -1.5, 0.5]);
  const wav = AudioUtils.encodeWav(samples, 16000);

  assert.equal(wav.length, 44 + samples.length * 2);

  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const ascii = (start, len) => String.fromCharCode(...wav.slice(start, start + len));

  assert.equal(ascii(0, 4), 'RIFF');
  assert.equal(view.getUint32(4, true), 36 + samples.length * 2);
  assert.equal(ascii(8, 4), 'WAVE');
  assert.equal(ascii(12, 4), 'fmt ');
  assert.equal(view.getUint32(16, true), 16);
  assert.equal(view.getUint16(20, true), 1); // PCM
  assert.equal(view.getUint16(22, true), 1); // mono
  assert.equal(view.getUint32(24, true), 16000);
  assert.equal(view.getUint32(28, true), 32000); // byteRate
  assert.equal(view.getUint16(32, true), 2); // blockAlign
  assert.equal(view.getUint16(34, true), 16); // bitsPerSample
  assert.equal(ascii(36, 4), 'data');
  assert.equal(view.getUint32(40, true), samples.length * 2);

  // Sample values
  assert.equal(view.getInt16(44, true), 0);
  assert.equal(view.getInt16(46, true), 32767); // clamped +1.5
  assert.equal(view.getInt16(48, true), -32768); // clamped -1.5
  assert.ok(Math.abs(view.getInt16(50, true) - 16384) <= 1);
});

test('buildRecordingFilename sanitizes colons and handles missing timestamp', () => {
  const date = new Date(2026, 11, 6, 7, 15, 9); // local 2026-12-06 07:15:09
  assert.equal(
    AudioUtils.buildRecordingFilename({ timestampStr: '1:02:03', date, ext: 'wav' }),
    'chzzk_1-02-03_20261206-071509.wav'
  );
  assert.equal(
    AudioUtils.buildRecordingFilename({ timestampStr: '', date, ext: '.webm' }),
    'chzzk_rec_20261206-071509.webm'
  );
});

test('uint8ArrayToBase64 matches Node Buffer base64 output', () => {
  const bytes = new Uint8Array([0, 1, 2, 127, 128, 255, 65, 66, 67]);
  assert.equal(
    AudioUtils.uint8ArrayToBase64(bytes),
    Buffer.from(bytes).toString('base64')
  );
  assert.equal(AudioUtils.uint8ArrayToBase64(new Uint8Array(0)), '');
});

test('buildRecordingFilename strips path traversal characters from ext and timestamp', () => {
  const date = new Date(2026, 11, 6, 8, 30, 0);
  assert.equal(
    AudioUtils.buildRecordingFilename({ timestampStr: '../../etc/passwd', date, ext: '../wav/..' }),
    'chzzk_etcpasswd_20261206-083000.wav'
  );
});

test('pickSupportedMimeType returns string safely even when MediaRecorder is undefined', () => {
  assert.equal(typeof AudioUtils.pickSupportedMimeType(), 'string');
});

test('normalizeFallbackAudioFormat strips codec parameters so data URLs pass validation', () => {
  assert.deepEqual(AudioUtils.normalizeFallbackAudioFormat('audio/webm;codecs=opus'), {
    ext: 'webm',
    mime: 'audio/webm'
  });
  assert.deepEqual(AudioUtils.normalizeFallbackAudioFormat('audio/ogg;codecs=opus'), {
    ext: 'ogg',
    mime: 'audio/ogg'
  });
  assert.deepEqual(AudioUtils.normalizeFallbackAudioFormat(''), {
    ext: 'webm',
    mime: 'audio/webm'
  });
});
