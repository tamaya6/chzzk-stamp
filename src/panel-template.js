(function (root) {
  'use strict';

  const PANEL_CSS = `
    :host {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif;
    }
    * {
      box-sizing: border-box;
    }
    .cs-toast {
      position: fixed;
      right: 24px;
      bottom: 76px;
      z-index: 2147483647;
      background: rgba(20, 21, 23, 0.96);
      color: #f3f4f6;
      border: 1px solid #00FFA3;
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 12px;
      font-weight: 600;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
      pointer-events: none;
      opacity: 0;
      transform: translateY(6px);
      transition: opacity 0.18s ease, transform 0.18s ease;
    }
    .cs-toast.visible {
      opacity: 1;
      transform: translateY(0);
    }
    .cs-panel {
      position: fixed;
      z-index: 2147483645;
      background: #141517;
      color: #e9ecef;
      border: 1px solid #2b2f36;
      border-radius: 12px;
      box-shadow: 0 14px 40px rgba(0, 0, 0, 0.65);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      min-width: 280px;
      min-height: 260px;
      max-width: 92vw;
      max-height: 90vh;
    }
    .cs-panel.hidden {
      display: none;
    }
    .cs-panel.minimized {
      height: auto !important;
      min-height: 0;
    }
    .cs-panel.minimized .cs-body,
    .cs-panel.minimized .cs-toolbar,
    .cs-panel.minimized .cs-rec-bar,
    .cs-panel.minimized .cs-confirm-overlay,
    .cs-panel.minimized .cs-footer,
    .cs-panel.minimized .cs-resize {
      display: none;
    }
    .cs-header {
      background: #1b1d21;
      border-bottom: 1px solid #2b2f36;
      padding: 8px 10px;
      cursor: move;
      user-select: none;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .cs-header-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .cs-brand {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .cs-badge {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.04em;
      padding: 2px 6px;
      border-radius: 4px;
      background: #2b2f36;
      color: #adb5bd;
      flex-shrink: 0;
    }
    .cs-badge.live {
      background: rgba(255, 68, 68, 0.18);
      color: #ff6b6b;
      border: 1px solid rgba(255, 107, 107, 0.35);
    }
    .cs-badge.vod {
      background: rgba(0, 255, 163, 0.14);
      color: #00FFA3;
      border: 1px solid rgba(0, 255, 163, 0.3);
    }
    .cs-badge.clip {
      background: rgba(116, 143, 252, 0.18);
      color: #91a7ff;
      border: 1px solid rgba(145, 167, 255, 0.3);
    }
    .cs-clock {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13px;
      font-weight: 700;
      color: #00FFA3;
      flex-shrink: 0;
    }
    .cs-source-tag {
      font-size: 10px;
      color: #868e96;
      flex-shrink: 0;
    }
    .cs-win-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }
    .cs-icon-btn {
      background: transparent;
      border: 1px solid transparent;
      color: #adb5bd;
      border-radius: 6px;
      width: 24px;
      height: 24px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 13px;
      line-height: 1;
    }
    .cs-icon-btn:hover {
      background: #2b2f36;
      color: #ffffff;
    }
    .cs-header-sub {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .cs-title {
      font-size: 11px;
      color: #adb5bd;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex: 1;
    }
    .cs-tabs {
      display: flex;
      background: #141517;
      border-radius: 6px;
      padding: 2px;
      border: 1px solid #2b2f36;
      flex-shrink: 0;
    }
    .cs-tab {
      background: transparent;
      border: none;
      color: #868e96;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 4px;
      cursor: pointer;
    }
    .cs-tab.active {
      background: #2b2f36;
      color: #00FFA3;
    }
    .cs-toolbar {
      padding: 8px 10px;
      border-bottom: 1px solid #25282e;
      background: #17191c;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .cs-toolbar-row {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
    }
    .cs-btn-primary {
      background: #00FFA3;
      color: #0b0d0e;
      border: none;
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
      white-space: nowrap;
    }
    .cs-btn-primary:hover {
      background: #2bffb4;
    }
    .cs-btn {
      background: #23262c;
      color: #dee2e6;
      border: 1px solid #343942;
      border-radius: 6px;
      padding: 4px 7px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }
    .cs-btn:hover {
      background: #2e323a;
      border-color: #495057;
    }
    .cs-btn.danger:hover {
      background: rgba(255, 107, 107, 0.16);
      border-color: #ff6b6b;
      color: #ff8787;
    }
    .cs-btn.active {
      border-color: #00FFA3;
      color: #00FFA3;
    }
    .cs-btn-rec {
      background: #23262c;
      color: #ff8787;
      border: 1px solid rgba(255, 107, 107, 0.45);
      border-radius: 6px;
      padding: 5px 8px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .cs-btn-rec:hover {
      background: rgba(255, 107, 107, 0.16);
      border-color: #ff6b6b;
    }
    .cs-btn-rec.recording {
      background: #fa5252;
      color: #ffffff;
      border-color: #ff8787;
      animation: cs-pulse 1.2s ease-in-out infinite;
    }
    @keyframes cs-pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.72; }
    }
    .cs-rec-bar {
      padding: 6px 10px;
      border-bottom: 1px solid #25282e;
      background: #1a1d22;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .cs-rec-bar.hidden {
      display: none;
    }
    .cs-rec-top {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
    }
    .cs-rec-name {
      color: #00FFA3;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex: 1;
    }
    .cs-rec-warn {
      color: #ffd43b;
      font-size: 10px;
    }
    .cs-rec-warn.hidden {
      display: none;
    }
    .cs-rec-audio {
      width: 100%;
      height: 28px;
    }
    .cs-setlist-input {
      width: 100%;
      min-height: 46px;
      resize: vertical;
      background: #141517;
      color: #f1f3f5;
      border: 1px solid #3b414b;
      border-radius: 4px;
      padding: 4px 6px;
      font-size: 11px;
      font-family: inherit;
    }
    .cs-select-lang {
      background: #141517;
      color: #f1f3f5;
      border: 1px solid #3b414b;
      border-radius: 4px;
      padding: 3px 6px;
      font-size: 11px;
      cursor: pointer;
    }
    .cs-mode-label {
      font-size: 10px;
      color: #868e96;
      margin-right: 2px;
    }
    .cs-offset-badge {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      color: #00FFA3;
      margin-left: auto;
    }
    .cs-body {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      position: relative;
    }
    .cs-textarea {
      width: 100%;
      height: 100%;
      flex: 1;
      resize: none;
      border: none;
      outline: none;
      background: #141517;
      color: #f1f3f5;
      padding: 10px;
      font-size: 13px;
      line-height: 1.55;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Hiragino Sans", "Noto Sans JP", monospace;
    }
    .cs-textarea::placeholder {
      color: #5c636a;
    }
    .cs-preview {
      flex: 1;
      overflow-y: auto;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .cs-preview.hidden,
    .cs-textarea.hidden {
      display: none;
    }
    .cs-preview-empty {
      color: #6c757d;
      font-size: 12px;
      text-align: center;
      margin-top: 32px;
    }
    .cs-preview-row {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 6px;
      border-radius: 6px;
      background: #1b1d21;
      font-size: 12px;
    }
    .cs-preview-index {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      font-weight: 600;
      color: #868e96;
      font-variant-numeric: tabular-nums;
      flex-shrink: 0;
      user-select: none;
    }
    .cs-preview-ts {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-weight: 700;
      color: #00FFA3;
      background: rgba(0, 255, 163, 0.1);
      border: none;
      border-radius: 4px;
      padding: 2px 6px;
      font-size: 12px;
      cursor: default;
      flex-shrink: 0;
    }
    .cs-preview-ts.seekable {
      cursor: pointer;
    }
    .cs-preview-ts.seekable:hover {
      background: rgba(0, 255, 163, 0.24);
      text-decoration: underline;
    }
    .cs-preview-label {
      flex: 1;
      color: #e9ecef;
      word-break: break-word;
    }
    .cs-preview-label.editable {
      cursor: text;
      border-radius: 4px;
      padding: 1px 4px;
      margin: -1px -4px;
    }
    .cs-preview-label.editable:hover {
      background: rgba(255, 255, 255, 0.06);
    }
    .cs-preview-edit-input {
      flex: 1;
      min-width: 0;
      background: #141517;
      color: #f1f3f5;
      border: 1px solid #00FFA3;
      border-radius: 4px;
      padding: 2px 6px;
      font-size: 12px;
      font-family: inherit;
      outline: none;
    }
    .cs-preview-adj {
      display: flex;
      gap: 2px;
      flex-shrink: 0;
    }
    .cs-mini-btn {
      background: #25282e;
      color: #ced4da;
      border: 1px solid #343942;
      border-radius: 4px;
      font-size: 10px;
      padding: 2px 5px;
      cursor: pointer;
    }
    .cs-mini-btn:hover {
      background: #343942;
      color: #ffffff;
    }
    .cs-popover {
      position: absolute;
      left: 10px;
      right: 10px;
      bottom: 8px;
      background: #1e2126;
      border: 1px solid #3b414b;
      border-radius: 8px;
      padding: 8px 10px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
      display: flex;
      flex-direction: column;
      gap: 6px;
      z-index: 5;
      font-size: 12px;
    }
    .cs-popover.hidden {
      display: none;
    }
    .cs-setlist-slots {
      display: flex;
      gap: 4px;
    }
    .cs-slot-btn {
      flex: 1;
      background: #141517;
      color: #868e96;
      border: 1px solid #343942;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      padding: 3px 0;
      cursor: pointer;
      text-align: center;
    }
    .cs-slot-btn.has-text {
      color: #dee2e6;
    }
    .cs-slot-btn.active {
      background: rgba(0, 255, 163, 0.14);
      border-color: #00FFA3;
      color: #00FFA3;
    }
    .cs-slot-btn:hover {
      border-color: #5c636a;
    }
    .cs-popover-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .cs-input-num {
      width: 72px;
      background: #141517;
      color: #f1f3f5;
      border: 1px solid #3b414b;
      border-radius: 4px;
      padding: 3px 6px;
      font-size: 12px;
    }
    .cs-footer {
      border-top: 1px solid #2b2f36;
      background: #1b1d21;
      padding: 6px 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
    }
    .cs-footer-actions {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
    }
    .cs-status {
      font-size: 11px;
      color: #868e96;
      margin-left: auto;
      padding-right: 10px;
    }
    .cs-status.saved {
      color: #00FFA3;
    }
    .cs-resize {
      position: absolute;
      right: 2px;
      bottom: 2px;
      width: 14px;
      height: 14px;
      cursor: nwse-resize;
      opacity: 0.55;
    }
    .cs-resize::after {
      content: "";
      position: absolute;
      right: 3px;
      bottom: 3px;
      width: 8px;
      height: 8px;
      border-right: 2px solid #868e96;
      border-bottom: 2px solid #868e96;
    }
    .cs-confirm-overlay {
      position: absolute;
      inset: 0;
      background: rgba(10, 12, 15, 0.72);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 20;
    }
    .cs-confirm-overlay.hidden {
      display: none;
    }
    .cs-confirm-dialog {
      width: 100%;
      max-width: 280px;
      background: #1e2126;
      border: 1px solid #3b414b;
      border-radius: 10px;
      padding: 14px;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.65);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .cs-confirm-title {
      font-size: 13px;
      font-weight: 700;
      color: #f1f3f5;
    }
    .cs-confirm-msg {
      font-size: 12px;
      line-height: 1.5;
      color: #adb5bd;
      word-break: break-word;
      white-space: pre-line;
    }
    .cs-confirm-actions {
      display: flex;
      justify-content: flex-end;
      gap: 6px;
      margin-top: 4px;
    }
    .cs-btn-danger-solid {
      background: #fa5252;
      border-color: #ff6b6b;
      color: #ffffff;
    }
    .cs-btn-danger-solid:hover {
      background: #ff6b6b;
      border-color: #ff8787;
      color: #ffffff;
    }
  `;

  const PANEL_HTML = `
    <div class="cs-toast"></div>
    <div class="cs-panel hidden">
      <div class="cs-header">
        <div class="cs-header-top">
          <div class="cs-brand">
            <span class="cs-badge">CHZZK</span>
            <span class="cs-clock">00:00</span>
            <span class="cs-source-tag"></span>
          </div>
          <div class="cs-win-actions">
            <button type="button" class="cs-icon-btn cs-min-btn">_</button>
            <button type="button" class="cs-icon-btn cs-close-btn">×</button>
          </div>
        </div>
        <div class="cs-header-sub">
          <div class="cs-title">CHZZK</div>
          <div class="cs-tabs">
            <button type="button" class="cs-tab active" data-tab="edit"></button>
            <button type="button" class="cs-tab" data-tab="preview"></button>
          </div>
        </div>
      </div>

      <div class="cs-toolbar">
        <div class="cs-toolbar-row">
          <button type="button" class="cs-btn-primary cs-stamp-btn"></button>
          <button type="button" class="cs-btn-rec cs-rec-btn"></button>
          <button type="button" class="cs-btn cs-line-minus"></button>
          <button type="button" class="cs-btn cs-line-plus"></button>
        </div>
        <div class="cs-toolbar-row cs-vod-controls">
          <span class="cs-mode-label cs-seek-label"></span>
          <button type="button" class="cs-btn cs-seek-btn" data-delta="-5">-5s</button>
          <button type="button" class="cs-btn cs-seek-btn" data-delta="-1">-1s</button>
          <button type="button" class="cs-btn cs-seek-btn" data-delta="1">+1s</button>
          <button type="button" class="cs-btn cs-seek-btn" data-delta="5">+5s</button>
        </div>
        <div class="cs-toolbar-row cs-live-controls">
          <span class="cs-mode-label cs-lag-label"></span>
          <button type="button" class="cs-btn cs-offset-btn" data-delta="-5">-5s</button>
          <button type="button" class="cs-btn cs-offset-btn" data-delta="-1">-1s</button>
          <button type="button" class="cs-btn cs-offset-reset">0s</button>
          <button type="button" class="cs-btn cs-offset-btn" data-delta="1">+1s</button>
          <button type="button" class="cs-btn cs-offset-btn" data-delta="5">+5s</button>
          <span class="cs-offset-badge"></span>
        </div>
      </div>

      <div class="cs-rec-bar hidden">
        <div class="cs-rec-top">
          <span class="cs-rec-name">-</span>
          <span class="cs-rec-warn hidden"></span>
          <button type="button" class="cs-mini-btn cs-rec-save-btn"></button>
          <button type="button" class="cs-mini-btn cs-rec-close-btn">×</button>
        </div>
        <audio class="cs-rec-audio" controls></audio>
      </div>

      <div class="cs-body">
        <textarea class="cs-textarea"></textarea>
        <div class="cs-preview hidden"></div>

        <div class="cs-popover cs-shift-popover hidden">
          <div class="cs-popover-row">
            <span class="cs-shift-label"></span>
            <input type="number" class="cs-input-num cs-shift-input" value="-5" step="1" />
          </div>
          <div class="cs-popover-row">
            <span class="cs-shift-hint" style="font-size:11px;color:#868e96;"></span>
            <div style="display:flex;gap:4px;">
              <button type="button" class="cs-btn cs-shift-apply"></button>
              <button type="button" class="cs-btn cs-shift-cancel"></button>
            </div>
          </div>
        </div>

        <div class="cs-popover cs-setlist-popover hidden">
          <span class="cs-setlist-label" style="font-size:11px;color:#adb5bd;"></span>
          <div class="cs-setlist-slots">
            <button type="button" class="cs-slot-btn" data-slot="0">1</button>
            <button type="button" class="cs-slot-btn" data-slot="1">2</button>
            <button type="button" class="cs-slot-btn" data-slot="2">3</button>
            <button type="button" class="cs-slot-btn" data-slot="3">4</button>
            <button type="button" class="cs-slot-btn" data-slot="4">5</button>
          </div>
          <textarea class="cs-setlist-input" maxlength="500"></textarea>
          <div class="cs-popover-row">
            <span class="cs-setlist-hint" style="font-size:11px;color:#868e96;"></span>
            <div style="display:flex;gap:4px;flex-shrink:0;">
              <button type="button" class="cs-btn-primary cs-setlist-insert" style="padding:4px 10px;font-size:11px;"></button>
              <button type="button" class="cs-btn cs-setlist-close"></button>
            </div>
          </div>
        </div>

        <div class="cs-popover cs-settings-popover hidden">
          <div class="cs-popover-row">
            <span class="cs-lang-label" style="font-size:11px;color:#adb5bd;"></span>
            <select class="cs-select-lang cs-lang-select">
              <option value="auto">Auto</option>
              <option value="ja">日本語</option>
              <option value="en">English</option>
              <option value="ko">한국어</option>
            </select>
          </div>
          <div class="cs-popover-row">
            <span class="cs-time-format-label" style="font-size:11px;color:#adb5bd;"></span>
            <select class="cs-select-lang cs-time-format-select">
              <option value="auto" class="cs-tf-opt-auto"></option>
              <option value="h:mm:ss" class="cs-tf-opt-hms"></option>
              <option value="hh:mm:ss" class="cs-tf-opt-hhmmss"></option>
            </select>
          </div>
          <div class="cs-popover-row">
            <span class="cs-shortcuts-hint" style="font-size:11px;color:#868e96;"></span>
            <button type="button" class="cs-btn cs-settings-close"></button>
          </div>
        </div>
      </div>

      <div class="cs-footer">
        <div class="cs-footer-actions">
          <button type="button" class="cs-btn cs-copy-btn"></button>
          <button type="button" class="cs-btn cs-setlist-toggle"></button>
          <button type="button" class="cs-btn cs-shift-toggle"></button>
          <button type="button" class="cs-btn cs-settings-toggle"></button>
          <button type="button" class="cs-btn danger cs-clear-btn"></button>
        </div>
        <span class="cs-status"></span>
      </div>

      <div class="cs-confirm-overlay hidden" role="dialog" aria-modal="true">
        <div class="cs-confirm-dialog">
          <div class="cs-confirm-title"></div>
          <div class="cs-confirm-msg"></div>
          <div class="cs-confirm-actions">
            <button type="button" class="cs-btn cs-confirm-cancel"></button>
            <button type="button" class="cs-btn cs-btn-danger-solid cs-confirm-ok"></button>
          </div>
        </div>
      </div>

      <div class="cs-resize"></div>
    </div>
  `;

  root.ChzzkStamp = root.ChzzkStamp || {};
  root.ChzzkStamp.PanelTemplate = {
    PANEL_CSS,
    PANEL_HTML
  };
})(typeof window !== 'undefined' ? window : globalThis);
