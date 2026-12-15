'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../src/core.js');

test('parseChzzkUrl identifies live, vod, clip, query params, and non-target URLs', () => {
  assert.deepEqual(
    Core.parseChzzkUrl('https://chzzk.naver.com/live/e2bd8ce2b7538dd7d643ab20a8c2ef4b'),
    { type: 'live', id: 'e2bd8ce2b7538dd7d643ab20a8c2ef4b', channelId: 'e2bd8ce2b7538dd7d643ab20a8c2ef4b' }
  );
  assert.deepEqual(
    Core.parseChzzkUrl('https://chzzk.naver.com/video/45678?change_second=120'),
    { type: 'vod', id: '45678', videoNo: '45678' }
  );
  assert.deepEqual(
    Core.parseChzzkUrl('https://chzzk.naver.com/clips/abc123XYZ'),
    { type: 'clip', id: 'abc123XYZ', clipId: 'abc123XYZ' }
  );
  assert.deepEqual(
    Core.parseChzzkUrl('https://chzzk.naver.com/e2bd8ce2b7538dd7d643ab20a8c2ef4b'),
    { type: 'other', id: null }
  );
  assert.deepEqual(
    Core.parseChzzkUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    { type: 'other', id: null }
  );
});

test('formatTimestamp and normalizeTimeFormat handle auto, h:mm:ss, hh:mm:ss, alwaysHours, and clamping', () => {
  assert.equal(Core.normalizeTimeFormat('auto'), 'auto');
  assert.equal(Core.normalizeTimeFormat('h:mm:ss'), 'h:mm:ss');
  assert.equal(Core.normalizeTimeFormat('hh:mm:ss'), 'hh:mm:ss');
  assert.equal(Core.normalizeTimeFormat(undefined, true), 'hh:mm:ss');
  assert.equal(Core.normalizeTimeFormat(undefined, false), 'auto');

  assert.equal(Core.formatTimestamp(0), '00:00');
  assert.equal(Core.formatTimestamp(59), '00:59');
  assert.equal(Core.formatTimestamp(60), '01:00');
  assert.equal(Core.formatTimestamp(3661), '1:01:01');
  assert.equal(Core.formatTimestamp(0, { timeFormat: 'h:mm:ss' }), '0:00:00');
  assert.equal(Core.formatTimestamp(59, { timeFormat: 'h:mm:ss' }), '0:00:59');
  assert.equal(Core.formatTimestamp(3661, { timeFormat: 'h:mm:ss' }), '1:01:01');
  assert.equal(Core.formatTimestamp(36000, { timeFormat: 'h:mm:ss' }), '10:00:00');
  assert.equal(Core.formatTimestamp(59, { timeFormat: 'hh:mm:ss' }), '00:00:59');
  assert.equal(Core.formatTimestamp(59, { alwaysHours: true }), '00:00:59');
  assert.equal(Core.formatTimestamp(3661, { alwaysHours: true }), '01:01:01');
  assert.equal(Core.formatTimestamp(-15), '00:00');
});

test('parseTimestampToSeconds parses valid timestamps and rejects invalid ones', () => {
  assert.equal(Core.parseTimestampToSeconds('00:00'), 0);
  assert.equal(Core.parseTimestampToSeconds('12:34'), 754);
  assert.equal(Core.parseTimestampToSeconds('1:02:03'), 3723);
  assert.equal(Core.parseTimestampToSeconds('01:02:03'), 3723);
  assert.equal(Core.parseTimestampToSeconds('12:60'), null);
  assert.equal(Core.parseTimestampToSeconds('1:60:00'), null);
  assert.equal(Core.parseTimestampToSeconds('abc'), null);
});

