'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

process.env.LOG_LEVEL = 'error';

const GoogleTranslateProvider = require('./googleTranslate');

test('Google Translate targets European Portuguese for Portuguese (POR) selections', () => {
    const provider = new GoogleTranslateProvider();

    assert.equal(provider.normalizeLanguage('por'), 'pt-PT');
    assert.equal(provider.normalizeLanguage('pt'), 'pt-PT');
    assert.equal(provider.normalizeLanguage('pt-PT'), 'pt-PT');
    assert.equal(provider.normalizeLanguage('Portuguese'), 'pt-PT');
    assert.equal(provider.normalizeLanguage('European Portuguese'), 'pt-PT');
});

test('Google Translate keeps Brazilian Portuguese (POB) variants distinct', () => {
    const provider = new GoogleTranslateProvider();

    assert.equal(provider.normalizeLanguage('pob'), 'pt-BR');
    assert.equal(provider.normalizeLanguage('pt-BR'), 'pt-BR');
    assert.equal(provider.normalizeLanguage('Portuguese (Brazil)'), 'pt-BR');
    assert.equal(provider.normalizeLanguage('Portuguese (Brazilian)'), 'pt-BR');
});
