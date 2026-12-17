(function (root) {
  'use strict';

  const Core = root.ChzzkStamp && root.ChzzkStamp.Core;
  const I18n = root.ChzzkStamp && root.ChzzkStamp.I18n;
  const Storage = root.ChzzkStamp && root.ChzzkStamp.Storage;

  const RIGHT_BAR_SELECTOR = '.pzp-pc__bottom-buttons-right, .pzp-bottom-buttons-right';
  const NATIVE_ANCHOR_SELECTOR =
    '.pzp-pc-setting-button, .pzp-pc-viewmode-button, .pzp-pc-fullscreen-button';
  const PLAYER_BTN_SELECTOR = '[data-chzzk-stamp-btn="true"]';

  const TITLE_SELECTORS = [
    '[class*="video_information_title"]',
    '[class*="live_information_title"]',
    '[class*="vod_information_title"]',
    'h2[class*="title"]',
    'h1'
  ];

  const LIVE_CLOCK_SELECTORS = [
    '[class*="video_information"]',
    '[class*="live_information"]',
    '[class*="streaming_time"]',
    '[class*="time_info"]',
    '.pzp-pc-time-text'
  ];

  class ChzzkBridge {
    constructor() {
      this.currentUrl = location.href;
      this.pageInfo = Core.parseChzzkUrl(this.currentUrl);
      this.liveDetail = null;
      this.videoDetail = null;
      this.lastLiveFetchAt = 0;
      this.lastFetchedChannelId = null;
      this.lastFetchedVideoNo = null;
      this.fetchingPromise = null;

      this.urlCallbacks = new Set();
      this.detailCallbacks = new Set();
      this.buttonHandlers = { onLeftClick: null, onRightClick: null, isActive: null };

      this._started = false;
      this._historyPatched = false;
      this._urlCheckTimer = null;
      this._buttonEnsureTimer = null;
      this._liveRefreshTimer = null;
      this._observer = null;
      this._bodyObserverActive = false;
      this._bodyEnsureTimer = null;
      this._observedRightBar = null;
      this._rightBarObserver = null;
      this._onVisibilityChange = null;
    }

    _startBodyObserver() {
      if (!this._started || this._bodyObserverActive || !document.body) return;
      if (!this._observer) {
        this._observer = new MutationObserver(() => {
          if (!this._isContextValid()) {
            this.stop();
            return;
          }
          if ((this._observedRightBar && this._observedRightBar.isConnected) || this._bodyEnsureTimer) {
            return;
          }
          this._bodyEnsureTimer = setTimeout(() => {
            this._bodyEnsureTimer = null;
            this.ensurePlayerButton();
          }, 200);
        });
      }
      this._observer.observe(document.body, { childList: true, subtree: true });
      this._bodyObserverActive = true;
    }

    _stopBodyObserver() {
      clearTimeout(this._bodyEnsureTimer);
      this._bodyEnsureTimer = null;
      if (this._observer) {
        this._observer.disconnect();
      }
      this._bodyObserverActive = false;
    }

    start(buttonHandlers) {
      if (buttonHandlers) {
        this.buttonHandlers = buttonHandlers;
      }
      if (this._started) {
        this.ensurePlayerButton();
        return;
      }
      this._started = true;

      this._patchHistory();
      window.addEventListener('popstate', () => this._checkUrlChange());

      this._urlCheckTimer = setInterval(() => {
        if (!document.hidden) {
          this._checkUrlChange();
        }
      }, 500);
      this._buttonEnsureTimer = setInterval(() => {
        if (document.hidden) return;
        if (
          this._observedRightBar &&
          this._observedRightBar.isConnected &&
          document.querySelector(PLAYER_BTN_SELECTOR)
        ) {
          return;
        }
        this.ensurePlayerButton();
      }, 1500);
      this._liveRefreshTimer = setInterval(() => {
        if (!this._isContextValid()) {
          this.stop();
          return;
        }
        if (this.pageInfo.type === 'live') {
          this.refreshDetails({ force: true });
        }
      }, 60000);

      this._onVisibilityChange = () => {
        if (!document.hidden && this._started) {
          this._checkUrlChange();
          this.ensurePlayerButton();
        }
      };
      document.addEventListener('visibilitychange', this._onVisibilityChange);

      this.ensurePlayerButton();
      this.refreshDetails({ force: true });
    }

    _isContextValid() {
      if (typeof chrome === 'undefined') return true;
      if (Storage && typeof Storage.isExtensionContextValid === 'function') {
        return Storage.isExtensionContextValid();
      }
      try {
        return !chrome.runtime || Boolean(chrome.runtime.id);
      } catch (_) {
        return false;
      }
    }

    stop() {
      this._started = false;
      clearInterval(this._urlCheckTimer);
      clearInterval(this._buttonEnsureTimer);
      clearInterval(this._liveRefreshTimer);
      this._urlCheckTimer = null;
      this._buttonEnsureTimer = null;
      this._liveRefreshTimer = null;
      this._stopBodyObserver();
      this._observer = null;
      this._detachRightBarObserver();
      if (this._onVisibilityChange) {
        document.removeEventListener('visibilitychange', this._onVisibilityChange);
        this._onVisibilityChange = null;
      }
    }

    onUrlChange(cb) {
      this.urlCallbacks.add(cb);
      return () => this.urlCallbacks.delete(cb);
    }

    onDetailUpdate(cb) {
      this.detailCallbacks.add(cb);
      return () => this.detailCallbacks.delete(cb);
    }

    _patchHistory() {
      if (this._historyPatched) return;
      this._historyPatched = true;
      const self = this;

      const wrap = (methodName) => {
        const original = history[methodName];
        if (typeof original !== 'function') return;
        history[methodName] = function () {
          const result = original.apply(this, arguments);
          setTimeout(() => self._checkUrlChange(), 0);
          return result;
        };
      };

      wrap('pushState');
      wrap('replaceState');
    }

    _checkUrlChange() {
      if (!this._isContextValid()) {
        this.stop();
        return;
      }
      const nextUrl = location.href;
      if (nextUrl === this.currentUrl) return;

      this.currentUrl = nextUrl;
      this.pageInfo = Core.parseChzzkUrl(nextUrl);
      this.liveDetail = null;
      this.videoDetail = null;
      this.lastLiveFetchAt = 0;
      this.lastFetchedChannelId = null;
      this.lastFetchedVideoNo = null;
      this.fetchingPromise = null;

      for (const cb of this.urlCallbacks) {
        try {
          cb(this.pageInfo, nextUrl);
        } catch (err) {
          console.error('[ChzzkStamp] url callback error:', err);
        }
      }

      this.ensurePlayerButton();
      this.refreshDetails({ force: true });
    }

    getVideoElement() {
      return (
        document.querySelector('video.webplayer-internal-video') ||
        document.querySelector('video')
      );
    }

    async refreshDetails(options) {
      if (!this._isContextValid()) {
        this.stop();
        return null;
      }
      const opts = options || {};
      const info = this.pageInfo;

      if (info.type === 'live' && info.channelId) {
        const now = Date.now();
        if (
          !opts.force &&
          this.lastFetchedChannelId === info.channelId &&
          now - this.lastLiveFetchAt < 55000 &&
          this.liveDetail
        ) {
          return this.liveDetail;
        }
        if (this.fetchingPromise) return this.fetchingPromise;

        const targetChannelId = info.channelId;
        const reqPromise = this._sendRuntimeMessage({
          type: 'FETCH_LIVE_DETAIL',
          channelId: targetChannelId
        })
          .then((res) => {
            if (this.fetchingPromise === reqPromise) {
              this.fetchingPromise = null;
            }
            if (this.pageInfo.channelId !== targetChannelId) return null;
            if (res && res.ok && res.content) {
              this.liveDetail = res.content;
              this.lastFetchedChannelId = targetChannelId;
              this.lastLiveFetchAt = Date.now();
              this._emitDetailUpdate();
              return this.liveDetail;
            }
            return null;
          })
          .catch(() => {
            if (this.fetchingPromise === reqPromise) {
              this.fetchingPromise = null;
            }
            return null;
          });
        this.fetchingPromise = reqPromise;
        return reqPromise;
      }

      if (info.type === 'vod' && info.videoNo) {
        if (!opts.force && this.lastFetchedVideoNo === info.videoNo && this.videoDetail) {
          return this.videoDetail;
        }
        if (this.fetchingPromise) return this.fetchingPromise;

        const targetVideoNo = info.videoNo;
        const reqPromise = this._sendRuntimeMessage({
          type: 'FETCH_VIDEO_DETAIL',
          videoNo: targetVideoNo
        })
          .then((res) => {
            if (this.fetchingPromise === reqPromise) {
              this.fetchingPromise = null;
            }
            if (this.pageInfo.videoNo !== targetVideoNo) return null;
            if (res && res.ok && res.content) {
              this.videoDetail = res.content;
              this.lastFetchedVideoNo = targetVideoNo;
              this._emitDetailUpdate();
              return this.videoDetail;
            }
            return null;
          })
          .catch(() => {
            if (this.fetchingPromise === reqPromise) {
              this.fetchingPromise = null;
            }
            return null;
          });
        this.fetchingPromise = reqPromise;
        return reqPromise;
      }

      return null;
    }

    _emitDetailUpdate() {
      for (const cb of this.detailCallbacks) {
        try {
          cb({
            pageInfo: this.pageInfo,
            liveDetail: this.liveDetail,
            videoDetail: this.videoDetail
          });
        } catch (err) {
          console.error('[ChzzkStamp] detail callback error:', err);
        }
      }
    }

    _sendRuntimeMessage(payload) {
      return new Promise((resolve) => {
        if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.sendMessage) {
          resolve(null);
          return;
        }
        try {
          chrome.runtime.sendMessage(payload, (response) => {
            if (chrome.runtime.lastError) {
              resolve(null);
              return;
            }
            resolve(response || null);
          });
        } catch (_) {
          resolve(null);
        }
      });
    }

    _getLiveDvrLagSeconds(video) {
      if (!video || !video.seekable || video.seekable.length === 0) {
        return 0;
      }
      try {
        const liveEdge = video.seekable.end(video.seekable.length - 1);
        if (!Number.isFinite(liveEdge) || !Number.isFinite(video.currentTime)) {
          return 0;
        }
        const diff = liveEdge - video.currentTime;
        return diff > 5 ? Math.floor(diff) : 0;
      } catch (_) {
        return 0;
      }
    }

    _getDomFallbackElapsedSeconds() {
      for (const selector of LIVE_CLOCK_SELECTORS) {
        const nodes = document.querySelectorAll(selector);
        for (const el of nodes) {
          if (!el || !el.textContent) continue;
          const sec = Core.extractClockFromText(el.textContent);
          if (sec !== null) {
            return sec;
          }
        }
      }
      return null;
    }

    /**
     * Get current playback/live elapsed seconds and source info.
     * @param {number} [liveOffsetSeconds]
     * @returns {{ seconds: number, source: string, pageInfo: object, liveDetail: object|null, videoDetail: object|null, dvrLagSeconds: number }}
     */
    getCurrentTimeInfo(liveOffsetSeconds) {
      const info = this.pageInfo;
      const video = this.getVideoElement();

      if (info.type === 'vod' || info.type === 'clip') {
        const sec = video && Number.isFinite(video.currentTime) ? Math.max(0, Math.floor(video.currentTime)) : 0;
        return {
          seconds: sec,
          source: video ? 'video' : 'fallback',
          pageInfo: info,
          liveDetail: null,
          videoDetail: this.videoDetail,
          dvrLagSeconds: 0
        };
      }

      if (info.type === 'live') {
        if (!this.liveDetail && !this.fetchingPromise) {
          this.refreshDetails({ force: false });
        }

        const dvrLagSeconds = this._getLiveDvrLagSeconds(video);
        const offset = Number.isFinite(liveOffsetSeconds) ? liveOffsetSeconds : 0;

        if (this.liveDetail && this.liveDetail.openDate) {
          const calc = Core.calculateLiveElapsedSeconds({
            openDate: this.liveDetail.openDate,
            nowMs: Date.now(),
            dvrLagSeconds,
            offsetSeconds: offset
          });
          if (calc !== null) {
            return {
              seconds: calc,
              source: dvrLagSeconds > 0 ? 'api-dvr' : 'api',
              pageInfo: info,
              liveDetail: this.liveDetail,
              videoDetail: null,
              dvrLagSeconds
            };
          }
        }

        const domSec = this._getDomFallbackElapsedSeconds();
        if (domSec !== null) {
          return {
            seconds: Math.max(0, domSec + Math.trunc(offset)),
            source: 'dom',
            pageInfo: info,
            liveDetail: this.liveDetail,
            videoDetail: null,
            dvrLagSeconds
          };
        }

        const fallbackSec = video && Number.isFinite(video.currentTime) ? Math.max(0, Math.floor(video.currentTime)) : 0;
        return {
          seconds: Math.max(0, fallbackSec + Math.trunc(offset)),
          source: 'fallback',
          pageInfo: info,
          liveDetail: this.liveDetail,
          videoDetail: null,
          dvrLagSeconds
        };
      }

      const genericSec = video && Number.isFinite(video.currentTime) ? Math.max(0, Math.floor(video.currentTime)) : 0;
      return {
        seconds: genericSec,
        source: video ? 'video' : 'fallback',
        pageInfo: info,
        liveDetail: null,
        videoDetail: null,
        dvrLagSeconds: 0
      };
    }

    seekTo(seconds) {
      if (this.pageInfo.type !== 'vod' && this.pageInfo.type !== 'clip') {
        return false;
      }
      const video = this.getVideoElement();
      if (!video) return false;
      const maxDur = Number.isFinite(video.duration) ? video.duration : Infinity;
      const target = Math.max(0, Math.min(maxDur, Number(seconds) || 0));
      video.currentTime = target;
      return true;
    }

    seekBy(deltaSeconds) {
      if (this.pageInfo.type !== 'vod' && this.pageInfo.type !== 'clip') {
        return false;
      }
      const video = this.getVideoElement();
      if (!video) return false;
      const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      return this.seekTo(cur + (Number(deltaSeconds) || 0));
    }

    getTitle() {
      if (this.pageInfo.type === 'live' && this.liveDetail && this.liveDetail.liveTitle) {
        return this.liveDetail.liveTitle;
      }
      if (this.pageInfo.type === 'vod' && this.videoDetail && this.videoDetail.videoTitle) {
        return this.videoDetail.videoTitle;
      }
      for (const selector of TITLE_SELECTORS) {
        const el = document.querySelector(selector);
        const text = el && el.textContent ? el.textContent.trim() : '';
        if (text) return text;
      }
      return (document.title || '').replace(/\s*-\s*치지직.*$/i, '').trim() || 'CHZZK';
    }

    _detachRightBarObserver() {
      if (this._rightBarObserver) {
        this._rightBarObserver.disconnect();
        this._rightBarObserver = null;
      }
      this._observedRightBar = null;
    }

    _applyButtonState(btn, active) {
      const isActive = Boolean(active);
      const color = isActive ? '#00ffa3' : '#ffffff';
      btn.style.color = color;

      const icon = btn.querySelector('.pzp-ui-icon');
      if (icon) icon.style.color = color;

      const svg = btn.querySelector('svg');
      if (svg) svg.setAttribute('fill', color);

      btn.setAttribute('aria-pressed', String(isActive));
    }

    setButtonActive(active) {
      const btn = document.querySelector(PLAYER_BTN_SELECTOR);
      if (btn) {
        this._applyButtonState(btn, active);
      }
    }

    _applyButtonLabels(btn) {
      const label = I18n ? I18n.t('pzpBtnAria') : 'ChzzkStamp';
      btn.setAttribute('aria-label', label);

      const tooltip = btn.querySelector('.pzp-button__tooltip');
      if (tooltip) tooltip.textContent = label;
    }

    _isButtonActive() {
      return Boolean(
        this.buttonHandlers &&
          typeof this.buttonHandlers.isActive === 'function' &&
          this.buttonHandlers.isActive()
      );
    }

    _createPlayerButton() {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pzp-pc__setting-button pzp-button pzp-pc-ui-button';
      btn.setAttribute('data-chzzk-stamp-btn', 'true');

      btn.innerHTML = [
        '<span class="pzp-button__tooltip pzp-button__tooltip--top"></span>',
        '<span class="pzp-ui-icon" style="display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;">',
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">',
        '<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"></path>',
        '</svg>',
        '</span>'
      ].join('');

      this._applyButtonLabels(btn);
      this._applyButtonState(btn, this._isButtonActive());

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.buttonHandlers && typeof this.buttonHandlers.onLeftClick === 'function') {
          this.buttonHandlers.onLeftClick();
        }
      });

      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.buttonHandlers && typeof this.buttonHandlers.onRightClick === 'function') {
          this.buttonHandlers.onRightClick();
        }
      });

      return btn;
    }

    _syncButtonInRightBar(rightBar) {
      const anchor = rightBar.querySelector(NATIVE_ANCHOR_SELECTOR);
      const existing = document.querySelector(PLAYER_BTN_SELECTOR);

      if (!anchor) {
        if (existing) existing.remove();
        return false;
      }

      const btn = existing || this._createPlayerButton();
      this._applyButtonState(btn, this._isButtonActive());

      // Insert only when not already in rightBar to avoid reorder loops with other extensions
      if (!rightBar.contains(btn)) {
        anchor.before(btn);
      }
      return true;
    }

    ensurePlayerButton() {
      if (!this._isContextValid()) {
        this.stop();
        return false;
      }
      if (this.pageInfo.type === 'other') {
        const existing = document.querySelector(PLAYER_BTN_SELECTOR);
        if (existing) existing.remove();
        this._detachRightBarObserver();
        this._stopBodyObserver();
        return false;
      }

      const rightBar = document.querySelector(RIGHT_BAR_SELECTOR);
      if (!rightBar) {
        const existing = document.querySelector(PLAYER_BTN_SELECTOR);
        if (existing) existing.remove();
        this._detachRightBarObserver();
        this._startBodyObserver();
        return false;
      }

      if (rightBar !== this._observedRightBar) {
        this._detachRightBarObserver();
        this._observedRightBar = rightBar;
        this._rightBarObserver = new MutationObserver(() => {
          this._syncButtonInRightBar(rightBar);
        });
        this._rightBarObserver.observe(rightBar, { childList: true });
      }
      this._stopBodyObserver();

      return this._syncButtonInRightBar(rightBar);
    }

    updateButtonLabels() {
      const btn = document.querySelector(PLAYER_BTN_SELECTOR);
      if (!btn || !I18n) return;
      this._applyButtonLabels(btn);
    }
  }

  root.ChzzkStamp = root.ChzzkStamp || {};
  root.ChzzkStamp.Bridge = ChzzkBridge;
})(typeof window !== 'undefined' ? window : globalThis);