test('parseKstDate and calculateLiveElapsedSeconds handle KST openDate, DVR lag, offset, and clamping', () => {
  const openMs = Core.parseKstDate('2026-06-07 20:00:00');
  assert.equal(openMs, Date.parse('2026-06-07T20:00:00+09:00'));

  const isoMs = Core.parseKstDate('2026-06-07T20:00:00+09:00');
  assert.equal(isoMs, openMs);
  assert.equal(Core.parseKstDate('invalid-date'), null);

  const nowMs = Date.parse('2026-06-07T20:05:30+09:00'); // +330s
  assert.equal(
    Core.calculateLiveElapsedSeconds({ openDate: '2026-06-07 20:00:00', nowMs }),
    330
  );
  assert.equal(
    Core.calculateLiveElapsedSeconds({
      openDate: '2026-06-07 20:00:00',
      nowMs,
      dvrLagSeconds: 30,
      offsetSeconds: -5
    }),
    295
  );
  // Clamps to 0 when now is before openDate or negative offset exceeds elapsed
  assert.equal(
    Core.calculateLiveElapsedSeconds({
      openDate: '2026-06-07 20:00:00',
      nowMs: Date.parse('2026-06-07T19:59:00+09:00')
    }),
    0
  );
});

test('extractClockFromText extracts elapsed clock from DOM strings', () => {
  assert.equal(Core.extractClockFromText('LIVE 01:23:45 스트리밍 중'), 5025);
  assert.equal(Core.extractClockFromText('경과 04:20'), 260);
  assert.equal(Core.extractClockFromText('no clock here'), null);
});

test('insertStampAtCursor inserts on empty line or adds newline after non-empty line', () => {
  const r1 = Core.insertStampAtCursor('', 0, '00:12');
  assert.deepEqual(r1, { text: '00:12 ', cursorPos: 6 });

  const r2 = Core.insertStampAtCursor('00:12 挨拶', 8, '01:05');
  assert.deepEqual(r2, { text: '00:12 挨拶\n01:05 ', cursorPos: 15 });

  // Cursor in middle of first line inserts after that line without splitting words
  const r3 = Core.insertStampAtCursor('00:12 挨拶\n03:00 雑談', 6, '01:05');
  assert.equal(r3.text, '00:12 挨拶\n01:05 \n03:00 雑談');
  assert.equal(r3.cursorPos, 15);
});

test('adjustLineTimestamp adjusts cursor line timestamp with carry and 0s floor', () => {
  const r1 = Core.adjustLineTimestamp('00:59 曲開始', 3, 1);
  assert.deepEqual(r1, { text: '01:00 曲開始', cursorPos: 3, changed: true, hasTimestamp: true });

  const r2 = Core.adjustLineTimestamp('00:00 開始', 7, -5);
  assert.deepEqual(r2, { text: '00:00 開始', cursorPos: 7, changed: false, hasTimestamp: true });

  const r3 = Core.adjustLineTimestamp('01:00 曲\n02:30 雑談', 12, -1);
  assert.equal(r3.text, '01:00 曲\n02:29 雑談');
  assert.equal(r3.changed, true);
  assert.equal(r3.hasTimestamp, true);

  const r4 = Core.adjustLineTimestamp('ただのメモ行', 2, 1);
  assert.deepEqual(r4, { text: 'ただのメモ行', cursorPos: 2, changed: false, hasTimestamp: false });

  const r5 = Core.adjustLineTimestamp('00:59 曲開始', 3, 1, { timeFormat: 'h:mm:ss' });
  assert.equal(r5.text, '0:01:00 曲開始');
  assert.equal(r5.changed, true);
  assert.equal(r5.hasTimestamp, true);
});

test('shiftAllTimestamps shifts all timestamp lines and keeps non-timestamp lines intact', () => {
  const input = 'タイトル\n00:10 挨拶\n01:00 歌枠\nメモのみ';
  const resPlus = Core.shiftAllTimestamps(input, 5);
  assert.equal(resPlus.count, 2);
  assert.equal(resPlus.text, 'タイトル\n00:15 挨拶\n01:05 歌枠\nメモのみ');

  const resHMS = Core.shiftAllTimestamps(input, 5, { timeFormat: 'h:mm:ss' });
  assert.equal(resHMS.count, 2);
  assert.equal(resHMS.text, 'タイトル\n0:00:15 挨拶\n0:01:05 歌枠\nメモのみ');

  const resMinus = Core.shiftAllTimestamps(input, -20);
  assert.equal(resMinus.count, 2);
  assert.equal(resMinus.text, 'タイトル\n00:00 挨拶\n00:40 歌枠\nメモのみ');
});

