const express = require("express");
const path = require("path");
const { QUESTION_BANK } = require("./questionBank");
const { evaluateResponse } = require("./evaluator");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/api/health", (req, res) => {
  const keyConfigured = Boolean((process.env.GEMINI_API_KEY || "").trim());
  res.json({
    status: "ok",
    app: "RozgarVaani",
    keyConfigured,
    modeMessage: keyConfigured
      ? "Live AI voice evaluation enabled"
      : "API key not set — running in built-in Smart Demo Mode"
  });
});

app.get("/api/questions/:mode", (req, res) => {
  const mode = req.params.mode in QUESTION_BANK ? req.params.mode : "hr";
  res.json({
    mode,
    questions: QUESTION_BANK[mode]
  });
});

app.post("/api/evaluate", async (req, res) => {
  const { mode = "hr", questionIndex = 0, question = "", transcript = "", language = "english" } = req.body || {};

  if (!transcript || !transcript.trim()) {
    return res.status(400).json({ error: "Please speak or enter an answer first." });
  }

  const result = await evaluateResponse({
    mode,
    questionIndex: Number(questionIndex) || 0,
    question,
    transcript,
    language
  });

  res.json(result);
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`RozgarVaani running on http://localhost:${PORT}`);
});