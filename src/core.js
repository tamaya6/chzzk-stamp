(function (root) {
  'use strict';

  /**
   * Check whether a URL is a strict HTTPS CHZZK URL (exact hostname match).
   * @param {string} urlString
   * @returns {boolean}
   */
  function isSafeChzzkUrl(urlString) {
    if (!urlString || typeof urlString !== 'string') return false;
    try {
      const parsed = new URL(urlString, 'https://chzzk.naver.com');
      return parsed.protocol === 'https:' && parsed.hostname === 'chzzk.naver.com';
    } catch (_) {
      return false;
    }
  }

  /**
   * Parse a CHZZK URL into page type and identifiers.
   * @param {string} urlString
   * @returns {{ type: 'live'|'vod'|'clip'|'other', id: string|null, channelId?: string, videoNo?: string, clipId?: string }}
   */
  function parseChzzkUrl(urlString) {
    if (!isSafeChzzkUrl(urlString)) {
      return { type: 'other', id: null };
    }
    const parsed = new URL(urlString, 'https://chzzk.naver.com');

    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length >= 2) {
      const [kind, rawId] = segments;
      let id = rawId;
      try {
        id = decodeURIComponent(rawId);
      } catch (_) {}
      if (kind === 'live' && id) {
        return { type: 'live', id, channelId: id };
      }
      if (kind === 'video' && id) {
        return { type: 'vod', id, videoNo: id };
      }
      if ((kind === 'clips' || kind === 'clip') && id) {
        return { type: 'clip', id, clipId: id };
      }
    }

    return { type: 'other', id: null };
  }

  /**
   * Normalize a time format option ('auto' | 'h:mm:ss' | 'hh:mm:ss') with alwaysHours fallback.
   * @param {string} [value]
   * @param {boolean} [alwaysHoursFallback]
   * @returns {'auto'|'h:mm:ss'|'hh:mm:ss'}
   */
  function normalizeTimeFormat(value, alwaysHoursFallback) {
    if (value === 'auto' || value === 'h:mm:ss' || value === 'hh:mm:ss') {
      return value;
    }
    return alwaysHoursFallback ? 'hh:mm:ss' : 'auto';
  }

  /**
   * Format seconds into MM:SS, H:MM:SS, or HH:MM:SS according to timeFormat/alwaysHours.
   * @param {number} totalSeconds
   * @param {{ timeFormat?: 'auto'|'h:mm:ss'|'hh:mm:ss', alwaysHours?: boolean }} [options]
   * @returns {string}
   */
  function formatTimestamp(totalSeconds, options) {
    const opts = options || {};
    const num = Number(totalSeconds);
    const clamped = Number.isFinite(num) ? Math.max(0, Math.floor(num)) : 0;

    const hours = Math.floor(clamped / 3600);
    const minutes = Math.floor((clamped % 3600) / 60);
    const seconds = clamped % 60;

    const pad2 = (n) => String(n).padStart(2, '0');
    const fmt = normalizeTimeFormat(opts.timeFormat, opts.alwaysHours);

    if (fmt === 'hh:mm:ss') {
      return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
    }
    if (fmt === 'h:mm:ss' || hours > 0) {
      return `${hours}:${pad2(minutes)}:${pad2(seconds)}`;
    }
    return `${pad2(minutes)}:${pad2(seconds)}`;
  }

  /**
   * Parse MM:SS or H:MM:SS / HH:MM:SS into total seconds.
   * @param {string} str
   * @returns {number|null}
   */
  function parseTimestampToSeconds(str) {
    if (!str || typeof str !== 'string') return null;
    const trimmed = str.trim();
    const match = /^(\d{1,3}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
    if (!match) return null;

    if (match[3] !== undefined) {
      const h = Number(match[1]);
      const m = Number(match[2]);
      const s = Number(match[3]);
      if (m >= 60 || s >= 60) return null;
      return h * 3600 + m * 60 + s;
    }

    const m = Number(match[1]);
    const s = Number(match[2]);
    if (s >= 60) return null;
    return m * 60 + s;
  }

  /**
   * Parse a CHZZK API KST date string (e.g. "2023-12-21 12:46:09") to UNIX ms.
   * Preserves explicit timezone offsets if already present.
   * @param {string} dateStr
   * @returns {number|null}
   */
  function parseKstDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const trimmed = dateStr.trim();
    if (!trimmed) return null;

    // Already has Z or explicit timezone offset like +09:00 or -05:00
    if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
      const normalized = trimmed.includes(' ') ? trimmed.replace(' ', 'T') : trimmed;
      const ms = Date.parse(normalized);
      return Number.isFinite(ms) ? ms : null;
    }

    const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?$/.exec(trimmed);
    if (!match) {
      const fallbackMs = Date.parse(trimmed);
      return Number.isFinite(fallbackMs) ? fallbackMs : null;
    }

    const iso = `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}${match[7] ? '.' + match[7] : ''}+09:00`;
    const ms = Date.parse(iso);
    return Number.isFinite(ms) ? ms : null;
  }

  /**
   * Calculate elapsed seconds for a CHZZK live broadcast.
   * @param {{ openDate: string, nowMs?: number, dvrLagSeconds?: number, offsetSeconds?: number }} params
   * @returns {number|null}
   */
  function calculateLiveElapsedSeconds(params) {
    if (!params) return null;
    const openMs = parseKstDate(params.openDate);
    if (openMs === null) return null;

    const nowMs = Number.isFinite(params.nowMs) ? params.nowMs : Date.now();
    const dvrLag = Number.isFinite(params.dvrLagSeconds) ? Math.max(0, Math.floor(params.dvrLagSeconds)) : 0;
    const offset = Number.isFinite(params.offsetSeconds) ? Math.trunc(params.offsetSeconds) : 0;

    const rawElapsed = Math.floor((nowMs - openMs) / 1000) - dvrLag + offset;
    return Math.max(0, rawElapsed);
  }

  /**
   * Extract a clock/elapsed timestamp (HH:MM:SS or MM:SS) from arbitrary DOM text.
   * @param {string} text
   * @returns {number|null}
   */
  function extractClockFromText(text) {
    if (!text || typeof text !== 'string') return null;
    const hmsMatch = /(\d{1,3}:\d{2}:\d{2})/.exec(text);
    if (hmsMatch) {
      const sec = parseTimestampToSeconds(hmsMatch[1]);
      if (sec !== null) return sec;
    }
    const msMatch = /(\d{1,3}:\d{2})/.exec(text);
    if (msMatch) {
      const sec = parseTimestampToSeconds(msMatch[1]);
      if (sec !== null) return sec;
    }
    return null;
  }

  const LINE_TIMESTAMP_REGEX = /^(\s*)(\d{1,3}:\d{2}(?::\d{2})?)(?=\s|$)(.*)$/;

  /**
   * Adjust the timestamp on the line containing cursorPos by deltaSeconds.
   * @param {string} text
   * @param {number} cursorPos
   * @param {number} deltaSeconds
   * @param {{ timeFormat?: 'auto'|'h:mm:ss'|'hh:mm:ss', alwaysHours?: boolean }} [formatOptions]
   * @returns {{ text: string, cursorPos: number, changed: boolean, hasTimestamp: boolean }}
   */
  function adjustLineTimestamp(text, cursorPos, deltaSeconds, formatOptions) {
    const src = typeof text === 'string' ? text : '';
    const pos = Math.max(0, Math.min(src.length, Number.isFinite(cursorPos) ? cursorPos : 0));

    const lineStart = src.lastIndexOf('\n', pos - 1) + 1;
    const nextNewline = src.indexOf('\n', pos);
    const lineEnd = nextNewline === -1 ? src.length : nextNewline;
    const line = src.slice(lineStart, lineEnd);

    const match = LINE_TIMESTAMP_REGEX.exec(line);
    if (!match) {
      return { text: src, cursorPos: pos, changed: false, hasTimestamp: false };
    }

    const leadingWs = match[1];
    const oldTs = match[2];
    const rest = match[3];
    const oldSec = parseTimestampToSeconds(oldTs);
    if (oldSec === null) {
      return { text: src, cursorPos: pos, changed: false, hasTimestamp: false };
    }

    const newSec = Math.max(0, oldSec + Math.trunc(deltaSeconds || 0));
    const newTs = formatTimestamp(newSec, formatOptions);
    const newLine = `${leadingWs}${newTs}${rest}`;
    const newText = src.slice(0, lineStart) + newLine + src.slice(lineEnd);

    const offsetInLine = pos - lineStart;
    const tsEndInOldLine = leadingWs.length + oldTs.length;
    let newOffsetInLine = offsetInLine;
    if (offsetInLine >= tsEndInOldLine) {
      newOffsetInLine = offsetInLine + (newTs.length - oldTs.length);
    } else if (offsetInLine > leadingWs.length) {
      newOffsetInLine = Math.min(leadingWs.length + newTs.length, offsetInLine);
    }

    return {
      text: newText,
      cursorPos: Math.max(0, lineStart + newOffsetInLine),
      changed: newLine !== line,
      hasTimestamp: true
    };
  }

  /**
   * Shift all leading-line timestamps in the memo text by deltaSeconds.
   * @param {string} text
   * @param {number} deltaSeconds
   * @param {{ timeFormat?: 'auto'|'h:mm:ss'|'hh:mm:ss', alwaysHours?: boolean }} [formatOptions]
   * @returns {{ text: string, count: number }}
   */
  function shiftAllTimestamps(text, deltaSeconds, formatOptions) {
    const src = typeof text === 'string' ? text : '';
    const delta = Math.trunc(deltaSeconds || 0);
    let count = 0;

    const lines = src.split('\n').map((line) => {
      const match = LINE_TIMESTAMP_REGEX.exec(line);
      if (!match) return line;
      const oldSec = parseTimestampToSeconds(match[2]);
      if (oldSec === null) return line;
      const newSec = Math.max(0, oldSec + delta);
      const newTs = formatTimestamp(newSec, formatOptions);
      count += 1;
      return `${match[1]}${newTs}${match[3]}`;
    });

    return { text: lines.join('\n'), count };
  }

  /**
   * Update the label text of a specific timestamped line using a single separating space.
   * Non-timestamp lines and invalid line indices are ignored.
   * @param {string} text
   * @param {number} lineIndex
   * @param {string} nextLabel
   * @returns {{ text: string, changed: boolean }}
   */
  function updateLineLabel(text, lineIndex, nextLabel) {
    const src = typeof text === 'string' ? text : '';
    const lines = src.split('\n');
    const idx = Number.isInteger(lineIndex) ? lineIndex : -1;
    if (idx < 0 || idx >= lines.length) {
      return { text: src, changed: false };
    }

    const oldLine = lines[idx];
    const match = LINE_TIMESTAMP_REGEX.exec(oldLine);
    if (!match || parseTimestampToSeconds(match[2]) === null) {
      return { text: src, changed: false };
    }

    const leadingWs = match[1];
    const ts = match[2];
    const cleanLabel =
      typeof nextLabel === 'string' ? nextLabel.replace(/[\r\n]+/g, ' ').trim() : '';
    const newLine = cleanLabel ? `${leadingWs}${ts} ${cleanLabel}` : `${leadingWs}${ts} `;
    if (newLine === oldLine) {
      return { text: src, changed: false };
    }
    lines[idx] = newLine;
    return { text: lines.join('\n'), changed: true };
  }

  /**
   * Insert a timestamp stamp at or below the current cursor line.
   * If current line is empty/whitespace, replaces that line's content with timestamp + suffix.
   * Otherwise inserts on a new line right after the current line.
   * @param {string} text
   * @param {number} cursorPos
   * @param {string} timestampStr
   * @param {{ suffix?: string }} [options]
   * @returns {{ text: string, cursorPos: number }}
   */
  function insertStampAtCursor(text, cursorPos, timestampStr, options) {
    const src = typeof text === 'string' ? text : '';
    const suffix = options && typeof options.suffix === 'string' ? options.suffix : ' ';
    const stamp = `${timestampStr}${suffix}`;
    const pos = Math.max(0, Math.min(src.length, Number.isFinite(cursorPos) ? cursorPos : src.length));

    const lineStart = src.lastIndexOf('\n', pos - 1) + 1;
    const nextNewline = src.indexOf('\n', pos);
    const lineEnd = nextNewline === -1 ? src.length : nextNewline;
    const currentLine = src.slice(lineStart, lineEnd);

    if (currentLine.trim() === '') {
      const newText = src.slice(0, lineStart) + stamp + src.slice(lineEnd);
      return {
        text: newText,
        cursorPos: lineStart + stamp.length
      };
    }

    const insertion = `\n${stamp}`;
    const newText = src.slice(0, lineEnd) + insertion + src.slice(lineEnd);
    return {
      text: newText,
      cursorPos: lineEnd + insertion.length
    };
  }

  /**
   * Prepend a header (such as a setlist title) with a separating blank line at the top of memo text.
   * Avoids duplicating the header if it is already at the top.
   * @param {string} text
   * @param {string} header
   * @returns {{ text: string, changed: boolean, alreadyPresent: boolean }}
   */
  function prependHeader(text, header) {
    const src = typeof text === 'string' ? text : '';
    const h = typeof header === 'string' ? header.replace(/\r\n/g, '\n').trim() : '';
    if (!h) {
      return { text: src, changed: false, alreadyPresent: false };
    }

    const normalized = src.replace(/\r\n/g, '\n');
    const body = normalized.replace(/^\n+/, '');
    if (body === '') {
      return { text: `${h}\n\n`, changed: true, alreadyPresent: false };
    }
    if (body === h || body.startsWith(`${h}\n`)) {
      return { text: src, changed: false, alreadyPresent: true };
    }
    return { text: `${h}\n\n${body}`, changed: true, alreadyPresent: false };
  }

  /**
   * Parse memo text into structured lines for preview & click-to-seek.
   * @param {string} text
   * @returns {Array<{ lineIndex: number, raw: string, timestampStr: string|null, seconds: number|null, label: string }>}
   */
  function parseMemoLines(text) {
    const src = typeof text === 'string' ? text : '';
    if (src === '') return [];

    return src.split('\n').map((raw, lineIndex) => {
      const match = LINE_TIMESTAMP_REGEX.exec(raw);
      if (!match) {
        return {
          lineIndex,
          raw,
          timestampStr: null,
          seconds: null,
          label: raw
        };
      }
      const seconds = parseTimestampToSeconds(match[2]);
      if (seconds === null) {
        return {
          lineIndex,
          raw,
          timestampStr: null,
          seconds: null,
          label: raw
        };
      }
      return {
        lineIndex,
        raw,
        timestampStr: match[2],
        seconds,
        label: match[3].replace(/^\s+/, '')
      };
    });
  }

  /**
   * Build deterministic storage key for a CHZZK page.
   * @param {{ type: string, id: string|null, channelId?: string, videoNo?: string, clipId?: string }} pageInfo
   * @param {string|number|null} [liveId]
   * @returns {string|null}
   */
  function buildStorageKey(pageInfo, liveId) {
    if (!pageInfo || !pageInfo.type) return null;
    if (pageInfo.type === 'live' && pageInfo.channelId) {
      if (liveId !== undefined && liveId !== null && String(liveId).trim() !== '') {
        return `memo:live:${pageInfo.channelId}:${String(liveId).trim()}`;
      }
      return `memo:live:${pageInfo.channelId}`;
    }
    if (pageInfo.type === 'vod' && pageInfo.videoNo) {
      return `memo:vod:${pageInfo.videoNo}`;
    }
    if (pageInfo.type === 'clip' && pageInfo.clipId) {
      return `memo:clip:${pageInfo.clipId}`;
    }
    return null;
  }

  /**
   * Clamp floating panel position (right/bottom) and size within viewport bounds.
   * @param {{ right?: number, bottom?: number, width?: number, height?: number, viewportWidth: number, viewportHeight: number, minimized?: boolean, headerHeight?: number }} params
   * @returns {{ right: number, bottom: number, width: number, height: number }}
   */
  function clampPanelRect(params) {
    const opts = params || {};
    const margin = 8;
    const vw = Math.max(120, Number(opts.viewportWidth) || 0);
    const vh = Math.max(120, Number(opts.viewportHeight) || 0);

    const availW = Math.max(1, vw - margin * 2);
    const availH = Math.max(1, vh - margin * 2);

    const rawW = Number.isFinite(opts.width) ? opts.width : 340;
    const rawH = Number.isFinite(opts.height) ? opts.height : 420;
    const clampedWidth = Math.max(Math.min(280, availW), Math.min(rawW, availW));
    const clampedHeight = Math.max(Math.min(220, availH), Math.min(rawH, availH));

    const effectiveHeight = opts.minimized
      ? Math.min(availH, Math.max(40, Number(opts.headerHeight) || 72))
      : clampedHeight;

    const maxRight = Math.max(margin, vw - clampedWidth - margin);
    const maxBottom = Math.max(margin, vh - effectiveHeight - margin);

    const rawRight = Number.isFinite(opts.right) ? opts.right : 24;
    const rawBottom = Number.isFinite(opts.bottom) ? opts.bottom : 80;

    return {
      right: Math.max(margin, Math.min(maxRight, rawRight)),
      bottom: Math.max(margin, Math.min(maxBottom, rawBottom)),
      width: clampedWidth,
      height: clampedHeight
    };
  }

  /**
   * Match a keyboard event against ChzzkStamp shortcuts.
   * @param {{ altKey?: boolean, ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, code?: string, key?: string }} event
   * @returns {'stamp-now'|'toggle-panel'|'toggle-record'|null}
   */
  function matchShortcut(event) {
    if (!event || !event.altKey || event.ctrlKey || event.metaKey) {
      return null;
    }
    const code = event.code;
    const key = typeof event.key === 'string' ? event.key.toLowerCase() : '';
    if (code === 'KeyS' || key === 's') {
      return event.shiftKey ? 'toggle-panel' : 'stamp-now';
    }
    if (!event.shiftKey && (code === 'KeyR' || key === 'r')) {
      return 'toggle-record';
    }
    return null;
  }

  const Core = {
    isSafeChzzkUrl,
    parseChzzkUrl,
    normalizeTimeFormat,
    formatTimestamp,
    parseTimestampToSeconds,
    parseKstDate,
    calculateLiveElapsedSeconds,
    extractClockFromText,
    adjustLineTimestamp,
    shiftAllTimestamps,
    updateLineLabel,
    insertStampAtCursor,
    prependHeader,
    parseMemoLines,
    buildStorageKey,
    clampPanelRect,
    matchShortcut
  };

  if (typeof root !== 'undefined' && root) {
    root.ChzzkStamp = root.ChzzkStamp || {};
    root.ChzzkStamp.Core = Core;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Core;
  }
})(typeof window !== 'undefined' ? window : globalThis);
