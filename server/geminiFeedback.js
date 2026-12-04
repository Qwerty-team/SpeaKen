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

async function callWithTimeout(promise, timeoutMs, modelName) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const err = new Error(`Gemini request timed out after ${timeoutMs}ms on ${modelName}`);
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
}) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Gemini API key is missing');
  }

  if (!transcript || !transcript.trim()) {
    throw new Error('Transcript is empty');
  }

  const mode = normalizeMode(evaluationMode);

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
  "feedback_summary": "Detailed 3-4 sentence evaluation covering overall clarity, strengths, main weaknesses, and target band direction",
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
    "observations": ["Detailed observation about structure, logic, and transitions"],
    "suggestions": ["Practical tip on organizing or connecting ideas more smoothly"]
  },
  "filler_words_notes": "Detailed notes on actual filler words, repetitions, self-corrections, or pauses visible in speech/Azure metrics",
  "transcription_notes": "Separate note on suspected speech-to-text / ASR misrecognitions or garbled transcript words, or 'No notable transcription artifacts detected.'",
  "ielts": {
    "overall_band": 6.0,
    "fluency_and_coherence": { "band": 6.0, "comment": "Detailed comment on flow, cohesion, and speech continuity" },
    "lexical_resource": { "band": 6.0, "comment": "Detailed comment on vocabulary range, precision, and paraphrasing" },
    "grammatical_range_and_accuracy": { "band": 6.0, "comment": "Detailed comment on sentence structures and grammatical control" },
    "pronunciation": { "band": 6.0, "comment": "Detailed comment based on Azure data or explicit note on transcript-only limits" },
    "examiner_tips": ["Concrete tip to reach the next 0.5 band"]
  }
}
`
      : `
{
  "scale": "100-point",
  "evaluation_mode": "100-point",
  "feedback_summary": "Detailed 3-4 sentence evaluation covering overall clarity, strengths, main weaknesses, and next priority",
  "content_score": 0,
  "grammar_score": 0,
  "vocabulary_score": 0,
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
    "observations": ["Detailed observation about structure, logic, and transitions"],
    "suggestions": ["Practical tip on organizing or connecting ideas more smoothly"]
  },
  "filler_words_notes": "Detailed notes on actual filler words, repetitions, self-corrections, or pauses visible in speech/Azure metrics",
  "transcription_notes": "Separate note on suspected speech-to-text / ASR misrecognitions or garbled transcript words, or 'No notable transcription artifacts detected.'"
}
`;

  const prompt = `
You are an experienced English speaking examiner and language coach.
Evaluate the student's spoken response using ONLY the transcript and any provided Azure speech assessment data.

PRACTICE QUESTION:
${question || 'General speaking practice'}

TARGET ENGLISH LEVEL:
${level || 'Intermediate'}

STUDENT TRANSCRIPT:
${transcript}

AZURE SPEECH ASSESSMENT:
${JSON.stringify(azureAssessment || {})}

${modeBlock}

CRITICAL RULES:
1. Detailed, practical recommendations ("improvements"):
   - Write 3 to 4 thorough, specific recommendations rather than short generic hints.
   - Each recommendation should explain what happened in the response, why it matters, and include a brief concrete example or rewrite.
2. Phrase-level grammar fixes ("grammar"):
   - Include ONLY real grammatical or phrasing errors present in the student's speech.
   - Never invent errors and never mark correct or natural spoken sentences as wrong.
   - Each item must include "original", "correction", and a clear "explanation".
   - If there are no actual grammar errors, return [].
3. Vocabulary upgrades ("vocabulary"):
   - Suggest more accurate, natural, or level-appropriate alternatives for words/phrases the student used.
   - Each item must include "original", "suggestion", "reason", and a short "example" sentence.
   - If no vocabulary upgrades are needed, return [].
4. Improved response example ("improved_example"):
   - Provide 1-2 natural, well-connected sentences showing how to express the student's core idea smoothly with cohesive transitions (such as "Moreover", "In contrast", or "As a result") while staying faithful to their idea.
5. Separate speech vs. speech-recognition (ASR / Azure) issues:
   - Keep "filler_words_notes" focused on actual spoken fillers, hesitations, repetitions, or Azure fluency/pause metrics.
   - Put suspected speech-to-text misrecognitions or garbled/unnatural transcript tokens into "transcription_notes" so they are clearly separated from actual speaking mistakes.
