# ChzzkStamp

A Chrome extension (Manifest V3) for **CHZZK (치지직)** that makes it easy to create timestamp notes and capture short audio clips on both live streams (real-time and DVR time-shift) and VODs.

## Features

- **In-player `♥` button**: Injects a `♥` button into the CHZZK player control bar (automatically hides with the control bar)
  - **Left-click**: Open or close the floating memo panel
  - **Right-click**: Silently stamp the current time without opening the panel (shows a toast notification)
- **Live stream elapsed time**: Automatically calculates live stream elapsed time from CHZZK API `live-detail` `openDate` (KST), with automatic DVR time-shift lag adjustment
- **Lag offset & bulk shift**:
  - Adjust live stream delay on the fly via the toolbar's `Lag Offset (-5s / -1s / 0s / +1s / +5s)`
  - Shift all timestamps at once from the footer's `⏱ Shift All` popover (useful when transitioning from live to VOD)
- **1-second fine-tuning & click-to-seek preview**:
  - Adjust the cursor line's timestamp by `Line -1s` / `Line +1s`
  - Switch to the `Preview` tab to click any timestamp and seek directly to that position on VODs and clips
- **Audio recording → WAV download & AI prompt auto-copy**:
  - Click `● Rec` (or press `Alt + R`) to start recording, and click again to stop and save a lightweight 16 kHz mono WAV file
  - Automatically copies an AI question prompt to your clipboard when recording stops, so you can paste (`Ctrl+V`) into an AI chat (e.g. Gemini or ChatGPT) and drag-and-drop the saved WAV file to identify songs
  - Includes an in-panel `<audio>` preview bar (`💾 Save again` / `📋 Prompt`). If in-page capture produces silence on a stream, use `🎙 Record Tab Audio` (`chrome.tabCapture`) in the extension popup as a fallback
- **Multi-language support (`Auto / 日本語 / English / 한국어`)**:
  - Automatically detects your browser language (`Auto`), or switch manually in the panel's `⚙ Settings` or the popup header
  - Default AI prompts automatically follow the selected language (custom-edited prompts are preserved)
- **Auto-save & history management**:
  - Automatically saves memos per stream/video in `chrome.storage.local`
  - View, copy, open, delete, or export all saved memos as JSON from the extension popup
- **Fullscreen & viewport safety**:
  - Stays visible in fullscreen mode, prevents player hotkeys (Space, arrow keys, etc.) from firing while typing in the panel, and clamps panel bounds to the viewport when resizing the browser window

## Installation (Chrome)

No build step is required.

1. Open `chrome://extensions` in Chrome
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** (top left)
4. Select the root directory of this repository (`chzzk-stamp`)

## Keyboard Shortcuts

- `Alt + S`: Stamp the current elapsed time
- `Alt + R`: Start / stop audio recording (saves WAV and copies AI prompt on stop)
- `Alt + Shift + S`: Toggle the memo panel

You can customize shortcuts at `chrome://extensions/shortcuts`.

## Running Tests

```powershell
node --test tests/core.test.js tests/audio-utils.test.js tests/i18n.test.js tests/security.test.js
```

## Disclaimer

- This is an **unofficial** extension and is not affiliated with, endorsed by, or connected to NAVER or CHZZK.
- Because it interacts with CHZZK's web player DOM and service endpoints, platform updates may affect functionality.
- All rights to recorded audio belong to the respective streamers and copyright holders. Please use audio clips strictly for personal reference (such as song identification) and do not redistribute them.

## Acknowledgements

Special thanks to **SukoStamp**, a fantastic timestamp tool for YouTube. The features and workflow of ChzzkStamp were inspired by the great ideas introduced by SukoStamp, and independently implemented for CHZZK with a few adjustments.  
Please note that this is an unofficial project and is not affiliated with SukoStamp.

## License

This project is licensed under the MIT License — see the [LICENSE](./LICENSE) file for details.
