const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

function clampScore(value, fallback = 12, min = 0, max = 25) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function clampIeltsBand(value, fallback = 6.0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const clamped = Math.max(0, Math.min(9, num));
  return Math.round(clamped * 2) / 2;
}

function calcIeltsOverall(bands) {
  const valid = bands.filter((b) => typeof b === 'number' && Number.isFinite(b));
  if (valid.length === 0) return 6.0;
  const avg = valid.reduce((sum, x) => sum + x, 0) / valid.length;
  return Math.round(avg * 2) / 2;
}

function normalizeStringArray(value, fallback = []) {
  if (!Array.isArray(value)) return fallback;
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
}

function normalizeObjectArray(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => item && typeof item === 'object');
}

function normalizeMode(mode) {
  const raw = String(mode || '').toLowerCase().trim();
  if (raw === 'ielts' || raw === 'ielts-speaking' || raw === 'band') {
    return 'ielts';
  }
  return '100-point';
}

function formatVocabularyForPrompt(vocabulary) {
  if (!Array.isArray(vocabulary) || vocabulary.length === 0) {
    return '[]';
  }
  const formatted = vocabulary
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        const term = item.term || item.word || '';
        const def = item.definition || item.meaning || '';
        return term ? (def ? `${term} (${def})` : String(term)) : '';
      }
      return '';
    })
    .filter(Boolean);

  return JSON.stringify(formatted);
}

async function callWithTimeout(promise, timeoutMs, modelName) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const err = new Error(`Gemini request timed out after ${timeoutMs}ms on${modelName}`);
      err.status = 504;
      reject(err);
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timerId);
  }
}

async function generateFeedback({
  question,
  level,
  transcript,
  azureAssessment,
  evaluationMode = '100-point',
  referenceMaterial = {},
}) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Gemini API key is missing');
  }

  if (!transcript || !transcript.trim()) {
    throw new Error('Transcript is empty');
  }

  const mode = normalizeMode(evaluationMode);

  const topic =
    referenceMaterial?.topic || question || 'General speaking practice';
  const description =
    typeof referenceMaterial?.description === 'string'
      ? referenceMaterial.description.trim()
      : '';
  const readingText =
    typeof referenceMaterial?.readingText === 'string'
      ? referenceMaterial.readingText.trim()
      : '';
  const keyFacts = normalizeStringArray(referenceMaterial?.keyFacts);
  const referenceVocabulary = Array.isArray(referenceMaterial?.vocabulary)
    ? referenceMaterial.vocabulary
    : [];

  const hasReferenceMaterial = Boolean(
    description || readingText || keyFacts.length > 0 || referenceVocabulary.length > 0
  );

  const referenceBlock = hasReferenceMaterial
    ? `
REFERENCE STUDY MATERIAL (Evaluate how accurately the speaker covers this material in their own words without reading word-for-word):
- Topic: ${topic}
- Description: ${description || 'Not provided'}
- Reading text: ${readingText || 'Not provided'}
- Key facts: ${JSON.stringify(keyFacts)}
- Key vocabulary: ${formatVocabularyForPrompt(referenceVocabulary)}
`
    : '';

  const modeBlock =
    mode === 'ielts'
      ? `
SCORING MODE: IELTS SPEAKING (Bands 0.0 to 9.0 in 0.5 increments).
Do NOT assign 0-25 scores. Evaluate strictly using the 4 official IELTS Speaking criteria (0.0-9.0, step 0.5) and compute overall_band as their average rounded to the nearest 0.5:
- fluency_and_coherence
- lexical_resource
- grammatical_range_and_accuracy
- pronunciation
`
      : `
SCORING MODE: 100-POINT SCALE (Content 0-25, Grammar 0-25, Vocabulary 0-25).
Do NOT return an "ielts" band object. Score content_score, grammar_score, and vocabulary_score as integers from 0 to 25.
Do not invent numerical fluency scores or pronunciation errors; rely on Azure speech data if provided.
`;

  const jsonSchemaBlock =
    mode === 'ielts'
      ? `
{
  "scale": "ielts",
  "evaluation_mode": "ielts",
  "feedback_summary": "Detailed 3-4 sentence evaluation covering overall clarity, alignment with reference material, strengths, main weaknesses, and target band direction",
  "strengths": ["Specific strength with concrete evidence from the transcript"],
  "improvements": [
    "Detailed actionable recommendation (2-3 sentences) explaining the issue in the student's speech and giving a concrete example of how to fix it"
  ],
  "grammar": [
    {
      "original": "Exact phrase from speech with an error",
      "correction": "Corrected natural phrase",
      "explanation": "Clear explanation of the grammar rule and why this fix improves accuracy"
    }
  ],
  "vocabulary": [
    {
      "original": "Word or phrase used in speech",
      "suggestion": "More accurate or natural alternative",
      "reason": "Why it fits better for the context and level",
      "example": "Short natural example sentence"
    }
  ],
  "improved_example": "1-2 polished sentences expressing the student's core idea smoothly using natural cohesive transitions (e.g., Moreover, In contrast, As a result)",
  "coherence": {
    "observations": ["Detailed observation about structure, logic, transitions
