(function (root) {
  'use strict';

  const Core = root.ChzzkStamp && root.ChzzkStamp.Core;
  const I18n = root.ChzzkStamp && root.ChzzkStamp.I18n;
  const Storage = root.ChzzkStamp && root.ChzzkStamp.Storage;

  const CONTROL_BAR_SELECTORS = [
    '.pzp-pc__bottom-buttons-right',
    '.pzp-pc__bottom-buttons-left',
    '[class*="pzp-pc__bottom-buttons"]'
  ];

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
      this.buttonHandlers = { onLeftClick: null, onRightClick: null };

      this._started = false;
      this._historyPatched = false;
      this._urlCheckTimer = null;
      this._buttonEnsureTimer = null;
      this._liveRefreshTimer = null;
      this._observer = null;
      this._bodyEnsureTimer = null;
      this._visibilityObserver = null;
      this._visibilityRafId = null;
      this._visibilityEventsRoot = null;
      this._onPlayerActivity = null;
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

      this._urlCheckTimer = setInterval(() => this._checkUrlChange(), 500);
      this._buttonEnsureTimer = setInterval(() => this.ensurePlayerButton(), 1500);
      this._liveRefreshTimer = setInterval(() => {
        if (!this._isContextValid()) {
          this.stop();
          return;
        }
        if (this.pageInfo.type === 'live') {
          this.refreshDetails({ force: true });
        }
      }, 60000);

      this._observer = new MutationObserver(() => {
        if (!this._isContextValid()) {
          this.stop();
          return;
        }
        if (this._bodyEnsureTimer) return;
        this._bodyEnsureTimer = setTimeout(() => {
          this._bodyEnsureTimer = null;
          this.ensurePlayerButton();
        }, 200);
      });
      if (document.body) {
        this._observer.observe(document.body, { childList: true, subtree: true });
      }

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
      clearTimeout(this._bodyEnsureTimer);
      this._urlCheckTimer = null;
      this._buttonEnsureTimer = null;
      this._liveRefreshTimer = null;
      this._bodyEnsureTimer = null;
      if (this._observer) {
        this._observer.disconnect();
        this._observer = null;
      }
      this._detachVisibilityListeners();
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

    ensurePzpStyle() {
      if (document.getElementById('chzzk-stamp-pzp-style')) return;
      const style = document.createElement('style');
      style.id = 'chzzk-stamp-pzp-style';
      style.textContent = [
        '.chzzk-stamp-pzp-btn {',
        '  display: inline-flex;',
        '  align-items: center;',
        '  justify-content: center;',
        '  width: 36px;',
        '  height: 36px;',
        '  padding: 0;',
        '  margin: 0 2px;',
        '  background: transparent;',
        '  border: none;',
        '  border-radius: 6px;',
        '  color: #00FFA3;',
        '  cursor: pointer;',
        '  transition: transform 0.12s ease, background-color 0.12s ease;',
        '  vertical-align: middle;',
        '}',
        '.chzzk-stamp-pzp-btn:hover {',
        '  background-color: rgba(0, 255, 163, 0.14);',
        '  transform: scale(1.08);',
        '}',
        '.chzzk-stamp-pzp-btn.chzzk-stamp-pzp-hidden {',
        '  display: none !important;',
        '}'
      ].join('\n');
      (document.head || document.documentElement).appendChild(style);
    }

    _isElementVisible(el) {
      if (!el) return false;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.05) {
        return false;
      }
      if (el.offsetParent === null && style.position !== 'fixed') {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    _syncButtonVisibility(btn) {
      if (!btn || !btn.parentElement) return;
      const container = btn.parentElement;
      const siblings = Array.from(container.querySelectorAll('button:not([data-chzzk-stamp-btn])'));
      if (siblings.length === 0) {
        btn.classList.remove('chzzk-stamp-pzp-hidden');
        return;
      }

      const anyVisible = siblings.some((el) => this._isElementVisible(el));
      btn.classList.toggle('chzzk-stamp-pzp-hidden', !anyVisible);
    }

    _detachVisibilityListeners() {
      if (this._visibilityObserver) {
        this._visibilityObserver.disconnect();
        this._visibilityObserver = null;
      }
      if (this._visibilityRafId !== null) {
        cancelAnimationFrame(this._visibilityRafId);
        this._visibilityRafId = null;
      }
      if (this._visibilityEventsRoot && this._onPlayerActivity) {
        this._visibilityEventsRoot.removeEventListener('mousemove', this._onPlayerActivity);
        this._visibilityEventsRoot.removeEventListener('mouseleave', this._onPlayerActivity);
      }
      this._visibilityEventsRoot = null;
      this._onPlayerActivity = null;
    }

    _attachVisibilityObserver(container, btn) {
      this._detachVisibilityListeners();
      const playerRoot =
        container.closest('.pzp-pc') ||
        container.closest('[class*="pzp"]') ||
        container.parentElement;
      if (!playerRoot) return;

      const scheduleSync = () => {
        if (this._visibilityRafId !== null) return;
        this._visibilityRafId = requestAnimationFrame(() => {
          this._visibilityRafId = null;
          this._syncButtonVisibility(btn);
        });
      };

      this._visibilityObserver = new MutationObserver(scheduleSync);
      this._visibilityObserver.observe(playerRoot, {
        attributes: true,
        attributeFilter: ['class', 'style'],
        subtree: true
      });

      this._onPlayerActivity = scheduleSync;
      this._visibilityEventsRoot = playerRoot;
      playerRoot.addEventListener('mousemove', this._onPlayerActivity, { passive: true });
      playerRoot.addEventListener('mouseleave', this._onPlayerActivity, { passive: true });
    }

    ensurePlayerButton() {
      if (!this._isContextValid()) {
        this.stop();
        return false;
      }
      if (this.pageInfo.type === 'other') {
        const existing = document.querySelector('[data-chzzk-stamp-btn="true"]');
        if (existing) existing.remove();
        this._detachVisibilityListeners();
        return false;
      }

      const existingBtn = document.querySelector('[data-chzzk-stamp-btn="true"]');
      if (existingBtn) {
        this._syncButtonVisibility(existingBtn);
        return true;
      }

      let container = null;
      let isRightGroup = false;
      for (const selector of CONTROL_BAR_SELECTORS) {
        const found = document.querySelector(selector);
        if (found) {
          container = found;
          isRightGroup = selector.includes('right');
          break;
        }
      }
      if (!container) {
        return false;
      }

      this.ensurePzpStyle();

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pzp-button pzp-pc-ui-button chzzk-stamp-pzp-btn';
      btn.setAttribute('data-chzzk-stamp-btn', 'true');
      btn.setAttribute('aria-label', I18n ? I18n.t('pzpBtnAria') : 'ChzzkStamp');
      btn.title = I18n ? I18n.t('pzpBtnTitle') : 'ChzzkStamp';

      btn.innerHTML =
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">' +
        '<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>' +
        '</svg>';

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

      if (isRightGroup && container.firstChild) {
        container.insertBefore(btn, container.firstChild);
      } else {
        container.appendChild(btn);
      }

      this._syncButtonVisibility(btn);
      this._attachVisibilityObserver(container, btn);
      return true;
    }

    updateButtonLabels() {
      const btn = document.querySelector('[data-chzzk-stamp-btn="true"]');
      if (!btn || !I18n) return;
      btn.setAttribute('aria-label', I18n.t('pzpBtnAria'));
      btn.title = I18n.t('pzpBtnTitle');
    }
  }

  root.ChzzkStamp = root.ChzzkStamp || {};
  root.ChzzkStamp.Bridge = ChzzkBridge;
})(typeof window !== 'undefined' ? window : globalThis);
