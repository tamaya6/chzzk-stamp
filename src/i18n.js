(function (root) {
  'use strict';

  const SUPPORTED_LANGS = ['ja', 'en', 'ko'];

  const LANG_LABELS = {
    auto: 'Auto',
    ja: '日本語',
    en: 'English',
    ko: '한국어'
  };

  const DEFAULT_AI_PROMPTS = {
    ja: 'この音声で流れている曲名とアーティスト名を、歌詞などからWeb検索して調べて教えてください。確信度が低い場合は候補をいくつか挙げてください。',
    en: 'Please search the web (for example using the lyrics) to identify the song title and artist playing in this audio clip. If you are not sure, please list a few likely candidates.',
    ko: '이 오디오에서 재생 중인 곡 제목과 아티스트를 가사 등을 바탕으로 웹 검색해서 찾아 알려주세요. 확실하지 않다면 가능성이 높은 후보를 몇 가지 알려주세요.'
  };

  const LEGACY_DEFAULT_AI_PROMPTS = [
    'この音声で流れている曲名とアーティスト名を教えてください。確信度が低い場合は候補をいくつか挙げてください。',
    'Please identify the song title and artist playing in this audio clip. If you are not sure, please list a few likely candidates.',
    '이 오디오에서 재생 중인 곡 제목과 아티스트를 알려주세요. 확실하지 않다면 가능성이 높은 후보를 몇 가지 알려주세요.'
  ];

  const MESSAGES = {
    ja: {
      minTitle: '最小化 / 展開',
      closeTitle: '閉じる (Alt+Shift+S)',
      tabEdit: '編集',
      tabPreview: 'プレビュー',
      stampBtn: '♥ スタンプ (Alt+S)',
      recStartBtn: '● 録音',
      recStartTitle: '配信/動画の音声を録音開始・停止 (Alt+R)',
      recStopBtn: '■ 停止 {ts}',
      lineMinusBtn: '行 -1s',
      lineMinusTitle: 'カーソル行のタイムスタンプを1秒戻す',
      linePlusBtn: '行 +1s',
      linePlusTitle: 'カーソル行のタイムスタンプを1秒進める',
      seekLabel: '再生位置:',
      lagLabel: 'ラグ補正:',
      offsetBadge: '補正: {val}s',
      recSilentWarn: '無音の可能性あり',
      recSaveBtn: '💾 再保存',
      recSaveTitle: '音声ファイルを再保存',
      recPromptBtn: '📋 プロンプト',
      recPromptTitle: 'AI質問プロンプトをコピー',
      recCloseTitle: '閉じる',
      textareaPlaceholder:
        '♥ スタンプ (Alt+S) で現在の時間を挿入\n例:\n00:00 配信開始\n12:34 見どころ',
      shiftLabel: '全タイムスタンプを一括シフト (秒):',
      shiftHint: 'ライブ→VOD移行時のズレ補正に便利',
      applyBtn: '適用',
      closeBtn: '閉じる',
      timeFormatLabel: 'タイムフォーマット:',
      timeFormatAuto: '自動 (MM:SS / H:MM:SS)',
      timeFormatHMS: 'H:MM:SS (0:05:30)',
      timeFormatHHMMSS: 'HH:MM:SS (00:05:30)',
      autoCopyPromptLabel: '録音停止時にAI質問プロンプトを自動コピー',
      aiPromptLabel: 'AI質問プロンプト:',
      languageLabel: '表示言語 / Language:',
      shortcutsHint: 'Alt+S:記録 / Alt+R:録音 / Alt+Shift+S:開閉',
      copyAllBtn: '📋 すべてコピー',
      copiedBtn: '✓ コピー完了',
      setlistToggleBtn: '🎵 セトリ',
      setlistLabel: 'セットリスト見出し (5件保存):',
      setlistPlaceholder: '例:\n♫SETLIST♫',
      setlistHint: 'メモの先頭に空行付きで追加',
      setlistInsertBtn: '先頭に追加',
      toastSetlistInserted: '先頭にセットリスト見出しを追加しました',
      toastSetlistAlreadyAdded: 'すでに先頭に追加されています',
      toastSetlistEmpty: 'セットリストのテキストを入力してください',
      shiftToggleBtn: '⏱ 全体補正',
      settingsToggleBtn: '⚙ 設定',
      clearBtn: '🗑 クリア',
      clearConfirmBtn: '⚠ 本当に削除?',
      resizeTitle: 'ドラッグしてサイズ変更',
      statusSaved: '保存済み',
      statusEditing: '編集中...',
      statusSaveError: '保存エラー',
      statusUnsupported: '対象外ページ',
      statusConverting: '音声変換中...',
      previewEmpty: 'タイムスタンプ付きのメモがここにプレビューされます',
      previewNoLabel: '(メモなし)',
      seekToTitle: '{ts} にシーク',
      toastStamped: '記録しました: {ts}',
      toastLineNoTimestamp: '現在行にタイムスタンプが見つかりません',
      toastShifted: '{count}行のタイムスタンプを {delta}s 補正しました',
      toastCleared: 'メモをクリアしました',
      toastNoMemoToCopy: 'コピーするメモがありません',
      toastCopied: 'クリップボードにコピーしました',
      toastCopiedFallback: 'コピーしました',
      toastSavedFile: '保存しました: {filename}',
      toastPromptCopied: 'AI質問プロンプトをコピーしました',
      toastRecStarted: '録音を開始しました（停止でWAV保存）',
      toastRecStopFailed: '録音の停止に失敗しました',
      toastRecSilent: '無音の可能性があります（再試行またはポップアップのタブ録音をお試しください）',
      toastRecSavedAndPrompt: 'WAVを保存＆AIプロンプトをコピーしました',
      pzpBtnAria: 'ChzzkStamp: パネルを開閉 (右クリックでタイムスタンプを記録)',
      pzpBtnTitle: 'ChzzkStamp\n左クリック: パネルを開く / 閉じる\n右クリック: パネルを開かずにタイムスタンプを記録',
      recErrAlready: 'すでに録音中です',
      recErrNoVideo: '動画プレイヤーが見つかりません',
      recErrNoCaptureStream: 'このブラウザでは captureStream が利用できません（ポップアップのタブ録音をお試しください）',
      recErrStreamFailed: '音声ストリームの取得に失敗しました（ポップアップのタブ録音をお試しください）',
      recErrNoAudioTrack: '音声トラックを取得できませんでした（再生中か確認するか、拡張ポップアップのタブ録音をお試しください）',
      recErrInitFailed: '録音の初期化に失敗しました: {detail}',
      recErrNotRecording: '録音中ではありません',
      recErrEmptyData: '録音データが空でした',
      recErrStopFailed: '録音の停止に失敗しました: {detail}',
      tabRecErrNoStreamId: 'streamId がありません',
      tabRecErrGetUserMedia: 'タブ音声の取得に失敗しました: {detail}',
      tabRecErrInitFailed: 'MediaRecorder の初期化に失敗しました: {detail}',
      tabRecErrNotRecording: 'タブ録音中ではありません',
      popupExportBtn: 'JSON保存',
      popupExportTitle: 'すべてのメモをJSON形式で書き出す',
      popupTogglePanelBtn: 'パネル開閉',
      popupStampNowBtn: '♥ 今すぐスタンプ',
      popupTabRecStartBtn: '🎙 タブ音声を録音',
      popupTabRecStopBtn: '■ 停止してWAV保存 ({ts})',
      popupTabRecConverting: '変換・保存中...',
      popupTabRecHintIdle: '※ パネルの録音で音が出ない場合の代替モード',
      popupTabRecHintActive: '録音中... 停止するとWAV保存＆AIプロンプトコピー',
      popupSavedListHeader: '保存済みタイムスタンプ',
      popupMemoCount: '{count}件',
      popupLineCount: '{count}行',
      popupEmptyList: '保存されたタイムスタンプはまだありません。\nCHZZKの配信/VODページで「♥」を押すと自動保存されます。',
      popupCopyBtn: 'コピー',
      popupOpenBtn: '開く',
      popupDeleteBtn: '削除',
      popupToastCopied: 'コピーしました',
      popupToastDeleted: '削除しました',
      popupToastReloadPage: 'ページを再読み込みしてください',
      popupToastTabRecPermissionErr: 'タブ録音の許可取得に失敗しました',
      popupToastTabRecStarted: 'タブ録音を開始しました',
      popupToastTabRecStartErr: 'タブ録音を開始できませんでした',
      popupToastTabRecStopErr: '録音の停止に失敗しました',
      popupToastTabRecSilent: '保存しました（無音の可能性があります）',
      popupToastJsonSaved: 'JSONを保存しました'
    },
    en: {
      minTitle: 'Minimize / Expand',
      closeTitle: 'Close (Alt+Shift+S)',
      tabEdit: 'Edit',
      tabPreview: 'Preview',
      stampBtn: '♥ Stamp (Alt+S)',
      recStartBtn: '● Rec',
      recStartTitle: 'Start/stop audio recording (Alt+R)',
      recStopBtn: '■ Stop {ts}',
      lineMinusBtn: 'Line -1s',
      lineMinusTitle: 'Shift timestamp on cursor line -1s',
      linePlusBtn: 'Line +1s',
      linePlusTitle: 'Shift timestamp on cursor line +1s',
      seekLabel: 'Seek:',
      lagLabel: 'Lag Offset:',
      offsetBadge: 'Offset: {val}s',
      recSilentWarn: 'Possible silence',
      recSaveBtn: '💾 Save again',
      recSaveTitle: 'Save audio file again',
      recPromptBtn: '📋 Prompt',
      recPromptTitle: 'Copy AI prompt',
      recCloseTitle: 'Close',
      textareaPlaceholder:
        'Press ♥ Stamp (Alt+S) to insert current time\nExample:\n00:00 Stream start\n12:34 Highlight',
      shiftLabel: 'Shift all timestamps (sec):',
      shiftHint: 'Useful for live-to-VOD offset adjustment',
      applyBtn: 'Apply',
      closeBtn: 'Close',
      timeFormatLabel: 'Time Format:',
      timeFormatAuto: 'Auto (MM:SS / H:MM:SS)',
      timeFormatHMS: 'H:MM:SS (0:05:30)',
      timeFormatHHMMSS: 'HH:MM:SS (00:05:30)',
      autoCopyPromptLabel: 'Auto-copy AI prompt when recording stops',
      aiPromptLabel: 'AI Question Prompt:',
      languageLabel: 'Language:',
      shortcutsHint: 'Alt+S:Stamp / Alt+R:Rec / Alt+Shift+S:Panel',
      copyAllBtn: '📋 Copy All',
      copiedBtn: '✓ Copied',
      setlistToggleBtn: '🎵 Setlist',
      setlistLabel: 'Setlist Header (5 slots):',
      setlistPlaceholder: 'Example:\n♫SETLIST♫',
      setlistHint: 'Prepends to top with a blank line',
      setlistInsertBtn: 'Prepend',
      toastSetlistInserted: 'Prepended setlist header',
      toastSetlistAlreadyAdded: 'Already at the top of the memo',
      toastSetlistEmpty: 'Please enter a setlist header text',
      shiftToggleBtn: '⏱ Shift All',
      settingsToggleBtn: '⚙ Settings',
      clearBtn: '🗑 Clear',
      clearConfirmBtn: '⚠ Confirm Clear?',
      resizeTitle: 'Drag to resize',
      statusSaved: 'Saved',
      statusEditing: 'Editing...',
      statusSaveError: 'Save error',
      statusUnsupported: 'Unsupported page',
      statusConverting: 'Converting audio...',
      previewEmpty: 'Timestamped notes will be previewed here',
      previewNoLabel: '(No note)',
      seekToTitle: 'Seek to {ts}',
      toastStamped: 'Stamped: {ts}',
      toastLineNoTimestamp: 'No timestamp found on the current line',
      toastShifted: 'Shifted {count} line(s) by {delta}s',
      toastCleared: 'Memo cleared',
      toastNoMemoToCopy: 'No memo to copy',
      toastCopied: 'Copied to clipboard',
      toastCopiedFallback: 'Copied',
      toastSavedFile: 'Saved: {filename}',
      toastPromptCopied: 'Copied AI prompt',
      toastRecStarted: 'Recording started (stop to save WAV)',
      toastRecStopFailed: 'Failed to stop recording',
      toastRecSilent: 'Audio may be silent (retry or try Tab Recording in the popup)',
      toastRecSavedAndPrompt: 'Saved WAV & copied AI prompt',
      pzpBtnAria: 'ChzzkStamp: Toggle panel (right-click to stamp)',
      pzpBtnTitle: 'ChzzkStamp\nLeft-click: Open / close panel\nRight-click: Stamp without opening panel',
      recErrAlready: 'Already recording',
      recErrNoVideo: 'Video player not found',
      recErrNoCaptureStream: 'captureStream is unavailable in this browser (try Tab Recording in the popup)',
      recErrStreamFailed: 'Failed to capture audio stream (try Tab Recording in the popup)',
      recErrNoAudioTrack: 'No audio track found (make sure video is playing, or try Tab Recording in the popup)',
      recErrInitFailed: 'Failed to initialize recorder: {detail}',
      recErrNotRecording: 'Not currently recording',
      recErrEmptyData: 'Recorded audio was empty',
      recErrStopFailed: 'Failed to stop recorder: {detail}',
      tabRecErrNoStreamId: 'Missing streamId',
      tabRecErrGetUserMedia: 'Failed to capture tab audio: {detail}',
      tabRecErrInitFailed: 'Failed to initialize MediaRecorder: {detail}',
      tabRecErrNotRecording: 'Tab recording is not active',
      popupExportBtn: 'Export JSON',
      popupExportTitle: 'Export all memos as JSON',
      popupTogglePanelBtn: 'Toggle Panel',
      popupStampNowBtn: '♥ Stamp Now',
      popupTabRecStartBtn: '🎙 Record Tab Audio',
      popupTabRecStopBtn: '■ Stop & Save WAV ({ts})',
      popupTabRecConverting: 'Converting...',
      popupTabRecHintIdle: '* Fallback if panel recording has no audio',
      popupTabRecHintActive: 'Recording... Stop to save WAV & copy AI prompt',
      popupSavedListHeader: 'Saved Timestamps',
      popupMemoCount: '{count} items',
      popupLineCount: '{count} lines',
      popupEmptyList: 'No saved timestamps yet.\nClick "♥" on a CHZZK stream/VOD page to auto-save.',
      popupCopyBtn: 'Copy',
      popupOpenBtn: 'Open',
      popupDeleteBtn: 'Delete',
      popupToastCopied: 'Copied',
      popupToastDeleted: 'Deleted',
      popupToastReloadPage: 'Please reload the page',
      popupToastTabRecPermissionErr: 'Failed to get tab capture permission',
      popupToastTabRecStarted: 'Tab recording started',
      popupToastTabRecStartErr: 'Failed to start tab recording',
      popupToastTabRecStopErr: 'Failed to stop recording',
      popupToastTabRecSilent: 'Saved (audio may be silent)',
      popupToastJsonSaved: 'Exported JSON'
    },
    ko: {
      minTitle: '최소화 / 펼치기',
      closeTitle: '닫기 (Alt+Shift+S)',
      tabEdit: '편집',
      tabPreview: '미리보기',
      stampBtn: '♥ 스탬프 (Alt+S)',
      recStartBtn: '● 녹음',
      recStartTitle: '방송/영상 음성 녹음 시작·중지 (Alt+R)',
      recStopBtn: '■ 중지 {ts}',
      lineMinusBtn: '줄 -1s',
      lineMinusTitle: '커서 줄의 타임스탬프를 1초 뒤로',
      linePlusBtn: '줄 +1s',
      linePlusTitle: '커서 줄의 타임스탬프를 1초 앞으로',
      seekLabel: '재생 위치:',
      lagLabel: '딜레이 보정:',
      offsetBadge: '보정: {val}s',
      recSilentWarn: '무음 가능성 있음',
      recSaveBtn: '💾 다시 저장',
      recSaveTitle: '오디오 파일 다시 저장',
      recPromptBtn: '📋 프롬프트',
      recPromptTitle: 'AI 질문 프롬프트 복사',
      recCloseTitle: '닫기',
      textareaPlaceholder:
        '♥ 스탬프 (Alt+S) 로 현재 시간을 추가하세요\n예:\n00:00 방송 시작\n12:34 하이라이트',
      shiftLabel: '모든 타임스탬프 일괄 이동 (초):',
      shiftHint: '생방송→다시보기 전환 시 오차 보정에 유용',
      applyBtn: '적용',
      closeBtn: '닫기',
      timeFormatLabel: '시간 형식:',
      timeFormatAuto: '자동 (MM:SS / H:MM:SS)',
      timeFormatHMS: 'H:MM:SS (0:05:30)',
      timeFormatHHMMSS: 'HH:MM:SS (00:05:30)',
      autoCopyPromptLabel: '녹음 중지 시 AI 질문 프롬프트 자동 복사',
      aiPromptLabel: 'AI 질문 프롬프트:',
      languageLabel: '표시 언어 / Language:',
      shortcutsHint: 'Alt+S:기록 / Alt+R:녹음 / Alt+Shift+S:열기·닫기',
      copyAllBtn: '📋 전체 복사',
      copiedBtn: '✓ 복사 완료',
      setlistToggleBtn: '🎵 세트리스트',
      setlistLabel: '세트리스트 제목 (5개 저장):',
      setlistPlaceholder: '예:\n♫SETLIST♫',
      setlistHint: '메모 맨 앞에 빈 줄과 함께 추가',
      setlistInsertBtn: '맨 앞에 추가',
      toastSetlistInserted: '맨 앞에 세트리스트 제목을 추가했습니다',
      toastSetlistAlreadyAdded: '이미 맨 앞에 추가되어 있습니다',
      toastSetlistEmpty: '세트리스트 텍스트를 입력해 주세요',
      shiftToggleBtn: '⏱ 일괄 보정',
      settingsToggleBtn: '⚙ 설정',
      clearBtn: '🗑 지우기',
      clearConfirmBtn: '⚠ 정말 삭제?',
      resizeTitle: '드래그하여 크기 조절',
      statusSaved: '저장됨',
      statusEditing: '편집 중...',
      statusSaveError: '저장 오류',
      statusUnsupported: '지원되지 않는 페이지',
      statusConverting: '오디오 변환 중...',
      previewEmpty: '타임스탬프 메모가 여기에 미리보기로 표시됩니다',
      previewNoLabel: '(메모 없음)',
      seekToTitle: '{ts} 위치로 이동',
      toastStamped: '기록됨: {ts}',
      toastLineNoTimestamp: '현재 줄에 타임스탬프가 없습니다',
      toastShifted: '{count}줄의 타임스탬프를 {delta}s 보정했습니다',
      toastCleared: '메모를 지웠습니다',
      toastNoMemoToCopy: '복사할 메모가 없습니다',
      toastCopied: '클립보드에 복사했습니다',
      toastCopiedFallback: '복사했습니다',
      toastSavedFile: '저장됨: {filename}',
      toastPromptCopied: 'AI 질문 프롬프트를 복사했습니다',
      toastRecStarted: '녹음을 시작했습니다 (중지 시 WAV 저장)',
      toastRecStopFailed: '녹음 중지에 실패했습니다',
      toastRecSilent: '무음일 수 있습니다 (다시 시도하거나 팝업의 탭 녹음을 이용해 보세요)',
      toastRecSavedAndPrompt: 'WAV 저장 & AI 프롬프트 복사 완료',
      pzpBtnAria: 'ChzzkStamp: 패널 열기/닫기 (우클릭으로 타임스탬프 기록)',
      pzpBtnTitle: 'ChzzkStamp\n좌클릭: 패널 열기 / 닫기\n우클릭: 패널을 열지 않고 타임스탬프 기록',
      recErrAlready: '이미 녹음 중입니다',
      recErrNoVideo: '동영상 플레이어를 찾을 수 없습니다',
      recErrNoCaptureStream: '이 브라우저에서는 captureStream을 사용할 수 없습니다 (팝업의 탭 녹음을 이용해 보세요)',
      recErrStreamFailed: '오디오 스트림을 가져오지 못했습니다 (팝업의 탭 녹음을 이용해 보세요)',
      recErrNoAudioTrack: '오디오 트랙을 찾을 수 없습니다 (재생 중인지 확인하거나 팝업의 탭 녹음을 이용해 보세요)',
      recErrInitFailed: '녹음 초기화 실패: {detail}',
      recErrNotRecording: '녹음 중이 아닙니다',
      recErrEmptyData: '녹음된 데이터가 비어 있습니다',
      recErrStopFailed: '녹음 중지 실패: {detail}',
      tabRecErrNoStreamId: 'streamId가 없습니다',
      tabRecErrGetUserMedia: '탭 오디오 캡처 실패: {detail}',
      tabRecErrInitFailed: 'MediaRecorder 초기화 실패: {detail}',
      tabRecErrNotRecording: '탭 녹음 중이 아닙니다',
      popupExportBtn: 'JSON 내보내기',
      popupExportTitle: '모든 메모를 JSON 형식으로 내보내기',
      popupTogglePanelBtn: '패널 열기/닫기',
      popupStampNowBtn: '♥ 지금 스탬프',
      popupTabRecStartBtn: '🎙 탭 오디오 녹음',
      popupTabRecStopBtn: '■ 중지 및 WAV 저장 ({ts})',
      popupTabRecConverting: '변환·저장 중...',
      popupTabRecHintIdle: '※ 패널 녹음에 소리가 없을 때 사용하는 대체 모드',
      popupTabRecHintActive: '녹음 중... 중지하면 WAV 저장 & AI 프롬프트 복사',
      popupSavedListHeader: '저장된 타임스탬프',
      popupMemoCount: '{count}개',
      popupLineCount: '{count}줄',
      popupEmptyList: '저장된 타임스탬프가 아직 없습니다.\n치지직 방송/VOD 페이지에서 "♥"를 누르면 자동 저장됩니다.',
      popupCopyBtn: '복사',
      popupOpenBtn: '열기',
      popupDeleteBtn: '삭제',
      popupToastCopied: '복사했습니다',
      popupToastDeleted: '삭제했습니다',
      popupToastReloadPage: '페이지를 새로고침해 주세요',
      popupToastTabRecPermissionErr: '탭 녹음 권한을 가져오지 못했습니다',
      popupToastTabRecStarted: '탭 녹음을 시작했습니다',
      popupToastTabRecStartErr: '탭 녹음을 시작할 수 없습니다',
      popupToastTabRecStopErr: '녹음 중지에 실패했습니다',
      popupToastTabRecSilent: '저장됨 (무음일 수 있습니다)',
      popupToastJsonSaved: 'JSON을 저장했습니다'
    }
  };

  let currentLang = 'en';

  /**
   * Normalize language code (e.g. 'kr' -> 'ko', 'ja-JP' -> 'ja').
   * @param {string} lang
   * @returns {'auto'|'ja'|'en'|'ko'|null}
   */
  function normalizeLang(lang) {
    if (!lang || typeof lang !== 'string') return null;
    const lower = lang.trim().toLowerCase();
    if (!lower) return null;
    if (lower === 'auto') return 'auto';
    if (lower === 'ja' || lower.startsWith('ja-') || lower.startsWith('ja_')) return 'ja';
    if (lower === 'ko' || lower === 'kr' || lower.startsWith('ko-') || lower.startsWith('ko_')) return 'ko';
    if (lower === 'en' || lower.startsWith('en-') || lower.startsWith('en_')) return 'en';
    return null;
  }

  /**
   * Detect browser UI language, falling back to 'en'.
   * @returns {'ja'|'en'|'ko'}
   */
  function detectBrowserLanguage() {
    let raw = '';
    if (typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getUILanguage === 'function') {
      try {
        raw = chrome.i18n.getUILanguage() || '';
      } catch (_) {}
    }
    if (!raw && typeof navigator !== 'undefined' && navigator.language) {
      raw = navigator.language;
    }
    const norm = normalizeLang(raw);
    if (norm && norm !== 'auto') return norm;
    return 'en';
  }

  /**
   * Resolve effective language from setting ('auto'|'ja'|'en'|'ko') and optional browserLang.
   * @param {string} settingLang
   * @param {string} [browserLang]
   * @returns {'ja'|'en'|'ko'}
   */
  function resolveLanguage(settingLang, browserLang) {
    const normSetting = normalizeLang(settingLang);
    if (normSetting && normSetting !== 'auto') {
      return normSetting;
    }
    if (browserLang) {
      const normBrowser = normalizeLang(browserLang);
      if (normBrowser && normBrowser !== 'auto') return normBrowser;
      return 'en';
    }
    return detectBrowserLanguage();
  }

  function setLanguage(lang) {
    const resolved = resolveLanguage(lang);
    currentLang = resolved;
    return currentLang;
  }

  function getLanguage() {
    return currentLang;
  }

  /**
   * Translate key with optional placeholder interpolation.
   * @param {string} key
   * @param {Record<string, string|number>} [params]
   * @param {string} [langOverride]
   * @returns {string}
   */
  function t(key, params, langOverride) {
    const lang = langOverride ? resolveLanguage(langOverride) : currentLang;
    const dict = MESSAGES[lang] || MESSAGES.en;
    let template = dict[key] !== undefined ? dict[key] : MESSAGES.en[key];
    if (template === undefined) return key;

    if (params && typeof params === 'object') {
      template = template.replace(/\{(\w+)\}/g, (match, name) => {
        return params[name] !== undefined && params[name] !== null ? String(params[name]) : match;
      });
    }
    return template;
  }

  /**
   * Get default AI prompt for a given language.
   * @param {string} [lang]
   * @returns {string}
   */
  function getDefaultAiPrompt(lang) {
    const target = lang ? resolveLanguage(lang) : currentLang;
    return DEFAULT_AI_PROMPTS[target] || DEFAULT_AI_PROMPTS.en;
  }

  /**
   * Check whether a prompt string is empty or matches any built-in default prompt.
   * @param {string} text
   * @returns {boolean}
   */
  function isDefaultAiPrompt(text) {
    if (!text || typeof text !== 'string' || text.trim() === '') return true;
    const trimmed = text.trim();
    return (
      Object.values(DEFAULT_AI_PROMPTS).some((p) => p === trimmed) ||
      LEGACY_DEFAULT_AI_PROMPTS.some((p) => p === trimmed)
    );
  }

  const I18n = {
    SUPPORTED_LANGS,
    LANG_LABELS,
    DEFAULT_AI_PROMPTS,
    MESSAGES,
    normalizeLang,
    detectBrowserLanguage,
    resolveLanguage,
    setLanguage,
    getLanguage,
    t,
    getDefaultAiPrompt,
    isDefaultAiPrompt
  };

  if (typeof root !== 'undefined' && root) {
    root.ChzzkStamp = root.ChzzkStamp || {};
    root.ChzzkStamp.I18n = I18n;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = I18n;
  }
})(typeof window !== 'undefined' ? window : globalThis);
