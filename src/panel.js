(function (root) {
  'use strict';

  const Core = root.ChzzkStamp && root.ChzzkStamp.Core;
  const I18n = root.ChzzkStamp && root.ChzzkStamp.I18n;
  const Storage = root.ChzzkStamp && root.ChzzkStamp.Storage;
  const PanelTemplate = root.ChzzkStamp && root.ChzzkStamp.PanelTemplate;

  function t(key, params) {
    return I18n ? I18n.t(key, params) : key;
  }

  class StampPanel {
    constructor(handlers) {
      this.handlers = handlers || {};
      this.host = null;
      this.shadow = null;
      this.els = {};

      this.isOpen = false;
      this.isMinimized = false;
      this.activeTab = 'edit';
      this.mode = 'other';
      this.timeFormat = 'auto';
      this.languageSetting = 'auto';
      this.setlistHeaders = ['♫SETLIST♫', '', '', '', ''];
      this.activeSetlistIndex = 0;
      this.isRecording = false;
      this.recordingElapsedMs = 0;
      this.statusKey = 'statusSaved';
      this.statusIsSaved = true;
      this.liveOffsetSeconds = 0;
      this.panelPos = { right: 24, bottom: 80 };
      this.panelSize = { width: 340, height: 420 };
      this._confirmCallback = null;
      this._activePreviewEditor = null;
      this._copyResetTimer = null;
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
      style.textContent = (PanelTemplate && PanelTemplate.PANEL_CSS) || '';
      this.shadow.appendChild(style);

      const wrapper = document.createElement('div');
      wrapper.innerHTML = (PanelTemplate && PanelTemplate.PANEL_HTML) || '';
      this.shadow.appendChild(wrapper);

      const q = (sel) => this.shadow.querySelector(sel);
      this.els = {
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
        recCloseBtn: q('.cs-rec-close-btn'),
        textarea: q('.cs-textarea'),
        preview: q('.cs-preview'),
        shiftPopover: q('.cs-shift-popover'),
        shiftLabel: q('.cs-shift-label'),
        shiftHint: q('.cs-shift-hint'),
        shiftInput: q('.cs-shift-input'),
        shiftApply: q('.cs-shift-apply'),
        shiftCancel: q('.cs-shift-cancel'),
        setlistPopover: q('.cs-setlist-popover'),
        setlistLabel: q('.cs-setlist-label'),
        setlistSlots: Array.from(this.shadow.querySelectorAll('.cs-slot-btn')),
        setlistInput: q('.cs-setlist-input'),
        setlistHint: q('.cs-setlist-hint'),
        setlistInsert: q('.cs-setlist-insert'),
        setlistClose: q('.cs-setlist-close'),
        settingsPopover: q('.cs-settings-popover'),
        langLabel: q('.cs-lang-label'),
        langSelect: q('.cs-lang-select'),
        timeFormatLabel: q('.cs-time-format-label'),
        timeFormatSelect: q('.cs-time-format-select'),
        timeFormatOptAuto: q('.cs-tf-opt-auto'),
        timeFormatOptHMS: q('.cs-tf-opt-hms'),
        timeFormatOptHHMMSS: q('.cs-tf-opt-hhmmss'),
        shortcutsHint: q('.cs-shortcuts-hint'),
        settingsClose: q('.cs-settings-close'),
        copyBtn: q('.cs-copy-btn'),
        setlistToggle: q('.cs-setlist-toggle'),
        shiftToggle: q('.cs-shift-toggle'),
        settingsToggle: q('.cs-settings-toggle'),
        clearBtn: q('.cs-clear-btn'),
        status: q('.cs-status'),
        confirmOverlay: q('.cs-confirm-overlay'),
        confirmTitle: q('.cs-confirm-title'),
        confirmMsg: q('.cs-confirm-msg'),
        confirmCancel: q('.cs-confirm-cancel'),
        confirmOk: q('.cs-confirm-ok'),
        resize: q('.cs-resize')
      };

      this._mountToParent();
      this._applyLayout();
      this.applyLanguage(this.languageSetting);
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
        this._applyLayout();
        requestAnimationFrame(() => this._applyLayout());
      });
      window.addEventListener('resize', () => this._applyLayout());
      document.addEventListener('visibilitychange', () => {
        if (this.isOpen && !document.hidden) {
          this._updateClock();
        }
        this._syncClockLoop();
      });

      // Prevent CHZZK player hotkeys (Space, arrows, k, f, m, etc.) from firing when interacting with panel
      const stopKey = (e) => {
        if (
          e.type === 'keydown' &&
          e.key === 'Escape' &&
          this.els.confirmOverlay &&
          !this.els.confirmOverlay.classList.contains('hidden')
        ) {
          e.preventDefault();
          e.stopPropagation();
          this.closeConfirm();
          return;
        }
        const action = Core.matchShortcut(e);
        if (action) {
          if (e.type === 'keydown') {
            e.preventDefault();
            e.stopPropagation();
            if (action === 'toggle-panel') {
              this.toggleOpen();
            } else if (action === 'stamp-now' && this.handlers.onStamp) {
              this.handlers.onStamp();
            } else if (action === 'toggle-record' && this.handlers.onToggleRecord) {
              this.handlers.onToggleRecord();
            }
          }
          return;
        }
        e.stopPropagation();
      };

      for (const evtName of ['keydown', 'keyup', 'keypress']) {
        this.els.panel.addEventListener(evtName, stopKey);
      }

      this.els.closeBtn.addEventListener('click', () => {
        this.setOpen(false);
      });

      this.els.minBtn.addEventListener('click', () => {
        this.isMinimized = !this.isMinimized;
        if (this.isMinimized) {
          this.closeConfirm();
        }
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

      this.els.recCloseBtn.addEventListener('click', () => {
        this.clearRecordedAudio();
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
        this.els.setlistPopover.classList.add('hidden');
        this.els.shiftPopover.classList.toggle('hidden');
      });

      this.els.setlistToggle.addEventListener('click', () => {
        this.els.shiftPopover.classList.add('hidden');
        this.els.settingsPopover.classList.add('hidden');
        const willOpen = this.els.setlistPopover.classList.contains('hidden');
        this.els.setlistPopover.classList.toggle('hidden');
        if (willOpen) {
          this._renderSetlistSlots();
          setTimeout(() => {
            try {
              this.els.setlistInput.focus();
            } catch (_) {}
          }, 20);
        }
      });

      this.els.setlistClose.addEventListener('click', () => {
        this.els.setlistPopover.classList.add('hidden');
      });

      for (const btn of this.els.setlistSlots) {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.slot);
          if (!Number.isInteger(idx) || idx < 0 || idx >= this.setlistHeaders.length) return;
          this.activeSetlistIndex = idx;
          this._renderSetlistSlots();
          if (this.handlers.onSettingsChange) {
            this.handlers.onSettingsChange({ activeSetlistIndex: idx });
          }
        });
      }

      this.els.setlistInput.addEventListener('input', () => {
        this.setlistHeaders[this.activeSetlistIndex] = this.els.setlistInput.value;
        this._updateSetlistSlotButtons();
        if (this.handlers.onSettingsChange) {
          this.handlers.onSettingsChange({ setlistHeaders: this.setlistHeaders.slice() });
        }
      });

      this.els.setlistInsert.addEventListener('click', () => {
        const header = this.els.setlistInput.value;
        if (!header || !header.trim()) {
          this.showToast(t('toastSetlistEmpty'));
          this.els.setlistInput.focus();
          return;
        }
        const res = Core.prependHeader(this.els.textarea.value, header);
        if (res.alreadyPresent) {
          this.showToast(t('toastSetlistAlreadyAdded'));
          return;
        }
        if (res.changed) {
          this.els.textarea.value = res.text;
          if (this.activeTab === 'preview') {
            this.renderPreview();
          }
          if (this.handlers.onTextChange) {
            this.handlers.onTextChange(res.text);
          }
          this.els.setlistPopover.classList.add('hidden');
          this.showToast(t('toastSetlistInserted'));
        }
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
        const res = Core.shiftAllTimestamps(
          this.els.textarea.value,
          delta,
          this.getFormatOptions()
        );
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
        this.els.setlistPopover.classList.add('hidden');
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

      this.els.timeFormatSelect.addEventListener('change', () => {
        this.timeFormat = Core.normalizeTimeFormat(this.els.timeFormatSelect.value);
        if (this.handlers.onSettingsChange) {
          this.handlers.onSettingsChange({
            timeFormat: this.timeFormat,
            alwaysHours: this.timeFormat === 'hh:mm:ss'
          });
        }
        this._updateClock();
      });

      this.els.clearBtn.addEventListener('click', () => {
        if (!this.els.textarea.value.trim()) {
          this.showToast(t('toastNoMemoToClear'));
          return;
        }
        this.els.shiftPopover.classList.add('hidden');
        this.els.setlistPopover.classList.add('hidden');
        this.els.settingsPopover.classList.add('hidden');
        this.openConfirm({
          title: t('clearConfirmTitle'),
          message: t('clearConfirmMsg'),
          confirmLabel: t('clearConfirmOkBtn'),
          onConfirm: () => {
            this.setText('');
            if (this.handlers.onTextChange) {
              this.handlers.onTextChange('');
            }
            this.showToast(t('toastCleared'));
          }
        });
      });

      this.els.confirmCancel.addEventListener('click', () => this.closeConfirm());
      this.els.confirmOverlay.addEventListener('click', (e) => {
        if (e.target === this.els.confirmOverlay) {
          this.closeConfirm();
        }
      });
      this.els.confirmOk.addEventListener('click', () => {
        const cb = this._confirmCallback;
        this.closeConfirm();
        if (cb) cb();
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

      // Resize bottom-right corner
      let resizing = false;
      let rStartX = 0;
      let rStartY = 0;
      let rStartW = 340;
      let rStartH = 420;
      let rStartRight = 24;
      let rStartBottom = 80;

      const onPointerMove = (e) => {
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
      };

      const detachDragListeners = () => {
        window.removeEventListener('mousemove', onPointerMove);
        window.removeEventListener('mouseup', onPointerUp);
        window.removeEventListener('blur', onPointerUp);
      };

      const onPointerUp = () => {
        if (dragging || resizing) {
          dragging = false;
          resizing = false;
          detachDragListeners();
          if (this.handlers.onSettingsChange) {
            this.handlers.onSettingsChange({
              panelPos: this.panelPos,
              panelSize: this.panelSize
            });
          }
        }
      };

      const attachDragListeners = () => {
        window.addEventListener('mousemove', onPointerMove);
        window.addEventListener('mouseup', onPointerUp);
        window.addEventListener('blur', onPointerUp);
      };

      this.els.header.addEventListener('mousedown', (e) => {
        if (e.target.closest('button')) return;
        const clamped = this._getClampedRect();
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        startRight = clamped.right;
        startBottom = clamped.bottom;
        attachDragListeners();
        e.preventDefault();
      });

      this.els.resize.addEventListener('mousedown', (e) => {
        const clamped = this._getClampedRect();
        resizing = true;
        rStartX = e.clientX;
        rStartY = e.clientY;
        rStartW = clamped.width;
        rStartH = clamped.height;
        rStartRight = clamped.right;
        rStartBottom = clamped.bottom;
        attachDragListeners();
        e.preventDefault();
        e.stopPropagation();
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
      this.timeFormat = Core.normalizeTimeFormat(settings.timeFormat, settings.alwaysHours);
      this.els.timeFormatSelect.value = this.timeFormat;
      if (settings.panelPos) {
        this.panelPos = { ...this.panelPos, ...settings.panelPos };
      }
      if (settings.panelSize) {
        this.panelSize = { ...this.panelSize, ...settings.panelSize };
      }
      if (Number.isFinite(settings.liveOffsetSeconds)) {
        this.setLiveOffset(settings.liveOffsetSeconds, false);
      }
      if (Array.isArray(settings.setlistHeaders)) {
        this.setlistHeaders = Array.from({ length: 5 }, (_, i) =>
          typeof settings.setlistHeaders[i] === 'string' ? settings.setlistHeaders[i] : ''
        );
      }
      if (Number.isFinite(settings.activeSetlistIndex)) {
        this.activeSetlistIndex = Math.max(0, Math.min(4, Math.trunc(settings.activeSetlistIndex)));
      }
      this._renderSetlistSlots();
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
      this.els.recCloseBtn.title = t('recCloseTitle');

      this.els.textarea.placeholder = t('textareaPlaceholder');
      this.els.shiftLabel.textContent = t('shiftLabel');
      this.els.shiftHint.textContent = t('shiftHint');
      this.els.shiftApply.textContent = t('applyBtn');
      this.els.shiftCancel.textContent = t('closeBtn');

      this.els.langLabel.textContent = t('languageLabel');
      this.els.timeFormatLabel.textContent = t('timeFormatLabel');
      this.els.timeFormatOptAuto.textContent = t('timeFormatAuto');
      this.els.timeFormatOptHMS.textContent = t('timeFormatHMS');
      this.els.timeFormatOptHHMMSS.textContent = t('timeFormatHHMMSS');
      this.els.shortcutsHint.textContent = t('shortcutsHint');
      this.els.settingsClose.textContent = t('closeBtn');

      this.els.copyBtn.textContent = t('copyAllBtn');
      this.els.setlistToggle.textContent = t('setlistToggleBtn');
      this.els.setlistLabel.textContent = t('setlistLabel');
      this.els.setlistInput.placeholder = t('setlistPlaceholder');
      this.els.setlistHint.textContent = t('setlistHint');
      this.els.setlistInsert.textContent = t('setlistInsertBtn');
      this.els.setlistClose.textContent = t('closeBtn');
      this.els.shiftToggle.textContent = t('shiftToggleBtn');
      this.els.settingsToggle.textContent = t('settingsToggleBtn');
      this.els.clearBtn.textContent = t('clearBtn');
      this.els.confirmCancel.textContent = t('cancelBtn');
      this.els.resize.title = t('resizeTitle');

      this.setStatusKey(this.statusKey, this.statusIsSaved);
      if (this.activeTab === 'preview') {
        this.renderPreview();
      }
    }

    openConfirm({ title, message, confirmLabel, onConfirm }) {
      this._confirmCallback = typeof onConfirm === 'function' ? onConfirm : null;
      this.els.confirmTitle.textContent = title || '';
      this.els.confirmMsg.textContent = message || '';
      this.els.confirmCancel.textContent = t('cancelBtn');
      this.els.confirmOk.textContent = confirmLabel || t('clearConfirmOkBtn');
      this.els.confirmOverlay.classList.remove('hidden');
      setTimeout(() => {
        try {
          this.els.confirmCancel.focus();
        } catch (_) {}
      }, 20);
    }

    closeConfirm() {
      this._confirmCallback = null;
      if (this.els.confirmOverlay) {
        this.els.confirmOverlay.classList.add('hidden');
      }
    }

    _updateSetlistSlotButtons() {
      for (const btn of this.els.setlistSlots) {
        const idx = Number(btn.dataset.slot);
        const val = this.setlistHeaders[idx] || '';
        const trimmed = val.trim();
        btn.classList.toggle('active', idx === this.activeSetlistIndex);
        btn.classList.toggle('has-text', trimmed !== '');
        btn.title = trimmed ? trimmed.split('\n')[0] : '';
      }
    }

    _renderSetlistSlots() {
      this._updateSetlistSlotButtons();
      if (this.els.setlistInput) {
        this.els.setlistInput.value = this.setlistHeaders[this.activeSetlistIndex] || '';
      }
    }

    _updateOffsetBadge() {
      const sign = this.liveOffsetSeconds > 0 ? '+' : '';
      this.els.offsetBadge.textContent = t('offsetBadge', {
        val: `${sign}${this.liveOffsetSeconds}`
      });
    }

    setOpen(open, notify) {
      const shouldNotify = notify !== false;
      this.isOpen = Boolean(open);
      if (!this.isOpen) {
        this.closeConfirm();
      }
      this.els.panel.classList.toggle('hidden', !this.isOpen);
      if (this.isOpen) {
        this._applyLayout();
        this._updateClock();
      }
      this._syncClockLoop();
      if (this.isOpen && this.activeTab === 'edit') {
        setTimeout(() => {
          try {
            this.els.textarea.focus();
          } catch (_) {}
        }, 30);
      }
      if (this.handlers.onOpenChange) {
        this.handlers.onOpenChange(this.isOpen);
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

    getFormatOptions() {
      return { timeFormat: this.timeFormat };
    }

    getLiveOffset() {
      return this.liveOffsetSeconds;
    }

    setText(text) {
      this._discardActivePreviewEdit();
      this.els.textarea.value = typeof text === 'string' ? text : '';
      if (this.activeTab === 'preview') {
        this.renderPreview();
      }
    }

    getText() {
      return this.els.textarea.value;
    }

    insertTimestamp(seconds) {
      this._commitActivePreviewEdit();
      const ts = Core.formatTimestamp(seconds, this.getFormatOptions());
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
      const res = Core.adjustLineTimestamp(
        ta.value,
        cursor,
        deltaSeconds,
        this.getFormatOptions()
      );
      if (!res.hasTimestamp) {
        this.showToast(t('toastLineNoTimestamp'));
        return;
      }
      if (!res.changed) return;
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
      const res = Core.adjustLineTimestamp(
        lines[lineIndex],
        0,
        deltaSeconds,
        this.getFormatOptions()
      );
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
      this._discardActivePreviewEdit();
      const container = this.els.preview;
      const prevScrollTop = container.scrollTop;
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
      let stampCount = 0;
      for (const item of lines) {
        if (item.raw.trim() === '') continue;
        const row = document.createElement('div');
        row.className = 'cs-preview-row';

        if (item.timestampStr !== null) {
          stampCount += 1;
          const idxSpan = document.createElement('span');
          idxSpan.className = 'cs-preview-index';
          idxSpan.textContent = String(stampCount).padStart(2, '0');
          row.appendChild(idxSpan);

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
          labelSpan.className = 'cs-preview-label editable';
          labelSpan.textContent = item.label || t('previewNoLabel');
          labelSpan.title = t('previewEditTitle');
          if (!item.label) labelSpan.style.color = '#6c757d';
          labelSpan.addEventListener('dblclick', () => {
            this._startInlinePreviewEdit(row, labelSpan, item);
          });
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
      container.scrollTop = prevScrollTop;
    }

    _commitActivePreviewEdit() {
      if (this._activePreviewEditor) {
        this._activePreviewEditor.commit({ rerender: false });
      }
    }

    _discardActivePreviewEdit() {
      if (this._activePreviewEditor) {
        this._activePreviewEditor.discard();
      }
    }

    _startInlinePreviewEdit(row, labelSpan, item) {
      if (!row || !labelSpan || row.querySelector('.cs-preview-edit-input')) return;
      this._discardActivePreviewEdit();

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'cs-preview-edit-input';
      input.value = item.label || '';
      input.placeholder = t('previewEditPlaceholder');

      let finished = false;
      const clearEditorRef = () => {
        if (this._activePreviewEditor === editor) {
          this._activePreviewEditor = null;
        }
      };
      const commit = (opts) => {
        if (finished) return;
        finished = true;
        clearEditorRef();
        const res = Core.updateLineLabel(this.els.textarea.value, item.lineIndex, input.value);
        if (res.changed) {
          this.els.textarea.value = res.text;
          this.setStatusKey('statusEditing', false);
          if (this.handlers.onTextChange) {
            this.handlers.onTextChange(res.text);
          }
        }
        if (!opts || opts.rerender !== false) {
          this.renderPreview();
        }
      };
      const cancel = () => {
        if (finished) return;
        finished = true;
        clearEditorRef();
        this.renderPreview();
      };
      const discard = () => {
        if (finished) return;
        finished = true;
        clearEditorRef();
      };
      const editor = { commit, cancel, discard };
      this._activePreviewEditor = editor;

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
          e.preventDefault();
          e.stopPropagation();
          commit();
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          cancel();
        }
      });
      input.addEventListener('blur', () => commit());

      row.replaceChild(input, labelSpan);
      input.focus();
      if (input.value) {
        input.select();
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
        clearTimeout(this._copyResetTimer);
        this._copyResetTimer = setTimeout(() => {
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

    clearRecordedAudio() {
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
      this.clearRecordedAudio();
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

    showToast(message) {
      this.els.toast.textContent = message;
      this.els.toast.classList.add('visible');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => {
        this.els.toast.classList.remove('visible');
      }, 2200);
    }

    _stopClockLoop() {
      if (this._clockTimer !== null) {
        clearInterval(this._clockTimer);
        this._clockTimer = null;
      }
    }

    _syncClockLoop() {
      if (!this.isOpen || document.hidden) {
        this._stopClockLoop();
        return;
      }
      if (this._clockTimer !== null) return;
      this._clockTimer = setInterval(() => {
        if (typeof chrome !== 'undefined' && Storage && !Storage.isExtensionContextValid()) {
          this._stopClockLoop();
          return;
        }
        if (!this.isOpen || document.hidden) {
          this._stopClockLoop();
          return;
        }
        this._updateClock();
      }, 500);
    }

    _updateClock() {
      if (!this.handlers.getTimeInfo) return;
      const info = this.handlers.getTimeInfo();
      if (!info) return;
      this.els.clock.textContent = Core.formatTimestamp(info.seconds, this.getFormatOptions());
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
