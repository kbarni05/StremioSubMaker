'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { DEFAULT_TRANSLATION_PROMPT } = require('../services/gemini');
const {
  SDH_STRIP_MARKER,
  SDH_STRIP_INSTRUCTION,
  buildEffectiveTranslationPrompt
} = require('./translationPrompt');

const ROOT = path.resolve(__dirname, '..', '..');

test('translation prompt is unchanged when SDH/HI stripping is disabled or absent', () => {
  assert.equal(buildEffectiveTranslationPrompt('Custom prompt', {}), 'Custom prompt');
  assert.equal(buildEffectiveTranslationPrompt('Custom prompt', { stripHearingImpairedTags: false }), 'Custom prompt');
  assert.equal(buildEffectiveTranslationPrompt('Custom prompt', null), 'Custom prompt');
  assert.equal(buildEffectiveTranslationPrompt('Custom prompt', { stripHearingImpairedTags: 'yes' }), 'Custom prompt');
  assert.equal(buildEffectiveTranslationPrompt('', {}), DEFAULT_TRANSLATION_PROMPT);
});

test('SDH/HI stripping appends the cleanup instruction to custom and default prompts', () => {
  const custom = buildEffectiveTranslationPrompt('My custom prompt', { stripHearingImpairedTags: true });
  assert.match(custom, /^My custom prompt\n\n/);
  assert.ok(custom.includes(SDH_STRIP_MARKER));
  assert.ok(custom.includes('[GASPS]'));
  assert.ok(custom.includes('[MUSIC]'));
  assert.ok(custom.includes('spoken dialogue'));

  const builtIn = buildEffectiveTranslationPrompt('', { stripHearingImpairedTags: true });
  assert.ok(builtIn.startsWith(DEFAULT_TRANSLATION_PROMPT));
  assert.ok(builtIn.endsWith(SDH_STRIP_INSTRUCTION));
});

test('SDH/HI stripping is idempotent for an already effective prompt', () => {
  const once = buildEffectiveTranslationPrompt('Prompt', { stripHearingImpairedTags: true });
  const twice = buildEffectiveTranslationPrompt(once, { stripHearingImpairedTags: true });
  assert.equal(twice, once);
  assert.equal(twice.split(SDH_STRIP_MARKER).length - 1, 1);
});

test('SDH/HI stripping setting is wired through the config UI and server defaults', () => {
  const mainHtml = fs.readFileSync(path.join(ROOT, 'public', 'partials', 'main.html'), 'utf8');
  const publicConfig = fs.readFileSync(path.join(ROOT, 'public', 'config.js'), 'utf8');
  const serverConfig = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'config.js'), 'utf8');
  const enFragment = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', 'fragments', 'en-ui.json'), 'utf8')).messages;
  const huFragment = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', 'fragments', 'hu-ui.json'), 'utf8')).messages;

  assert.match(mainHtml, /id="stripHearingImpairedTags"/);
  assert.match(mainHtml, /data-i18n="config\.otherSettings\.stripHearingImpairedTags\.label"/);
  assert.match(publicConfig, /stripHearingImpairedTags:\s*\(function \(\)/);
  assert.match(publicConfig, /getElementById\('stripHearingImpairedTags'\)/);
  assert.match(serverConfig, /stripHearingImpairedTags:\s*false/);
  assert.ok(enFragment['config.otherSettings.stripHearingImpairedTags.label']);
  assert.ok(enFragment['config.otherSettings.stripHearingImpairedTags.description']);
  assert.ok(huFragment['config.otherSettings.stripHearingImpairedTags.label']);
  assert.notEqual(
    huFragment['config.otherSettings.stripHearingImpairedTags.label'],
    enFragment['config.otherSettings.stripHearingImpairedTags.label']
  );
});
