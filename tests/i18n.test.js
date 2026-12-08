'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I18n = require('../src/i18n.js');

test('normalizeLang and resolveLanguage handle auto, ja, en, ko, kr, and fallback', () => {
  assert.equal(I18n.normalizeLang('ja-JP'), 'ja');
  assert.equal(I18n.normalizeLang('en-US'), 'en');
  assert.equal(I18n.normalizeLang('ko-KR'), 'ko');
  assert.equal(I18n.normalizeLang('kr'), 'ko');
  assert.equal(I18n.normalizeLang('auto'), 'auto');
  assert.equal(I18n.normalizeLang('fr-FR'), null);

  assert.equal(I18n.resolveLanguage('auto', 'ja-JP'), 'ja');
  assert.equal(I18n.resolveLanguage('auto', 'ko-KR'), 'ko');
  assert.equal(I18n.resolveLanguage('auto', 'en-GB'), 'en');
  assert.equal(I18n.resolveLanguage('auto', 'de-DE'), 'en');

  assert.equal(I18n.resolveLanguage('kr', 'ja-JP'), 'ko');
  assert.equal(I18n.resolveLanguage('en', 'ja-JP'), 'en');
  assert.equal(I18n.resolveLanguage('ja', 'ko-KR'), 'ja');
});

test('MESSAGES has identical non-empty keys across ja, en, and ko', () => {
  const enKeys = Object.keys(I18n.MESSAGES.en).sort();
  const jaKeys = Object.keys(I18n.MESSAGES.ja).sort();
  const koKeys = Object.keys(I18n.MESSAGES.ko).sort();

  assert.deepEqual(jaKeys, enKeys);
  assert.deepEqual(koKeys, enKeys);

  for (const lang of I18n.SUPPORTED_LANGS) {
    for (const key of enKeys) {
      const val = I18n.MESSAGES[lang][key];
      assert.equal(typeof val, 'string', `${lang}.${key} should be string`);
      assert.ok(val.trim().length > 0, `${lang}.${key} should not be empty`);
    }
  }
});

test('t() interpolates placeholders across ja, en, and ko', () => {
  assert.equal(
    I18n.t('toastShifted', { count: 3, delta: '+5' }, 'ja'),
    '3行のタイムスタンプを +5s 補正しました'
  );
  assert.equal(
    I18n.t('toastShifted', { count: 3, delta: '+5' }, 'en'),
    'Shifted 3 line(s) by +5s'
  );
  assert.equal(
    I18n.t('toastShifted', { count: 3, delta: '+5' }, 'ko'),
    '3줄의 타임스탬프를 +5s 보정했습니다'
  );
  assert.equal(I18n.t('nonExistentKey', {}, 'en'), 'nonExistentKey');
});

test('getDefaultAiPrompt and isDefaultAiPrompt work for all supported languages', () => {
  const jaPrompt = I18n.getDefaultAiPrompt('ja');
  const enPrompt = I18n.getDefaultAiPrompt('en');
  const koPrompt = I18n.getDefaultAiPrompt('ko');

  assert.ok(jaPrompt.length > 0);
  assert.ok(enPrompt.length > 0);
  assert.ok(koPrompt.length > 0);

  assert.equal(I18n.isDefaultAiPrompt(''), true);
  assert.equal(I18n.isDefaultAiPrompt(jaPrompt), true);
  assert.equal(I18n.isDefaultAiPrompt(enPrompt), true);
  assert.equal(I18n.isDefaultAiPrompt(koPrompt), true);
  assert.equal(
    I18n.isDefaultAiPrompt(
      'この音声で流れている曲名とアーティスト名を教えてください。確信度が低い場合は候補をいくつか挙げてください。'
    ),
    true
  );
  assert.equal(
    I18n.isDefaultAiPrompt(
      'Please identify the song title and artist playing in this audio clip. If you are not sure, please list a few likely candidates.'
    ),
    true
  );
  assert.equal(
    I18n.isDefaultAiPrompt(
      '이 오디오에서 재생 중인 곡 제목과 아티스트를 알려주세요. 확실하지 않다면 가능성이 높은 후보를 몇 가지 알려주세요.'
    ),
    true
  );
  assert.equal(I18n.isDefaultAiPrompt('Custom user prompt'), false);
});

test('Chrome _locales/{ja,en,ko}/messages.json exist and share valid non-empty keys', () => {
  const localesRoot = path.join(__dirname, '..', '_locales');
  const loaded = {};
  for (const lang of ['ja', 'en', 'ko']) {
    const filePath = path.join(localesRoot, lang, 'messages.json');
    assert.ok(fs.existsSync(filePath), `Missing locale file: ${filePath}`);
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    loaded[lang] = parsed;
  }

  const baseKeys = Object.keys(loaded.en).sort();
  assert.deepEqual(Object.keys(loaded.ja).sort(), baseKeys);
  assert.deepEqual(Object.keys(loaded.ko).sort(), baseKeys);

  for (const lang of ['ja', 'en', 'ko']) {
    for (const key of baseKeys) {
      assert.equal(typeof loaded[lang][key].message, 'string');
      assert.ok(loaded[lang][key].message.trim().length > 0);
    }
  }
});