6. All feedback must be written in English. Return valid JSON matching the exact schema below:
${jsonSchemaBlock}
`;

  const modelsToTry = Array.from(
    new Set([
      process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      'gemini-3.8-flash',
    ])
  );

  let response;
  let lastError;

  for (const model of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        console.log(`Calling Gemini model: ${model} (attempt ${attempt + 1}/2), mode: ${mode}`);

        response = await callWithTimeout(
          ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
              temperature: 0.25,
            },
          }),
          20000,
          model
        );

        break;
      } catch (error) {
        lastError = error;

        const status = Number(error?.status || error?.code);
        const message = String(error?.message || '').toLowerCase();
        const isTransient =
          [429, 500, 503, 504].includes(status) ||
          message.includes('timeout') ||
          message.includes('unavailable') ||
          message.includes('overloaded');

        if (!isTransient) {
          throw error;
        }

        if (attempt === 1) {
          console.warn(
            `Gemini model ${model} failed after retries (${status || 'timeout'}), trying next fallback if available.`
          );
          break;
        }

        const delay = 1000 + Math.floor(Math.random() * 250);
        console.log(
          `Gemini temporary issue on ${model} (${status || 'timeout'}). Retry 1/1 in ${delay}ms`
        );

        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    if (response) {
      break;
    }
  }

  if (!response || !response.text) {
    throw lastError || new Error('Gemini did not return a response');
  }

  let raw;
  try {
    raw = JSON.parse(response.text);
  } catch (error) {
    throw new Error('Gemini returned invalid JSON');
  }

  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid Gemini response');
  }

  const coherenceObj =
    raw.coherence && typeof raw.coherence === 'object' ? raw.coherence : {};

  const basePayload = {
    scale: mode,
    evaluation_mode: mode,
    feedback_summary:
      typeof raw.feedback_summary === 'string' && raw.feedback_summary.trim()
        ? raw.feedback_summary.trim()
        : 'AI evaluation completed.',
    strengths: normalizeStringArray(raw.strengths),
    improvements: normalizeStringArray(raw.improvements),
    grammar: normalizeObjectArray(raw.grammar),
    vocabulary: normalizeObjectArray(raw.vocabulary),
    improved_example:
      typeof raw.improved_example === 'string' && raw.improved_example.trim()
        ? raw.improved_example.trim()
        : '',
    coherence: {
      observations: normalizeStringArray(coherenceObj.observations),
      suggestions: normalizeStringArray(coherenceObj.suggestions),
    },
    filler_words_notes:
      typeof raw.filler_words_notes === 'string' && raw.filler_words_notes.trim()
        ? raw.filler_words_notes.trim()
        : 'No specific filler word notes provided.',
    transcription_notes:
      typeof raw.transcription_notes === 'string' && raw.transcription_notes.trim()
        ? raw.transcription_notes.trim()
        : 'No notable transcription artifacts detected.',
  };

  if (mode === 'ielts') {
    const ieltsRaw =
      raw.ielts && typeof raw.ielts === 'object' ? raw.ielts : {};

    const fcBand = clampIeltsBand(ieltsRaw.fluency_and_coherence?.band, 6.0);
    const lrBand = clampIeltsBand(ieltsRaw.lexical_resource?.band, 6.0);
    const graBand = clampIeltsBand(ieltsRaw.grammatical_range_and_accuracy?.band, 6.0);
    const pBand = clampIeltsBand(ieltsRaw.pronunciation?.band, 6.0);
    const overallBand =
      typeof ieltsRaw.overall_band === 'number' && Number.isFinite(ieltsRaw.overall_band)
        ? clampIeltsBand(ieltsRaw.overall_band, 6.0)
        : calcIeltsOverall([fcBand, lrBand, graBand, pBand]);

    return {
      ...basePayload,
      overall_band: overallBand,
      fluency_band: fcBand,
      lexical_band: lrBand,
      grammar_band: graBand,
      pronunciation_band: pBand,
      content_score: null,
      grammar_score: null,
      vocabulary_score: null,
      ielts: {
        overall_band: overallBand,
        fluency_and_coherence: {
          band: fcBand,
          comment:
            typeof ieltsRaw.fluency_and_coherence?.comment === 'string'
              ? ieltsRaw.fluency_and_coherence.comment.trim()
              : '',
        },
        lexical_resource: {
          band: lrBand,
          comment:
            typeof ieltsRaw.lexical_resource?.comment === 'string'
              ? ieltsRaw.lexical_resource.comment.trim()
              : '',
        },
        grammatical_range_and_accuracy: {
          band: graBand,
          comment:
            typeof ieltsRaw.grammatical_range_and_accuracy?.comment === 'string'
              ? ieltsRaw.grammatical_range_and_accuracy.comment.trim()
              : '',
        },
        pronunciation: {
          band: pBand,
          comment:
            typeof ieltsRaw.pronunciation?.comment === 'string'
              ? ieltsRaw.pronunciation.comment.trim()
              : '',
        },
        examiner_tips: normalizeStringArray(ieltsRaw.examiner_tips),
      },
    };
  }

  return {
    ...basePayload,
    content_score: clampScore(raw.content_score, 12),
    grammar_score: clampScore(raw.grammar_score, 12),
    vocabulary_score: clampScore(raw.vocabulary_score, 12),
    ielts: null,
  };
}

module.exports = { generateFeedback };
