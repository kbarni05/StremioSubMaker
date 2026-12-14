'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

process.env.STORAGE_TYPE = 'filesystem';
process.env.LOG_LEVEL = 'error';
process.env.ENCRYPTION_KEY ||= '33'.repeat(32);

const { getMaxConcurrentTranslationsForConfig } = require('../handlers/subtitles');

const ROOT = path.resolve(__dirname, '..', '..');

test('concurrent translation limit falls back to the existing defaults', () => {
  assert.equal(getMaxConcurrentTranslationsForConfig({}), 3);
  assert.equal(getMaxConcurrentTranslationsForConfig(null), 3);
  assert.equal(getMaxConcurrentTranslationsForConfig({ geminiModel: 'gemma-3-27b-it' }), 2);
  assert.equal(getMaxConcurrentTranslationsForConfig({ maxConcurrentTranslations: 0 }), 3);
  assert.equal(getMaxConcurrentTranslationsForConfig({ maxConcurrentTranslations: 'not-a-number' }), 3);
});

test('configured concurrent translation limit is honoured and clamped to 1-10', () => {
  assert.equal(getMaxConcurrentTranslationsForConfig({ maxConcurrentTranslations: 5 }), 5);
  assert.equal(getMaxConcurrentTranslationsForConfig({ maxConcurrentTranslations: '6' }), 6);
  assert.equal(getMaxConcurrentTranslationsForConfig({ maxConcurrentTranslations: 1 }), 1);
  assert.equal(getMaxConcurrentTranslationsForConfig({ maxConcurrentTranslations: 99 }), 10);
  assert.equal(getMaxConcurrentTranslationsForConfig({ maxConcurrentTranslations: -4 }), 3);
  assert.equal(
    getMaxConcurrentTranslationsForConfig({ geminiModel: 'gemma-3-27b-it', maxConcurrentTranslations: 4 }),
    4
  );
});

test('concurrent translation limit setting is wired through the config UI', () => {
  const mainHtml = fs.readFileSync(path.join(ROOT, 'public', 'partials', 'main.html'), 'utf8');
  const publicConfig = fs.readFileSync(path.join(ROOT, 'public', 'config.js'), 'utf8');
  const serverConfig = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'config.js'), 'utf8');
  const enFragment = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', 'fragments', 'en-ui.json'), 'utf8')).messages;
  const huFragment = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', 'fragments', 'hu-ui.json'), 'utf8')).messages;

  assert.match(mainHtml, /id="maxConcurrentTranslations"/);
  assert.match(mainHtml, /data-i18n="config\.otherSettings\.maxConcurrentTranslations\.label"/);
  assert.match(publicConfig, /maxConcurrentTranslations:\s*\(function \(\)/);
  assert.match(publicConfig, /getElementById\('maxConcurrentTranslations'\)/);
  assert.match(serverConfig, /maxConcurrentTranslations:\s*3/);
  assert.ok(enFragment['config.otherSettings.maxConcurrentTranslations.label']);
  assert.ok(huFragment['config.otherSettings.maxConcurrentTranslations.label']);
  assert.notEqual(
    huFragment['config.otherSettings.maxConcurrentTranslations.label'],
    enFragment['config.otherSettings.maxConcurrentTranslations.label']
  );
});
