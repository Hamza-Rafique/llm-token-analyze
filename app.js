// app.js
const express = require('express');
const { countTokens, countWords } = require('./tokenizer');

const app = express();
app.use(express.json({ limit: '1mb' })); 

// ===== Configuration =====
const MAX_INPUT_TOKENS = 8192; 
const DEFAULT_ENCODING = 'o200k_base';

// ===== Logging Tool =====
function logUsage(endpoint, details) {
  console.log(`${new Date().toISOString()} [TokenAnalyzer] ${endpoint}`, JSON.stringify(details));
}

// ===== Part 1: Token Analysis =====
app.post('/api/tokens/analyze', (req, res, next) => {
  try {
    const { text, encoding = DEFAULT_ENCODING } = req.body;

    // Validate empty input
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text is required and must not be empty.' });
    }

    // Count tokens
    let tokenCount;
    try {
      tokenCount = countTokens(text, encoding);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }

    // Enforce maximum token limit
    if (tokenCount > MAX_INPUT_TOKENS) {
      return res.status(400).json({
        error: `Input exceeds maximum token limit of ${MAX_INPUT_TOKENS}.`,
        actualTokenCount: tokenCount
      });
    }

    const characterCount = text.length;
    const wordCount = countWords(text);

    // Logging
    logUsage('/analyze', { characterCount, wordCount, tokenCount, encoding });

    res.json({
      characterCount,
      wordCount,
      tokenCount,
      encoding
    });
  } catch (err) {
    next(err); // Hand off to error handling middleware
  }
});

// ===== Part 2: Cost Estimation =====
app.post('/api/tokens/estimate-cost', (req, res, next) => {
  try {
    const {
      inputTokens,
      outputTokens,
      inputPricePerMillion,
      outputPricePerMillion
    } = req.body;

    // Validate presence and type
    const fields = [
      { name: 'inputTokens', val: inputTokens },
      { name: 'outputTokens', val: outputTokens },
      { name: 'inputPricePerMillion', val: inputPricePerMillion },
      { name: 'outputPricePerMillion', val: outputPricePerMillion }
    ];

    for (const f of fields) {
      if (f.val === undefined || f.val === null) {
        return res.status(400).json({ error: `${f.name} is required.` });
      }
      if (typeof f.val !== 'number' || isNaN(f.val)) {
        return res.status(400).json({ error: `${f.name} must be a valid number.` });
      }
      // Validate negative values
      if (f.val < 0) {
        return res.status(400).json({ error: `${f.name} cannot be negative.` });
      }
    }

    // Cost calculation: (tokens / 1,000,000) * price
    const inputCost = (inputTokens / 1_000_000) * inputPricePerMillion;
    const outputCost = (outputTokens / 1_000_000) * outputPricePerMillion;
    const estimatedCost = inputCost + outputCost;

    // Logging
    logUsage('/estimate-cost', { inputTokens, outputTokens, estimatedCost });

    res.json({ estimatedCost });
  } catch (err) {
    next(err);
  }
});

// ===== Bonus: Comparison Utility (API Form) =====
app.post('/api/tokens/compare', (req, res, next) => {
  try {
    const { systemPrompt, userMessage, conversationHistory } = req.body;

    // Allow fields to be optional, but at least one must be provided
    if (!systemPrompt && !userMessage && !conversationHistory) {
      return res.status(400).json({ error: 'At least one text component is required.' });
    }

    const components = {
      systemPrompt: systemPrompt || '',
      userMessage: userMessage || '',
      conversationHistory: conversationHistory || ''
    };

    const result = {};
    let total = 0;

    for (const [key, text] of Object.entries(components)) {
      if (text.trim().length === 0) {
        result[key] = 0;
        continue;
      }
      const count = countTokens(text);
      result[key] = count;
      total += count;
    }

    // Logging
    logUsage('/compare', { ...result, totalEstimatedTokens: total });

    res.json({
      individual: result,
      totalEstimatedTokens: total,
      note: 'Total is an estimate of text tokens only. Actual API request tokens may include message formatting and overhead.'
    });
  } catch (err) {
    next(err);
  }
});

// ===== Global Error Handling Middleware =====
app.use((err, req, res, next) => {
  console.error(`${new Date().toISOString()} [TokenAnalyzer] Unexpected Error:`, err);
  res.status(500).json({ error: 'An unexpected internal server error occurred.' });
});

// ===== Start Service =====
const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Token Analyzer running on port ${PORT}`);
  });
}

module.exports = app; // Export for testing