test('parseMemoLines and buildStorageKey produce expected structures', () => {
  const lines = Core.parseMemoLines('00:12 挨拶\nメモだけ\n1:02:03 エンディング');
  assert.equal(lines.length, 3);
  assert.deepEqual(lines[0], {
    lineIndex: 0,
    raw: '00:12 挨拶',
    timestampStr: '00:12',
    seconds: 12,
    label: '挨拶'
  });
  assert.deepEqual(lines[1], {
    lineIndex: 1,
    raw: 'メモだけ',
    timestampStr: null,
    seconds: null,
    label: 'メモだけ'
  });
  assert.deepEqual(lines[2], {
    lineIndex: 2,
    raw: '1:02:03 エンディング',
    timestampStr: '1:02:03',
    seconds: 3723,
    label: 'エンディング'
  });

  assert.equal(
    Core.buildStorageKey({ type: 'live', id: 'ch1', channelId: 'ch1' }, 999),
    'memo:live:ch1:999'
  );
  assert.equal(
    Core.buildStorageKey({ type: 'live', id: 'ch1', channelId: 'ch1' }, null),
    'memo:live:ch1'
  );
  assert.equal(
    Core.buildStorageKey({ type: 'vod', id: '123', videoNo: '123' }),
    'memo:vod:123'
  );
  assert.equal(
    Core.buildStorageKey({ type: 'clip', id: 'cl9', clipId: 'cl9' }),
    'memo:clip:cl9'
  );
  assert.equal(Core.buildStorageKey({ type: 'other', id: null }), null);
});

test('clampPanelRect keeps panel inside viewport when shrinking or minimized', () => {
  // Panel placed near top-left while maximized (1920x1080), then window shrinks to 1000x700
  const shrunk = Core.clampPanelRect({
    right: 1500,
    bottom: 600,
    width: 340,
    height: 420,
    viewportWidth: 1000,
    viewportHeight: 700
  });
  assert.equal(shrunk.width, 340);
  assert.equal(shrunk.height, 420);
  assert.equal(shrunk.right, 1000 - 340 - 8);
  assert.equal(shrunk.bottom, 700 - 420 - 8);

  // Minimized panel uses headerHeight so it can sit near the top of viewport
  const minimized = Core.clampPanelRect({
    right: 100,
    bottom: 620,
    width: 340,
    height: 420,
    viewportWidth: 1000,
    viewportHeight: 700,
    minimized: true,
    headerHeight: 72
  });
  assert.equal(minimized.bottom, 620);

  // Very small viewport shrinks panel size without negative coordinates
  const tiny = Core.clampPanelRect({
    right: 500,
    bottom: 500,
    width: 340,
    height: 420,
    viewportWidth: 300,
    viewportHeight: 240
  });
  assert.equal(tiny.width, 284);
  assert.equal(tiny.height, 224);
  assert.equal(tiny.right, 8);
  assert.equal(tiny.bottom, 8);
});

test('isSafeChzzkUrl and parseChzzkUrl reject lookalike domains and non-HTTPS schemes', () => {
  assert.equal(Core.isSafeChzzkUrl('https://chzzk.naver.com/live/abc123'), true);
  assert.equal(Core.isSafeChzzkUrl('https://chzzk.naver.com/video/12345'), true);
  assert.equal(Core.isSafeChzzkUrl('https://evil-chzzk.naver.com/live/abc123'), false);
  assert.equal(Core.isSafeChzzkUrl('http://chzzk.naver.com/live/abc123'), false);
  assert.equal(Core.isSafeChzzkUrl('javascript:alert(1)'), false);
  assert.equal(Core.isSafeChzzkUrl('data:text/html,<script>alert(1)</script>'), false);

  assert.deepEqual(
    Core.parseChzzkUrl('https://evil-chzzk.naver.com/live/abc123'),
    { type: 'other', id: null }
  );
  assert.deepEqual(
    Core.parseChzzkUrl('http://chzzk.naver.com/video/12345'),
    { type: 'other', id: null }
  );
  assert.deepEqual(
    Core.parseChzzkUrl('javascript:alert(1)'),
    { type: 'other', id: null }
  );
});

