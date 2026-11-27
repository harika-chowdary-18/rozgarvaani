const { QUESTION_BANK, AMBIGUOUS_TERMS } = require("./questionBank");

function detectAmbiguity(transcript) {
  const lower = transcript.toLowerCase();
  for (const item of AMBIGUOUS_TERMS) {
    if (lower.includes(item.heard) && !lower.includes(item.intended.toLowerCase())) {
      return item;
    }
  }
  return null;
}

function analyzeLocally({ mode, questionIndex, transcript, language }) {
  const list = QUESTION_BANK[mode] || QUESTION_BANK.hr;
  const currentQ = list[questionIndex % list.length];
  const cleaned = transcript.trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = cleaned.toLowerCase();

  const matchedKeywords = currentQ.keywords.filter((kw) => lower.includes(kw));
  const fillerMatches = lower.match(/\b(um|uh|like|basically|actually|you know)\b/g) || [];
  const hasMetrics = /\b\d+%|\b\d+\s*(users|students|hours|days|projects|ms|seconds|times)\b/i.test(cleaned);

  let clarityScore = Math.min(10, Math.max(4, Math.round(wordCount / 5)));
  if (wordCount < 10) clarityScore = 4;
  if (fillerMatches.length > 3) clarityScore = Math.max(4, clarityScore - 1);

  const structureScore = Math.min(10, 4 + matchedKeywords.length + (hasMetrics ? 2 : 0));
  const confidenceScore = Math.min(10, wordCount >= 18 ? 8 : 6);

  const tips = [];
  if (wordCount < 15) {
    tips.push("Expand your answer to 3–4 clear sentences with a concrete example.");
  }
  if (!hasMetrics) {
    tips.push("Add one specific number (users served, latency reduced, or problems solved) to sound stronger.");
  }
  if (fillerMatches.length > 1) {
    tips.push(`Reduce filler words (${[...new Set(fillerMatches)].join(", ")}) by pausing briefly between points.`);
  }
  if (matchedKeywords.length < 2) {
    tips.push(`Include stronger role keywords such as: ${currentQ.keywords.slice(0, 4).join(", ")}.`);
  }
  if (tips.length === 0) {
    tips.push("Strong, structured response! Ready for follow-up questioning.");
  }

  const roleMatches =
    mode === "career"
      ? [
          {
            role: "Junior Full-Stack / Backend Developer",
            fit: "High Fit",
            gap: "Practice explaining REST API error handling and database indexing out loud."
          },
          {
            role: "Associate Software Engineer (Product / SaaS)",
            fit: "Strong Fit",
            gap: "Structure project stories using Problem -> Architecture -> Measurable Impact."
          },
          {
            role: "Data / SQL Operations Analyst",
            fit: "Good Backup",
            gap: "Brush up on SQL joins, aggregations, and concise business summaries."
          }
        ]
      : null;

  const spokenFeedback =
    language === "hinglish"
      ? `Badhiya try! Aapka clarity score ${clarityScore} out of 10 hai. ${tips[0]} Agla step: sample stronger answer padh kar ek baar phir bolo.`
      : `Good effort! Your clarity score is ${clarityScore} out of 10, and structure is ${structureScore} out of 10. ${tips[0]}`;

  return {
    source: "local-demo-engine",
    scores: {
      clarity: `${clarityScore}/10`,
      structure: `${structureScore}/10`,
      confidence: `${confidenceScore}/10`
    },
    matchedKeywords,
    tips,
    spokenFeedback,
    strongerAnswer: currentQ.sampleAnswer,
    roleMatches
  };
}

async function evaluateResponse(payload) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const ambiguity = detectAmbiguity(payload.transcript || "");
  const localResult = analyzeLocally(payload);

  if (!apiKey) {
    return {
      ...localResult,
      keyConfigured: false,
      ambiguity
    };
  }

  try {
    const prompt = `You are RozgarVaani, an encouraging voice-first interview coach for Indian engineering graduates.
Mode: ${payload.mode}
Question: ${payload.question}
Candidate Answer: ${payload.transcript}
Preferred Style: ${payload.language}
Return concise JSON only with keys: spokenFeedback (max 2 sentences), tip (1 concrete improvement), strongerAnswer (max 3 sentences).`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        })
      }
    );

    if (!response.ok) {
      throw new Error(`Upstream API status ${response.status}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = JSON.parse(rawText);

    return {
      ...localResult,
      source: "gemini-live",
      keyConfigured: true,
      ambiguity,
      spokenFeedback: parsed.spokenFeedback || localResult.spokenFeedback,
      tips: parsed.tip ? [parsed.tip, ...localResult.tips.slice(0, 1)] : localResult.tips,
      strongerAnswer: parsed.strongerAnswer || localResult.strongerAnswer
    };
  } catch (err) {
    return {
      ...localResult,
      source: "local-fallback-after-api-error",
      keyConfigured: true,
      ambiguity
    };
  }
}

module.exports = { evaluateResponse };