'use strict';

const { DEFAULT_TRANSLATION_PROMPT } = require('../services/gemini');

// Prepended marker lets repeated calls stay idempotent when a caller already
// passes the effective prompt into another helper.
const SDH_STRIP_MARKER = 'Hearing-impaired (SDH/HI) cleanup:';

const SDH_STRIP_INSTRUCTION = `${SDH_STRIP_MARKER}
Before translating, remove all hearing-impaired (SDH/HI) subtitle tags and non-dialogue annotations from the text. This includes bracketed or parenthetical sound and scene labels such as [GASPS], [PERSON1], [MUSIC], [PHONE RINGING], [SFX], [laughter] or (sighs), speaker name labels, and musical note symbols. Translate only the actual spoken dialogue. If a subtitle line contains nothing but such annotations, keep the line in place but leave it empty instead of inventing dialogue.`;

/**
 * Return the translation prompt that should actually be sent to the AI.
 * When the user enables SDH/HI tag stripping, the extra instruction is appended
 * to the configured prompt (or to the built-in default when no prompt is set).
 *
 * @param {string|null|undefined} translationPrompt
 * @param {{ stripHearingImpairedTags?: boolean }|null|undefined} config
 * @returns {string}
 */
function buildEffectiveTranslationPrompt(translationPrompt, config) {
  const base = (typeof translationPrompt === 'string' ? translationPrompt.trim() : '')
    || DEFAULT_TRANSLATION_PROMPT;

  if (!config || config.stripHearingImpairedTags !== true) {
    return base;
  }

  if (base.includes(SDH_STRIP_MARKER)) {
    return base;
  }

  return `${base}\n\n${SDH_STRIP_INSTRUCTION}`;
}

module.exports = {
  SDH_STRIP_MARKER,
  SDH_STRIP_INSTRUCTION,
  buildEffectiveTranslationPrompt
};