test('matchShortcut identifies Alt+S, Alt+Shift+S, Alt+R and ignores others', () => {
  assert.equal(Core.matchShortcut({ altKey: true, code: 'KeyS', key: 's' }), 'stamp-now');
  assert.equal(Core.matchShortcut({ altKey: true, shiftKey: true, code: 'KeyS', key: 'S' }), 'toggle-panel');
  assert.equal(Core.matchShortcut({ altKey: true, code: 'KeyR', key: 'r' }), 'toggle-record');
  assert.equal(Core.matchShortcut({ altKey: true, shiftKey: true, code: 'KeyR', key: 'R' }), null);
  assert.equal(Core.matchShortcut({ altKey: true, ctrlKey: true, code: 'KeyS', key: 's' }), null);
  assert.equal(Core.matchShortcut({ altKey: true, metaKey: true, code: 'KeyS', key: 's' }), null);
  assert.equal(Core.matchShortcut({ altKey: false, code: 'KeyS', key: 's' }), null);
  assert.equal(Core.matchShortcut({ altKey: true, code: 'KeyA', key: 'a' }), null);
});

test('prependHeader prepends header with blank line and prevents duplicates', () => {
  assert.deepEqual(Core.prependHeader('0:00:00  ~~', '♫SETLIST♫'), {
    text: '♫SETLIST♫\n\n0:00:00  ~~',
    changed: true,
    alreadyPresent: false
  });

  assert.deepEqual(Core.prependHeader('', '♫SETLIST♫'), {
    text: '♫SETLIST♫\n\n',
    changed: true,
    alreadyPresent: false
  });

  assert.deepEqual(Core.prependHeader('\n\n0:01:00 Song', '  ♫SETLIST♫  '), {
    text: '♫SETLIST♫\n\n0:01:00 Song',
    changed: true,
    alreadyPresent: false
  });

  assert.deepEqual(Core.prependHeader('0:00:00 A', '♫SETLIST♫\n2026-12-08'), {
    text: '♫SETLIST♫\n2026-12-08\n\n0:00:00 A',
    changed: true,
    alreadyPresent: false
  });

  assert.deepEqual(Core.prependHeader('♫SETLIST♫\n\n0:00:00  ~~', '♫SETLIST♫'), {
    text: '♫SETLIST♫\n\n0:00:00  ~~',
    changed: false,
    alreadyPresent: true
  });

  assert.deepEqual(Core.prependHeader('0:00:00  ~~', '   '), {
    text: '0:00:00  ~~',
    changed: false,
    alreadyPresent: false
  });
});

test('updateLineLabel updates timestamp line label with single space and ignores non-timestamp lines', () => {
  assert.deepEqual(Core.updateLineLabel('0:30:46 ', 0, 'Artist - Song'), {
    text: '0:30:46 Artist - Song',
    changed: true
  });

  assert.deepEqual(Core.updateLineLabel('0:30:46  Old Title\n1:00:00 Second', 0, 'New Title'), {
    text: '0:30:46 New Title\n1:00:00 Second',
    changed: true
  });

  assert.deepEqual(Core.updateLineLabel('0:30:46 Old Title', 0, '   '), {
    text: '0:30:46 ',
    changed: true
  });

  assert.deepEqual(Core.updateLineLabel('0:30:46 Title', 0, 'Line1\nLine2'), {
    text: '0:30:46 Line1 Line2',
    changed: true
  });

  assert.deepEqual(Core.updateLineLabel('♫SETLIST♫\n0:30:46 Title', 0, 'Other'), {
    text: '♫SETLIST♫\n0:30:46 Title',
    changed: false
  });

  assert.deepEqual(Core.updateLineLabel('0:30:46 Title', 5, 'X'), {
    text: '0:30:46 Title',
    changed: false
  });
});
