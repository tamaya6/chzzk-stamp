'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

function listAllJsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listAllJsFiles(full));
    } else if (entry.name.endsWith('.js')) {
      out.push(full);
    }
  }
  return out;
}

test('extension scripts do not use eval or new Function', () => {
  const files = listAllJsFiles(ROOT).filter((f) => !f.includes(`${path.sep}tests${path.sep}`));
  assert.ok(files.length > 0);
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    assert.equal(/\beval\s*\(/.test(src), false, `Unexpected eval( in ${file}`);
    assert.equal(/\bnew\s+Function\s*\(/.test(src), false, `Unexpected new Function( in ${file}`);
  }
});

test('background.js validates sender identity, removes DOWNLOAD_AUDIO, and validates inputs', () => {
  const bg = fs.readFileSync(path.join(ROOT, 'background.js'), 'utf8');
  assert.equal(bg.includes('DOWNLOAD_AUDIO'), false);
  assert.ok(bg.includes('sender.id !== chrome.runtime.id'));
  assert.ok(bg.includes('isExtensionPageSender(sender)'));
  assert.ok(bg.includes('isValidChannelId'));
  assert.ok(bg.includes('isValidVideoNo'));
  assert.ok(bg.includes('isSafeAudioDataUrl'));
  assert.ok(bg.includes('isSafeAudioFilename'));
  assert.ok(bg.includes('AbortController'));
});

test('offscreen.js validates sender identity and caps recording buffer', () => {
  const off = fs.readFileSync(path.join(ROOT, 'offscreen', 'offscreen.js'), 'utf8');
  assert.ok(off.includes('sender.id !== chrome.runtime.id'));
  assert.ok(off.includes('MAX_RECORDING_BYTES'));
});

test('content.js validates sender identity in onMessage listener', () => {
  const content = fs.readFileSync(path.join(ROOT, 'src', 'content.js'), 'utf8');
  assert.ok(content.includes('sender.id !== chrome.runtime.id'));
});

test('panel.js single-element class selectors match exactly one element in PANEL_HTML', () => {
  const tplSrc = fs.readFileSync(path.join(ROOT, 'src', 'panel-template.js'), 'utf8');
  const htmlMatch = /const PANEL_HTML = `([\s\S]*?)`;/.exec(tplSrc);
  assert.ok(htmlMatch, 'Expected PANEL_HTML in panel-template.js');
  const panelSrc = fs.readFileSync(path.join(ROOT, 'src', 'panel.js'), 'utf8');
  const classAttrs = [...htmlMatch[1].matchAll(/class="([^"]+)"/g)].map((m) =>
    m[1].split(/\s+/)
  );
  const selectors = [...panelSrc.matchAll(/q\('([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(selectors.length > 0);
  for (const sel of selectors) {
    if (!sel.startsWith('.') || sel.includes('[')) continue;
    const cls = sel.slice(1);
    const matches = classAttrs.filter((list) => list.includes(cls));
    assert.equal(matches.length, 1, `Selector ${sel} matched ${matches.length} elements`);
  }
});

test('chzzk-bridge.js uses native PZP player button structure without custom visibility style', () => {
  const bridgeSrc = fs.readFileSync(path.join(ROOT, 'src', 'chzzk-bridge.js'), 'utf8');
  assert.equal(bridgeSrc.includes('chzzk-stamp-pzp-style'), false);
  assert.equal(bridgeSrc.includes('chzzk-stamp-pzp-hidden'), false);
  assert.ok(bridgeSrc.includes('pzp-pc__setting-button pzp-button pzp-pc-ui-button'));
  assert.ok(bridgeSrc.includes('pzp-button__tooltip'));
  assert.ok(bridgeSrc.includes('pzp-ui-icon'));
  assert.ok(bridgeSrc.includes("svg.setAttribute('fill', color)"));
  assert.ok(bridgeSrc.includes('!rightBar.contains(btn)'));
  assert.ok(bridgeSrc.includes('anchor.before(btn)'));
});
