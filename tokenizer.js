const { Tiktoken } = require('js-tiktoken/lite');
const o200k_base = require('js-tiktoken/ranks/o200k_base');

// Tokenizer cache to avoid repeated initialization overhead
const encoders = new Map();

function getEncoder(encoding = 'o200k_base') {
  if (encoders.has(encoding)) return encoders.get(encoding);

  let encoder;
  switch (encoding) {
    case 'o200k_base':
      encoder = new Tiktoken(o200k_base);
      break;
    // Additional encodings can be extended here, such as cl100k_base
    // case 'cl100k_base': encoder = new Tiktoken(require('js-tiktoken/ranks/cl100k_base')); break;
    default:
      throw new Error(`Unsupported encoding: ${encoding}. Supported: o200k_base`);
  }

  encoders.set(encoding, encoder);
  return encoder;
}

function countTokens(text, encoding = 'o200k_base') {
  if (!text || typeof text !== 'string') return 0;
  const encoder = getEncoder(encoding);
  return encoder.encode(text).length;
}

function countWords(text) {
  if (!text) return 0;
  // Simple word counting: split by whitespace
  return text.trim().split(/\s+/).filter(Boolean).length;
}

module.exports = { getEncoder, countTokens, countWords };