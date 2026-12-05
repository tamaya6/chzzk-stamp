(function (root) {
  'use strict';

  const Core = root.ChzzkStamp && root.ChzzkStamp.Core;
  const I18n = root.ChzzkStamp && root.ChzzkStamp.I18n;

  function t(key, params) {
    return I18n ? I18n.t(key, params) : key;
  }

  const PANEL_CSS = `
    :host {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif;
    }
    * {
      box-sizing: border-box;
    }
    .cs-launcher {
      position: fixed;
      right: 20px;
      bottom: 24px;
      z-index: 2147483640;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      border: 1px solid rgba(0, 255, 163, 0.45);
      background: rgba(20, 21, 23, 0.92);
      color: #00FFA3;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
      transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
    }
    .cs-launcher:hover {
      transform: scale(1.07);
      background: #1c1e22;
      box-shadow: 0 8px 24px rgba(0, 255, 163, 0.22);
    }
    .cs-launcher.hidden {
      display: none;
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
    .cs-rec-audio {
      width: 100%;
      height: 28px;
    }
    .cs-input-prompt {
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
  `;

  class StampPanel {
    constructor(handlers) {
      this.handlers = handlers || {};
      this.host = null;
      this.shadow = null;
      this.els = {};

      this.isOpen = false;
      this.launcherEnabled = true;
      this.isMinimized = false;
      this.activeTab = 'edit';
      this.mode = 'other';
      this.alwaysHours = false;
      this.autoCopyAiPrompt = true;
      this.languageSetting = 'auto';
      this.customAiPrompt = '';
      this.isRecording = false;
      this.recordingElapsedMs = 0;
      this.statusKey = 'statusSaved';
      this.statusIsSaved = true;
      this.liveOffsetSeconds = 0;
      this.panelPos = { right: 24, bottom: 80 };
      this.panelSize = { width: 340, height: 420 };
      this.clearArmed = false;
      this._clearTimer = null;
      this._toastTimer = null;
      this._clockTimer = null;
      this._recordedObjectUrl = null;
      this._recordedFilename = '';

      this._initDom();
      this._bindEvents();
    }

    _initDom() {
      const existing = document.getElementById('chzzk-stamp-root');
      if (existing) existing.remove();

      this.host = document.createElement('div');
      this.host.id = 'chzzk-stamp-root';
      this.shadow = this.host.attachShadow({ mode: 'open' });

      const style = document.createElement('style');
      style.textContent = PANEL_CSS;
      this.shadow.appendChild(style);

      const wrapper = document.createElement('div');
      wrapper.innerHTML = `
        <button type="button" class="cs-launcher" title="ChzzkStamp を開く (Alt+Shift+S)" aria-label="ChzzkStamp を開く">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
        </button>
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
                <button type="button" class="cs-icon-btn cs-min-btn" title="最小化 / 展開">_</button>
                <button type="button" class="cs-icon-btn cs-close-btn" title="閉じる (Alt+Shift+S)">×</button>
              </div>
            </div>
            <div class="cs-header-sub">
              <div class="cs-title">CHZZK</div>
              <div class="cs-tabs">
                <button type="button" class="cs-tab active" data-tab="edit">編集</button>
                <button type="button" class="cs-tab" data-tab="preview">プレビュー</button>
              </div>
            </div>
          </div>

          <div class="cs-toolbar">
            <div class="cs-toolbar-row">
              <button type="button" class="cs-btn-primary cs-stamp-btn">♥ スタンプ (Alt+S)</button>
              <button type="button" class="cs-btn-rec cs-rec-btn" title="配信/動画の音声を録音開始・停止 (Alt+R)">● 録音</button>
              <button type="button" class="cs-btn cs-line-minus" title="カーソル行のタイムスタンプを1秒戻す">行 -1s</button>
              <button type="button" class="cs-btn cs-line-plus" title="カーソル行のタイムスタンプを1秒進める">行 +1s</button>
            </div>
            <div class="cs-toolbar-row cs-vod-controls">
              <span class="cs-mode-label cs-seek-label">Seek:</span>
              <button type="button" class="cs-btn cs-seek-btn" data-delta="-5">-5s</button>
              <button type="button" class="cs-btn cs-seek-btn" data-delta="-1">-1s</button>
              <button type="button" class="cs-btn cs-seek-btn" data-delta="1">+1s</button>
              <button type="button" class="cs-btn cs-seek-btn" data-delta="5">+5s</button>
            </div>
            <div class="cs-toolbar-row cs-live-controls">
              <span class="cs-mode-label cs-lag-label">Lag Offset:</span>
              <button type="button" class="cs-btn cs-offset-btn" data-delta="-5">-5s</button>
              <button type="button" class="cs-btn cs-offset-btn" data-delta="-1">-1s</button>
              <button type="button" class="cs-btn cs-offset-reset">0s</button>
              <button type="button" class="cs-btn cs-offset-btn" data-delta="1">+1s</button>
              <span class="cs-offset-badge">Offset: 0s</span>
            </div>
          </div>

          <div class="cs-rec-bar hidden">
            <div class="cs-rec-top">
              <span class="cs-rec-name">-</span>
              <span class="cs-rec-warn hidden"></span>
              <button type="button" class="cs-mini-btn cs-rec-save-btn"></button>
              <button type="button" class="cs-mini-btn cs-rec-prompt-btn"></button>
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
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                <input type="checkbox" class="cs-always-hours-chk" />
                <span class="cs-always-hours-label"></span>
              </label>
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                <input type="checkbox" class="cs-autocopy-prompt-chk" />
                <span class="cs-autocopy-prompt-label"></span>
              </label>
              <div style="display:flex;flex-direction:column;gap:3px;">
                <span class="cs-ai-prompt-label" style="font-size:11px;color:#adb5bd;"></span>
                <textarea class="cs-input-prompt"></textarea>
              </div>
              <div class="cs-popover-row">
                <span class="cs-shortcuts-hint" style="font-size:11px;color:#868e96;"></span>
                <button type="button" class="cs-btn cs-settings-close"></button>
              </div>
            </div>
          </div>

          <div class="cs-footer">
            <div class="cs-footer-actions">
              <button type="button" class="cs-btn cs-copy-btn">📋 すべてコピー</button>
              <button type="button" class="cs-btn cs-shift-toggle">⏱ 全体補正</button>
              <button type="button" class="cs-btn cs-settings-toggle">⚙ 設定</button>
              <button type="button" class="cs-btn danger cs-clear-btn">🗑 クリア</button>
            </div>
            <span class="cs-status">保存済み</span>
          </div>

          <div class="cs-resize" title="ドラッグしてサイズ変更"></div>
        </div>
      `;
      this.shadow.appendChild(wrapper);

      const q = (sel) => this.shadow.querySelector(sel);
      this.els = {
        launcher: q('.cs-launcher'),
        toast: q('.cs-toast'),
        panel: q('.cs-panel'),
        header: q('.cs-header'),
        badge: q('.cs-badge'),
        clock: q('.cs-clock'),
        sourceTag: q('.cs-source-tag'),
        title: q('.cs-title'),
        minBtn: q('.cs-min-btn'),
        closeBtn: q('.cs-close-btn'),
        tabs: Array.from(this.shadow.querySelectorAll('.cs-tab')),
        tabEdit: q('.cs-tab[data-tab="edit"]'),
        tabPreview: q('.cs-tab[data-tab="preview"]'),
        stampBtn: q('.cs-stamp-btn'),
        recBtn: q('.cs-rec-btn'),
        lineMinus: q('.cs-line-minus'),
        linePlus: q('.cs-line-plus'),
        seekLabel: q('.cs-seek-label'),
        lagLabel: q('.cs-lag-label'),
        vodControls: q('.cs-vod-controls'),
        liveControls: q('.cs-live-controls'),
        offsetBadge: q('.cs-offset-badge'),
        offsetReset: q('.cs-offset-reset'),
        recBar: q('.cs-rec-bar'),
        recName: q('.cs-rec-name'),
        recWarn: q('.cs-rec-warn'),
        recAudio: q('.cs-rec-audio'),
        recSaveBtn: q('.cs-rec-save-btn'),
        recPromptBtn: q('.cs-rec-prompt-btn'),
        recCloseBtn: q('.cs-rec-close-btn'),
        textarea: q('.cs-textarea'),
        preview: q('.cs-preview'),
        shiftPopover: q('.cs-shift-popover'),
        shiftLabel: q('.cs-shift-label'),
        shiftHint: q('.cs-shift-hint'),
        shiftInput: q('.cs-shift-input'),
        shiftApply: q('.cs-shift-apply'),
        shiftCancel: q('.cs-shift-cancel'),
        settingsPopover: q('.cs-settings-popover'),
        langLabel: q('.cs-lang-label'),
        langSelect: q('.cs-lang-select'),
        alwaysHoursChk: q('.cs-always-hours-chk'),
        alwaysHoursLabel: q('.cs-always-hours-label'),
        autoCopyPromptChk: q('.cs-autocopy-prompt-chk'),
        autoCopyPromptLabel: q('.cs-autocopy-prompt-label'),
        aiPromptLabel: q('.cs-ai-prompt-label'),
        aiPromptInput: q('.cs-input-prompt'),
        shortcutsHint: q('.cs-shortcuts-hint'),
        settingsClose: q('.cs-settings-close'),
        copyBtn: q('.cs-copy-btn'),
        shiftToggle: q('.cs-shift-toggle'),
        settingsToggle: q('.cs-settings-toggle'),
        clearBtn: q('.cs-clear-btn'),
        status: q('.cs-status'),
        resize: q('.cs-resize')
      };

      this._mountToParent();
      this._applyLayout();
      this.applyLanguage(this.languageSetting);
      this._startClockLoop();
    }

    _mountToParent() {
      const target = document.fullscreenElement || document.body || document.documentElement;
      if (target && this.host.parentElement !== target) {
        target.appendChild(this.host);
      }
    }

    _bindEvents() {
      document.addEventListener('fullscreenchange', () => {
        this._mountToParent();
        this._updateLauncherVisibility();
        this._applyLayout();
        requestAnimationFrame(() => this._applyLayout());
      });
      window.addEventListener('resize', () => this._applyLayout());

      // Prevent CHZZK player hotkeys (Space, arrows, k, f, m, etc.) from firing when interacting with panel
      const stopKey = (e) => {
        if (e.altKey && !e.ctrlKey && !e.metaKey) {
          if (e.code === 'KeyS' || e.key === 's' || e.key === 'S') {
            if (e.type === 'keydown') {
              e.preventDefault();
              e.stopPropagation();
              if (e.shiftKey) {
                this.toggleOpen();
              } else if (this.handlers.onStamp) {
                this.handlers.onStamp();
              }
            }
            return;
          }
          if (!e.shiftKey && (e.code === 'KeyR' || e.key === 'r' || e.key === 'R')) {
            if (e.type === 'keydown') {
              e.preventDefault();
              e.stopPropagation();
              if (this.handlers.onToggleRecord) {
                this.handlers.onToggleRecord();
              }
            }
            return;
          }
        }
        e.stopPropagation();
      };

      for (const evtName of ['keydown', 'keyup', 'keypress']) {
        this.els.panel.addEventListener(evtName, stopKey);
      }

      this.els.launcher.addEventListener('click', () => {
        this.setOpen(true);
      });

      this.els.closeBtn.addEventListener('click', () => {
        this.setOpen(false);
      });

      this.els.minBtn.addEventListener('click', () => {
        this.isMinimized = !this.isMinimized;
        this.els.panel.classList.toggle('minimized', this.isMinimized);
        this._applyLayout();
      });

      for (const tab of this.els.tabs) {
        tab.addEventListener('click', () => {
          this.setActiveTab(tab.dataset.tab);
        });
      }

      this.els.stampBtn.addEventListener('click', () => {
        if (this.handlers.onStamp) this.handlers.onStamp();
      });

      this.els.recBtn.addEventListener('click', () => {
        if (this.handlers.onToggleRecord) this.handlers.onToggleRecord();
      });

      this.els.recSaveBtn.addEventListener('click', () => {
        if (this._recordedObjectUrl && this._recordedFilename) {
          const a = document.createElement('a');
          a.href = this._recordedObjectUrl;
          a.download = this._recordedFilename;
          a.click();
          this.showToast(t('toastSavedFile', { filename: this._recordedFilename }));
        }
      });

      this.els.recPromptBtn.addEventListener('click', () => {
        this.copyTextWithFeedback(this.getEffectiveAiPrompt(), t('toastPromptCopied'));
      });

      this.els.recCloseBtn.addEventListener('click', () => {
        this._clearRecordedAudio();
      });

      this.els.lineMinus.addEventListener('click', () => {
        this._adjustCursorLine(-1);
      });

      this.els.linePlus.addEventListener('click', () => {
        this._adjustCursorLine(1);
      });

      for (const btn of this.shadow.querySelectorAll('.cs-seek-btn')) {
        btn.addEventListener('click', () => {
          const delta = Number(btn.dataset.delta || 0);
          if (this.handlers.onSeekBy) this.handlers.onSeekBy(delta);
        });
      }

      for (const btn of this.shadow.querySelectorAll('.cs-offset-btn')) {
        btn.addEventListener('click', () => {
          const delta = Number(btn.dataset.delta || 0);
          this.setLiveOffset(this.liveOffsetSeconds + delta, true);
        });
      }

      this.els.offsetReset.addEventListener('click', () => {
        this.setLiveOffset(0, true);
      });

      this.els.textarea.addEventListener('input', () => {
        this.setStatusKey('statusEditing', false);
        if (this.activeTab === 'preview') {
          this.renderPreview();
        }
        if (this.handlers.onTextChange) {
          this.handlers.onTextChange(this.els.textarea.value);
        }
      });

      this.els.copyBtn.addEventListener('click', () => this.copyAll());

      this.els.shiftToggle.addEventListener('click', () => {
        this.els.settingsPopover.classList.add('hidden');
        this.els.shiftPopover.classList.toggle('hidden');
      });

      this.els.shiftCancel.addEventListener('click', () => {
        this.els.shiftPopover.classList.add('hidden');
      });

      this.els.shiftApply.addEventListener('click', () => {
        const delta = Number(this.els.shiftInput.value || 0);
        if (!Number.isFinite(delta) || delta === 0) {
          this.els.shiftPopover.classList.add('hidden');
          return;
        }
        const res = Core.shiftAllTimestamps(this.els.textarea.value, delta, {
          alwaysHours: this.alwaysHours
        });
        this.els.textarea.value = res.text;
        this.renderPreview();
        if (this.handlers.onTextChange) {
          this.handlers.onTextChange(res.text);
        }
        this.els.shiftPopover.classList.add('hidden');
        const deltaStr = `${delta > 0 ? '+' : ''}${delta}`;
        this.showToast(t('toastShifted', { count: res.count, delta: deltaStr }));
      });

      this.els.settingsToggle.addEventListener('click', () => {
        this.els.shiftPopover.classList.add('hidden');
        this.els.settingsPopover.classList.toggle('hidden');
      });

      this.els.settingsClose.addEventListener('click', () => {
        this.els.settingsPopover.classList.add('hidden');
      });

      this.els.langSelect.addEventListener('change', () => {
        const nextSetting = this.els.langSelect.value || 'auto';
        this.applyLanguage(nextSetting);
        if (this.handlers.onSettingsChange) {
          this.handlers.onSettingsChange({ language: nextSetting });
        }
        if (this.handlers.onLanguageChange) {
          this.handlers.onLanguageChange(nextSetting);
        }
      });

      this.els.alwaysHoursChk.addEventListener('change', () => {
        this.alwaysHours = this.els.alwaysHoursChk.checked;
        if (this.handlers.onSettingsChange) {
          this.handlers.onSettingsChange({ alwaysHours: this.alwaysHours });
        }
        this._updateClock();
      });

      this.els.autoCopyPromptChk.addEventListener('change', () => {
        this.autoCopyAiPrompt = this.els.autoCopyPromptChk.checked;
        if (this.handlers.onSettingsChange) {
          this.handlers.onSettingsChange({ autoCopyAiPrompt: this.autoCopyAiPrompt });
        }
      });

      this.els.aiPromptInput.addEventListener('input', () => {
        const val = this.els.aiPromptInput.value;
        this.customAiPrompt = I18n && I18n.isDefaultAiPrompt(val) ? '' : val;
        if (this.handlers.onSettingsChange) {
          this.handlers.onSettingsChange({ aiPrompt: this.customAiPrompt });
        }
      });

      this.els.clearBtn.addEventListener('click', () => {
        if (!this.clearArmed) {
          this.clearArmed = true;
          this.els.clearBtn.textContent = t('clearConfirmBtn');
          clearTimeout(this._clearTimer);
          this._clearTimer = setTimeout(() => {
            this.clearArmed = false;
            this.els.clearBtn.textContent = t('clearBtn');
          }, 3000);
          return;
        }
        this.clearArmed = false;
        clearTimeout(this._clearTimer);
        this.els.clearBtn.textContent = t('clearBtn');
        this.setText('');
        if (this.handlers.onTextChange) {
          this.handlers.onTextChange('');
        }
        this.showToast(t('toastCleared'));
      });

      this._bindDragAndResize();
    }

    _bindDragAndResize() {
      // Drag header to reposition panel (using right/bottom coordinates)
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let startRight = 24;
      let startBottom = 80;

      this.els.header.addEventListener('mousedown', (e) => {
        if (e.target.closest('button')) return;
        const clamped = this._getClampedRect();
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        startRight = clamped.right;
        startBottom = clamped.bottom;
        e.preventDefault();
      });

      // Resize bottom-right corner
      let resizing = false;
      let rStartX = 0;
      let rStartY = 0;
      let rStartW = 340;
      let rStartH = 420;
      let rStartRight = 24;
      let rStartBottom = 80;

      this.els.resize.addEventListener('mousedown', (e) => {
        const clamped = this._getClampedRect();
        resizing = true;
        rStartX = e.clientX;
        rStartY = e.clientY;
        rStartW = clamped.width;
        rStartH = clamped.height;
        rStartRight = clamped.right;
        rStartBottom = clamped.bottom;
        e.preventDefault();
        e.stopPropagation();
      });

      window.addEventListener('mousemove', (e) => {
        if (dragging) {
          const dx = e.clientX - startX;
          const dy = e.clientY - startY;
          const clamped = Core.clampPanelRect({
            right: startRight - dx,
            bottom: startBottom - dy,
            width: this.panelSize.width,
            height: this.panelSize.height,
            viewportWidth: window.innerWidth,
            viewportHeight: window.innerHeight,
            minimized: this.isMinimized,
            headerHeight: this.els.header ? this.els.header.offsetHeight : 72
          });
          this.panelPos = {
            right: clamped.right,
            bottom: clamped.bottom
          };
          this._applyLayout();
        } else if (resizing) {
          const dx = e.clientX - rStartX;
          const dy = e.clientY - rStartY;
          const maxW = Math.min(720, Math.max(280, window.innerWidth - 16));
          const maxH = Math.min(820, Math.max(260, window.innerHeight - 16));
          const newW = Math.max(280, Math.min(maxW, rStartW + dx));
          const newH = Math.max(260, Math.min(maxH, rStartH + dy));
          const actualDx = newW - rStartW;
          const actualDy = newH - rStartH;
          const clamped = Core.clampPanelRect({
            right: rStartRight - actualDx,
            bottom: rStartBottom - actualDy,
            width: newW,
            height: newH,
            viewportWidth: window.innerWidth,
            viewportHeight: window.innerHeight,
            minimized: this.isMinimized,
            headerHeight: this.els.header ? this.els.header.offsetHeight : 72
          });
          this.panelSize = { width: clamped.width, height: clamped.height };
          this.panelPos = {
            right: clamped.right,
            bottom: clamped.bottom
          };
          this._applyLayout();
        }
      });

      window.addEventListener('mouseup', () => {
        if (dragging || resizing) {
          dragging = false;
          resizing = false;
          if (this.handlers.onSettingsChange) {
            this.handlers.onSettingsChange({
              panelPos: this.panelPos,
              panelSize: this.panelSize
            });
          }
        }
      });
    }

    _getClampedRect() {
      return Core.clampPanelRect({
        right: this.panelPos.right,
        bottom: this.panelPos.bottom,
        width: this.panelSize.width,
        height: this.panelSize.height,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        minimized: this.isMinimized,
        headerHeight: this.els.header ? this.els.header.offsetHeight : 72
      });
    }

    _applyLayout() {
      const p = this.els.panel;
      if (!p) return;
      const clamped = this._getClampedRect();
      p.style.right = `${Math.round(clamped.right)}px`;
      p.style.bottom = `${Math.round(clamped.bottom)}px`;
      p.style.width = `${Math.round(clamped.width)}px`;
      p.style.height = `${Math.round(clamped.height)}px`;
    }

    applySettings(settings) {
      if (!settings) return;
      this.languageSetting = settings.language || 'auto';
      this.alwaysHours = Boolean(settings.alwaysHours);
      this.els.alwaysHoursChk.checked = this.alwaysHours;
      if (typeof settings.autoCopyAiPrompt === 'boolean') {
        this.autoCopyAiPrompt = settings.autoCopyAiPrompt;
      }
      this.els.autoCopyPromptChk.checked = this.autoCopyAiPrompt;
      if (typeof settings.aiPrompt === 'string') {
        this.customAiPrompt = I18n && I18n.isDefaultAiPrompt(settings.aiPrompt) ? '' : settings.aiPrompt;
      }
      if (settings.panelPos) {
        this.panelPos = { ...this.panelPos, ...settings.panelPos };
      }
      if (settings.panelSize) {
        this.panelSize = { ...this.panelSize, ...settings.panelSize };
      }
      if (Number.isFinite(settings.liveOffsetSeconds)) {
        this.setLiveOffset(settings.liveOffsetSeconds, false);
      }
      this._applyLayout();
      this.applyLanguage(this.languageSetting);
      if (typeof settings.panelOpen === 'boolean') {
        this.setOpen(settings.panelOpen, false);
      }
    }

    applyLanguage(settingLang) {
      this.languageSetting = settingLang || 'auto';
      if (I18n) {
        I18n.setLanguage(this.languageSetting);
      }
      if (this.els.langSelect) {
        this.els.langSelect.value = I18n && I18n.normalizeLang(this.languageSetting) ? I18n.normalizeLang(this.languageSetting) : 'auto';
      }

      this.els.launcher.title = t('launcherTitle');
      this.els.launcher.setAttribute('aria-label', t('launcherTitle'));
      this.els.minBtn.title = t('minTitle');
      this.els.closeBtn.title = t('closeTitle');
      this.els.tabEdit.textContent = t('tabEdit');
      this.els.tabPreview.textContent = t('tabPreview');
      this.els.stampBtn.textContent = t('stampBtn');
      this.els.recBtn.title = t('recStartTitle');
      this.setRecordingState(this.isRecording, this.recordingElapsedMs);
      this.els.lineMinus.textContent = t('lineMinusBtn');
      this.els.lineMinus.title = t('lineMinusTitle');
      this.els.linePlus.textContent = t('linePlusBtn');
      this.els.linePlus.title = t('linePlusTitle');
      this.els.seekLabel.textContent = t('seekLabel');
      this.els.lagLabel.textContent = t('lagLabel');
      this._updateOffsetBadge();

      this.els.recWarn.textContent = t('recSilentWarn');
      this.els.recSaveBtn.textContent = t('recSaveBtn');
      this.els.recSaveBtn.title = t('recSaveTitle');
      this.els.recPromptBtn.textContent = t('recPromptBtn');
      this.els.recPromptBtn.title = t('recPromptTitle');
      this.els.recCloseBtn.title = t('recCloseTitle');

      this.els.textarea.placeholder = t('textareaPlaceholder');
      this.els.shiftLabel.textContent = t('shiftLabel');
      this.els.shiftHint.textContent = t('shiftHint');
      this.els.shiftApply.textContent = t('applyBtn');
      this.els.shiftCancel.textContent = t('closeBtn');

      this.els.langLabel.textContent = t('languageLabel');
      this.els.alwaysHoursLabel.textContent = t('alwaysHoursLabel');
      this.els.autoCopyPromptLabel.textContent = t('autoCopyPromptLabel');
      this.els.aiPromptLabel.textContent = t('aiPromptLabel');
      this.els.aiPromptInput.value = this.getEffectiveAiPrompt();
      this.els.shortcutsHint.textContent = t('shortcutsHint');
      this.els.settingsClose.textContent = t('closeBtn');

      this.els.copyBtn.textContent = t('copyAllBtn');
      this.els.shiftToggle.textContent = t('shiftToggleBtn');
      this.els.settingsToggle.textContent = t('settingsToggleBtn');
      this.els.clearBtn.textContent = this.clearArmed ? t('clearConfirmBtn') : t('clearBtn');
      this.els.resize.title = t('resizeTitle');

      this.setStatusKey(this.statusKey, this.statusIsSaved);
      if (this.activeTab === 'preview') {
        this.renderPreview();
      }
    }

    getEffectiveAiPrompt() {
      if (this.customAiPrompt && this.customAiPrompt.trim() !== '') {
        return this.customAiPrompt;
      }
      return I18n ? I18n.getDefaultAiPrompt() : '';
    }

    _updateOffsetBadge() {
      const sign = this.liveOffsetSeconds > 0 ? '+' : '';
      this.els.offsetBadge.textContent = t('offsetBadge', {
        val: `${sign}${this.liveOffsetSeconds}`
      });
    }

    _updateLauncherVisibility() {
      if (!this.els.launcher) return;
      const isFullscreen = Boolean(document.fullscreenElement);
      this.els.launcher.classList.toggle('hidden', this.isOpen || isFullscreen || !this.launcherEnabled);
    }

    setLauncherEnabled(enabled) {
      this.launcherEnabled = Boolean(enabled);
      this._updateLauncherVisibility();
    }

    setOpen(open, notify) {
      const shouldNotify = notify !== false;
      this.isOpen = Boolean(open);
      this.els.panel.classList.toggle('hidden', !this.isOpen);
      this._updateLauncherVisibility();
      if (this.isOpen) {
        this._applyLayout();
      }
      if (this.isOpen && this.activeTab === 'edit') {
        setTimeout(() => {
          try {
            this.els.textarea.focus();
          } catch (_) {}
        }, 30);
      }
      if (shouldNotify && this.handlers.onSettingsChange) {
        this.handlers.onSettingsChange({ panelOpen: this.isOpen });
      }
    }

    toggleOpen() {
      this.setOpen(!this.isOpen);
    }

    setActiveTab(tabName) {
      this.activeTab = tabName === 'preview' ? 'preview' : 'edit';
      for (const tab of this.els.tabs) {
        tab.classList.toggle('active', tab.dataset.tab === this.activeTab);
      }
      this.els.textarea.classList.toggle('hidden', this.activeTab !== 'edit');
      this.els.preview.classList.toggle('hidden', this.activeTab !== 'preview');
      if (this.activeTab === 'preview') {
        this.renderPreview();
      }
    }

    setPageMeta({ mode, title }) {
      this.mode = mode || 'other';
      const badge = this.els.badge;
      badge.className = 'cs-badge';
      if (this.mode === 'live') {
        badge.textContent = 'LIVE';
        badge.classList.add('live');
      } else if (this.mode === 'vod') {
        badge.textContent = 'VOD';
        badge.classList.add('vod');
      } else if (this.mode === 'clip') {
        badge.textContent = 'CLIP';
        badge.classList.add('clip');
      } else {
        badge.textContent = 'CHZZK';
      }

      this.els.title.textContent = title || 'CHZZK';
      this.els.title.title = title || 'CHZZK';

      const isVodOrClip = this.mode === 'vod' || this.mode === 'clip';
      this.els.vodControls.style.display = isVodOrClip ? 'flex' : 'none';
      this.els.liveControls.style.display = this.mode === 'live' ? 'flex' : 'none';
      this._updateClock();
    }

    setLiveOffset(seconds, notify) {
      const val = Number.isFinite(seconds) ? Math.trunc(seconds) : 0;
      this.liveOffsetSeconds = val;
      this._updateOffsetBadge();
      this._updateClock();
      if (notify && this.handlers.onLiveOffsetChange) {
        this.handlers.onLiveOffsetChange(val);
      }
    }

    getLiveOffset() {
      return this.liveOffsetSeconds;
    }

    setText(text) {
      this.els.textarea.value = typeof text === 'string' ? text : '';
      if (this.activeTab === 'preview') {
        this.renderPreview();
      }
    }

    getText() {
      return this.els.textarea.value;
    }

    insertTimestamp(seconds) {
      const ts = Core.formatTimestamp(seconds, { alwaysHours: this.alwaysHours });
      const ta = this.els.textarea;
      const cursor = typeof ta.selectionStart === 'number' ? ta.selectionStart : ta.value.length;
      const res = Core.insertStampAtCursor(ta.value, cursor, ts, { suffix: ' ' });
      ta.value = res.text;
      ta.selectionStart = res.cursorPos;
      ta.selectionEnd = res.cursorPos;

      if (this.activeTab === 'preview') {
        this.renderPreview();
      } else if (this.isOpen) {
        ta.focus();
      }

      if (this.handlers.onTextChange) {
        this.handlers.onTextChange(res.text);
      }
      return ts;
    }

    _adjustCursorLine(deltaSeconds) {
      const ta = this.els.textarea;
      const cursor = typeof ta.selectionStart === 'number' ? ta.selectionStart : 0;
      const res = Core.adjustLineTimestamp(ta.value, cursor, deltaSeconds, {
        alwaysHours: this.alwaysHours
      });
      if (!res.changed) {
        this.showToast(t('toastLineNoTimestamp'));
        return;
      }
      ta.value = res.text;
      ta.selectionStart = res.cursorPos;
      ta.selectionEnd = res.cursorPos;
      if (this.activeTab === 'preview') {
        this.renderPreview();
      }
      if (this.handlers.onTextChange) {
        this.handlers.onTextChange(res.text);
      }
    }

    _adjustSpecificLine(lineIndex, deltaSeconds) {
      const lines = this.els.textarea.value.split('\n');
      if (lineIndex < 0 || lineIndex >= lines.length) return;
      const res = Core.adjustLineTimestamp(lines[lineIndex], 0, deltaSeconds, {
        alwaysHours: this.alwaysHours
      });
      if (!res.changed) return;
      lines[lineIndex] = res.text;
      const nextText = lines.join('\n');
      this.els.textarea.value = nextText;
      this.renderPreview();
      if (this.handlers.onTextChange) {
        this.handlers.onTextChange(nextText);
      }
    }

    renderPreview() {
      const container = this.els.preview;
      container.innerHTML = '';
      const lines = Core.parseMemoLines(this.els.textarea.value);
      const nonEmpty = lines.filter((l) => l.raw.trim() !== '');
      if (nonEmpty.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'cs-preview-empty';
        empty.textContent = t('previewEmpty');
        container.appendChild(empty);
        return;
      }

      const isSeekable = this.mode === 'vod' || this.mode === 'clip';
      for (const item of lines) {
        if (item.raw.trim() === '') continue;
        const row = document.createElement('div');
        row.className = 'cs-preview-row';

        if (item.timestampStr !== null) {
          const tsBtn = document.createElement('button');
          tsBtn.type = 'button';
          tsBtn.className = 'cs-preview-ts' + (isSeekable ? ' seekable' : '');
          tsBtn.textContent = item.timestampStr;
          if (isSeekable) {
            tsBtn.title = t('seekToTitle', { ts: item.timestampStr });
            tsBtn.addEventListener('click', () => {
              if (this.handlers.onSeekTo) this.handlers.onSeekTo(item.seconds);
            });
          }
          row.appendChild(tsBtn);

          const labelSpan = document.createElement('span');
          labelSpan.className = 'cs-preview-label';
          labelSpan.textContent = item.label || t('previewNoLabel');
          if (!item.label) labelSpan.style.color = '#6c757d';
          row.appendChild(labelSpan);

          const adj = document.createElement('div');
          adj.className = 'cs-preview-adj';
          const minusBtn = document.createElement('button');
          minusBtn.type = 'button';
          minusBtn.className = 'cs-mini-btn';
          minusBtn.textContent = '-1s';
          minusBtn.addEventListener('click', () => this._adjustSpecificLine(item.lineIndex, -1));

          const plusBtn = document.createElement('button');
          plusBtn.type = 'button';
          plusBtn.className = 'cs-mini-btn';
          plusBtn.textContent = '+1s';
          plusBtn.addEventListener('click', () => this._adjustSpecificLine(item.lineIndex, 1));

          adj.appendChild(minusBtn);
          adj.appendChild(plusBtn);
          row.appendChild(adj);
        } else {
          const textSpan = document.createElement('span');
          textSpan.className = 'cs-preview-label';
          textSpan.textContent = item.raw;
          row.appendChild(textSpan);
        }

        container.appendChild(row);
      }
    }

    async copyAll() {
      const text = this.els.textarea.value;
      if (!text.trim()) {
        this.showToast(t('toastNoMemoToCopy'));
        return;
      }
      const ok = await this.copyTextWithFeedback(text, t('toastCopied'));
      if (ok) {
        this.els.copyBtn.textContent = t('copiedBtn');
        setTimeout(() => {
          this.els.copyBtn.textContent = t('copyAllBtn');
        }, 1500);
      }
    }

    setRecordingState(isRecording, elapsedMs) {
      this.isRecording = Boolean(isRecording);
      this.recordingElapsedMs = elapsedMs || 0;
      if (this.isRecording) {
        const sec = Math.floor(this.recordingElapsedMs / 1000);
        const ts = Core.formatTimestamp(sec, { alwaysHours: false });
        this.els.recBtn.classList.add('recording');
        this.els.recBtn.textContent = t('recStopBtn', { ts });
      } else {
        this.els.recBtn.classList.remove('recording');
        this.els.recBtn.textContent = t('recStartBtn');
      }
    }

    _clearRecordedAudio() {
      this.els.recBar.classList.add('hidden');
      try {
        this.els.recAudio.pause();
      } catch (_) {}
      this.els.recAudio.removeAttribute('src');
      if (this._recordedObjectUrl) {
        URL.revokeObjectURL(this._recordedObjectUrl);
        this._recordedObjectUrl = null;
      }
      this._recordedFilename = '';
    }

    setRecordedAudio({ blob, filename, isSilent }) {
      this._clearRecordedAudio();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      this._recordedObjectUrl = url;
      this._recordedFilename = filename || 'chzzk_rec.wav';
      this.els.recName.textContent = this._recordedFilename;
      this.els.recName.title = this._recordedFilename;
      this.els.recWarn.classList.toggle('hidden', !isSilent);
      this.els.recAudio.src = url;
      this.els.recBar.classList.remove('hidden');
    }

    getAiSettings() {
      return {
        autoCopyAiPrompt: this.autoCopyAiPrompt,
        aiPrompt: this.getEffectiveAiPrompt()
      };
    }

    async copyTextWithFeedback(text, toastMsg) {
      const content = typeof text === 'string' ? text : '';
      if (!content.trim()) return false;
      try {
        await navigator.clipboard.writeText(content);
        if (toastMsg) this.showToast(toastMsg);
        return true;
      } catch (_) {
        const temp = document.createElement('textarea');
        temp.value = content;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        this.shadow.appendChild(temp);
        temp.select();
        let ok = false;
        try {
          ok = document.execCommand('copy');
        } catch (_) {}
        temp.remove();
        if (ok && toastMsg) this.showToast(toastMsg);
        return ok;
      }
    }

    setStatusKey(key, isSaved) {
      this.statusKey = key || 'statusSaved';
      this.statusIsSaved = Boolean(isSaved);
      this.els.status.textContent = t(this.statusKey);
      this.els.status.classList.toggle('saved', this.statusIsSaved);
    }

    setStatus(label, isSaved) {
      this.statusIsSaved = Boolean(isSaved);
      this.els.status.textContent = label;
      this.els.status.classList.toggle('saved', this.statusIsSaved);
    }

    showToast(message) {
      this.els.toast.textContent = message;
      this.els.toast.classList.add('visible');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => {
        this.els.toast.classList.remove('visible');
      }, 2200);
    }

    _startClockLoop() {
      clearInterval(this._clockTimer);
      this._clockTimer = setInterval(() => this._updateClock(), 500);
    }

    _updateClock() {
      if (!this.handlers.getTimeInfo) return;
      const info = this.handlers.getTimeInfo();
      if (!info) return;
      this.els.clock.textContent = Core.formatTimestamp(info.seconds, {
        alwaysHours: this.alwaysHours
      });
      const sourceLabels = {
        api: 'API',
        'api-dvr': 'DVR',
        dom: 'DOM',
        video: 'VOD',
        fallback: ''
      };
      this.els.sourceTag.textContent = sourceLabels[info.source] || '';
    }
  }

  root.ChzzkStamp = root.ChzzkStamp || {};
  root.ChzzkStamp.Panel = StampPanel;
})(typeof window !== 'undefined' ? window : globalThis);
