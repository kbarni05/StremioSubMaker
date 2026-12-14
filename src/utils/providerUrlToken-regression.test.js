'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

process.env.STORAGE_TYPE = 'filesystem';
process.env.LOG_LEVEL = 'error';
process.env.ENCRYPTION_KEY ||= '22'.repeat(32);

const { getEncryptionKey } = require('./encryption');
const { encodeProviderUrl, decodeProviderUrl } = require('./providerUrlToken');

test('OpenSubtitles V3 provider URL IDs stay identical across list rebuilds', () => {
    const url = 'https://dl.opensubtitles.com/download/abc123/Movie.2021.srt';
    const first = encodeProviderUrl('v3_', url);
    const second = encodeProviderUrl('v3_', url);

    assert.equal(first, second);
    assert.match(first, /^v3_e1_[A-Za-z0-9_-]+$/);
    assert.equal(decodeProviderUrl(first, 'v3_'), url);
});

test('stable provider URL IDs remain bound to provider and URL', () => {
    const movie = encodeProviderUrl('v3_', 'https://dl.opensubtitles.com/download/movie.srt');
    const episode = encodeProviderUrl('v3_', 'https://dl.opensubtitles.com/download/episode.srt');
    const wyzie = encodeProviderUrl('wyzie_', 'https://dl.opensubtitles.com/download/movie.srt');

    assert.notEqual(movie, episode);
    assert.notEqual(movie.replace(/^v3_/, ''), wyzie.replace(/^wyzie_/, ''));
    assert.throws(
        () => decodeProviderUrl(movie.replace(/^v3_/, 'wyzie_'), 'wyzie_'),
        error => error?.code === 'EINVALID_PROVIDER_URL_TOKEN'
    );
});

test('tokens sealed with the previous random-IV scheme still decode', () => {
    const prefix = 'v3_';
    const url = 'https://dl.opensubtitles.com/download/legacy.srt';
    const plaintext = Buffer.from(url, 'utf8');
    const context = 'SubMaker provider URL:v3:v1';
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
    cipher.setAAD(Buffer.from(context, 'utf8'), { plaintextLength: plaintext.length });
    const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const payload = Buffer.concat([Buffer.from([1]), iv, cipher.getAuthTag(), ciphertext]);
    const legacyToken = `${prefix}e1_${payload.toString('base64url')}`;

    assert.equal(decodeProviderUrl(legacyToken, prefix), url);
});
