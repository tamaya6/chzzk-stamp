# ChzzkStamp

[![CodeQL](https://github.com/tamaya6/chzzk-stamp/actions/workflows/github-code-scanning/codeql/badge.svg)](https://github.com/tamaya6/chzzk-stamp/actions/workflows/github-code-scanning/codeql)

A Chrome extension (Manifest V3) for **CHZZK (치지직)** that makes it easy to create timestamp notes and capture short audio clips on both live streams (real-time and DVR time-shift) and VODs.

## Features

- **In-player `♥` button**: Injects a `♥` button into the CHZZK player control bar (automatically hides with the control bar)
  - **Left-click**: Open or close the floating memo panel
  - **Right-click**: Silently stamp the current time without opening the panel (shows a toast notification)
- **Live stream elapsed time**: Automatically calculates live stream elapsed time from CHZZK API `live-detail` `openDate` (KST), with automatic DVR time-shift lag adjustment
- **Lag offset, VOD seek & bulk shift**:
  - Adjust live stream delay on the fly via the toolbar's `Lag Offset (-5s / -1s / 0s / +1s / +5s)`
  - Seek backward/forward on VODs and clips via `Seek (-5s / -1s / +1s / +5s)`
  - Shift all timestamps at once from the footer's `⏱ Shift All` popover (useful when transitioning from live to VOD)
- **1-second fine-tuning & click-to-seek preview**:
  - Adjust the cursor line's timestamp by `Line -1s` / `Line +1s`
  - Switch to the `Preview` tab to see preview-only track numbers (`01`, `02`, ... — not copied to clipboard), double-click any timestamp row's title/note to edit it inline (`Enter` or blur to save, `Esc` to cancel), adjust each line `-1s` / `+1s`, or click any timestamp to seek directly on VODs and clips
- **Setlist header presets (`🎵 Setlist`)**:
  - Save up to 5 custom setlist headers (e.g. `♫SETLIST♫`, one per streamer/VTuber) and prepend the selected header with a blank line to the top of your memo with one click (prevents duplicate insertion)
- **Time format options (`Auto / H:MM:SS / HH:MM:SS`)**:
  - Choose `Auto (MM:SS / H:MM:SS)`, `H:MM:SS (0:05:30)`, or `HH:MM:SS (00:05:30)` in `⚙ Settings`
- **Audio snippet recording → WAV download**:
  - Click `● Rec` (or press `Alt + R`) to record a short clip of the current stream/video, and click again to stop and save a lightweight 16 kHz mono WAV file
  - Includes an in-panel `<audio>` preview bar (`💾 Save again`). If in-page capture produces silence on a stream, use `🎙 Record Tab Audio` (`chrome.tabCapture`) in the extension popup as a fallback
- **Multi-language support (`Auto / 日本語 / English / 한국어`)**:
  - Automatically detects your browser language (`Auto`), or switch manually in the panel's `⚙ Settings` or the popup header
- **Auto-save, confirmation dialogs & history management**:
  - Automatically saves memos per stream/video in `chrome.storage.local` (shows confirmation dialogs before clearing or deleting memos)
  - View, copy, open, delete, or export all saved memos as JSON from the extension popup
- **Fullscreen & viewport safety**:
  - Stays visible in fullscreen mode, prevents player hotkeys (Space, arrow keys, etc.) from firing while typing in the panel, and clamps panel bounds to the viewport when resizing the browser window

## Installation (Chrome)

No build step is required.

1. Download and unzip the latest release from [GitHub Releases](https://github.com/tamaya6/chzzk-stamp/releases) (or clone this repository)
2. Open `chrome://extensions` in Chrome
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** (top left)
5. Select the extracted folder (`chzzk-stamp`)

## Keyboard Shortcuts

- `Alt + S`: Stamp the current elapsed time
- `Alt + R`: Start / stop audio recording and save as WAV
- `Alt + Shift + S`: Toggle the memo panel

You can customize shortcuts at `chrome://extensions/shortcuts`.

## Running Tests

```powershell
node --test tests/core.test.js tests/audio-utils.test.js tests/i18n.test.js tests/security.test.js
```

## Disclaimer

- This is an **unofficial** extension and is not affiliated with, endorsed by, or connected to NAVER or CHZZK.
- Because it interacts with CHZZK's web player DOM and service endpoints, platform updates may affect functionality.
- All rights to recorded audio belong to the respective streamers and copyright holders. Please use recorded clips strictly for personal reference and do not redistribute them, or use them in any way that violates the streamer's or agency's guidelines.

## Acknowledgements

Special thanks to **SukoStamp**, a fantastic timestamp tool for YouTube. The features and workflow of ChzzkStamp were inspired by the great ideas introduced by SukoStamp, and independently implemented for CHZZK with a few adjustments.  
Please note that this is an unofficial project and is not affiliated with SukoStamp.

## License

This project is licensed under the MIT License — see the [LICENSE](./LICENSE) file for details.
