const state = {
    mode: "hr",
    questions: [],
    currentIndex: 0,
    isRecording: false,
    pendingAmbiguity: null
  };
  
  const els = {
    statusBanner: document.getElementById("statusBanner"),
    languageSelect: document.getElementById("languageSelect"),
    voiceOutToggle: document.getElementById("voiceOutToggle"),
    modeButtons: document.querySelectorAll(".mode-btn"),
    questionCounter: document.getElementById("questionCounter"),
    questionText: document.getElementById("questionText"),
    hintBox: document.getElementById("hintBox"),
    repeatBtn: document.getElementById("repeatBtn"),
    hintBtn: document.getElementById("hintBtn"),
    nextBtn: document.getElementById("nextBtn"),
    micBtn: document.getElementById("micBtn"),
    micLabel: document.getElementById("micLabel"),
    sampleVoiceBtn: document.getElementById("sampleVoiceBtn"),
    transcriptInput: document.getElementById("transcriptInput"),
    speechSupportNote: document.getElementById("speechSupportNote"),
    evaluateBtn: document.getElementById("evaluateBtn"),
    ambiguityAlert: document.getElementById("ambiguityAlert"),
    ambiguityText: document.getElementById("ambiguityText"),
    fixAmbiguityBtn: document.getElementById("fixAmbiguityBtn"),
    dismissAmbiguityBtn: document.getElementById("dismissAmbiguityBtn"),
    feedbackCard: document.getElementById("feedbackCard"),
    engineBadge: document.getElementById("engineBadge"),
    clarityScore: document.getElementById("clarityScore"),
    structureScore: document.getElementById("structureScore"),
    confidenceScore: document.getElementById("confidenceScore"),
    spokenFeedbackText: document.getElementById("spokenFeedbackText"),
    tipsList: document.getElementById("tipsList"),
    strongerAnswerText: document.getElementById("strongerAnswerText"),
    roleMatchesSection: document.getElementById("roleMatchesSection"),
    roleMatchesList: document.getElementById("roleMatchesList")
  };
  
  function speakText(text) {
    if (!els.voiceOutToggle.checked || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = 0.98;
    window.speechSynthesis.speak(utterance);
  }
  
  async function checkHealth() {
    try {
      const res = await fetch("/api/health");
      const data = await res.json();
      els.statusBanner.textContent = data.modeMessage;
      if (data.keyConfigured) {
        els.statusBanner.classList.add("live");
      }
    } catch {
      els.statusBanner.textContent = "API key not set — running in built-in Smart Demo Mode";
    }
  }
  
  async function loadQuestions(mode) {
    state.mode = mode;
    state.currentIndex = 0;
    const res = await fetch(`/api/questions/${mode}`);
    const data = await res.json();
    state.questions = data.questions || [];
    renderQuestion(false);
  }
  
  function renderQuestion(autoSpeak = true) {
    const total = state.questions.length;
    const current = state.questions[state.currentIndex];
    if (!current) return;
  
    els.questionCounter.textContent = `Question ${state.currentIndex + 1} of ${total}`;
    els.questionText.textContent = current.question;
    els.hintBox.textContent = `Coach Hint: ${current.hint}`;
    els.hintBox.classList.add("hidden");
    els.ambiguityAlert.classList.add("hidden");
    els.feedbackCard.classList.add("hidden");
    els.transcriptInput.value = "";
  
    if (autoSpeak) {
      speakText(current.question);
    }
  }
  
  function setupSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      els.speechSupportNote.textContent =
        "Browser mic API unavailable here — use 'Simulate Spoken Answer' or type below.";
      els.micBtn.disabled = true;
      return;
    }
  
    els.speechSupportNote.textContent = "Supports Indian English & Hinglish voice input.";
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = true;
    recognition.continuous = false;
  
    recognition.onstart = () => {
      state.isRecording = true;
      els.micBtn.classList.add("recording");
      els.micLabel.textContent = "Listening... Speak Now";
    };
  
    recognition.onresult = (event) => {
      let combined = "";
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      els.transcriptInput.value = combined;
    };
  
    recognition.onerror = () => {
      els.speechSupportNote.textContent =
        "Mic noisy or blocked — you can edit text or use 'Simulate Spoken Answer'.";
    };
  
    recognition.onend = () => {
      state.isRecording = false;
      els.micBtn.classList.remove("recording");
      els.micLabel.textContent = "Tap to Speak Answer";
    };
  
    els.micBtn.addEventListener("click", () => {
      if (state.isRecording) {
        recognition.stop();
      } else {
        window.speechSynthesis?.cancel();
        recognition.start();
      }
    });
  }
  
  async function submitForEvaluation() {
    const transcript = els.transcriptInput.value.trim();
    if (!transcript) {
      alert("Please speak or enter an answer first.");
      return;
    }
  
    const current = state.questions[state.currentIndex];
    els.evaluateBtn.disabled = true;
    els.evaluateBtn.textContent = "Analyzing...";
  
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: state.mode,
          questionIndex: state.currentIndex,
          question: current?.question || "",
          transcript,
          language: els.languageSelect.value
        })
      });
      const data = await res.json();
  
      if (data.ambiguity) {
        state.pendingAmbiguity = data.ambiguity;
        els.ambiguityText.textContent = `Accent / Noise Check: ${data.ambiguity.prompt}`;
        els.ambiguityAlert.classList.remove("hidden");
        speakText(data.ambiguity.prompt);
      } else {
        els.ambiguityAlert.classList.add("hidden");
      }
  
      els.engineBadge.textContent = data.keyConfigured ? "Live Gemini AI" : "Smart Demo Engine";
      els.clarityScore.textContent = data.scores.clarity;
      els.structureScore.textContent = data.scores.structure;
      els.confidenceScore.textContent = data.scores.confidence;
      els.spokenFeedbackText.textContent = data.spokenFeedback;
      els.strongerAnswerText.textContent = data.strongerAnswer;
  
      els.tipsList.innerHTML = "";
      (data.tips || []).forEach((tip) => {
        const li = document.createElement("li");
        li.textContent = tip;
        els.tipsList.appendChild(li);
      });
  
      if (data.roleMatches && data.roleMatches.length) {
        els.roleMatchesList.innerHTML = "";
        data.roleMatches.forEach((item) => {
          const div = document.createElement("div");
          div.className = "role-item";
          div.innerHTML = `<strong>${item.role}</strong> (${item.fit})<br/><span class="muted-note">Next Gap to Close: ${item.gap}</span>`;
          els.roleMatchesList.appendChild(div);
        });
        els.roleMatchesSection.classList.remove("hidden");
      } else {
        els.roleMatchesSection.classList.add("hidden");
      }
  
      els.feedbackCard.classList.remove("hidden");
      if (!data.ambiguity) {
        speakText(data.spokenFeedback);
      }
    } finally {
      els.evaluateBtn.disabled = false;
      els.evaluateBtn.textContent = "Get Spoken Feedback";
    }
  }
  
  els.modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      els.modeButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      loadQuestions(btn.dataset.mode);
    });
  });
  
  els.repeatBtn.addEventListener("click", () => {
    const current = state.questions[state.currentIndex];
    if (current) speakText(current.question);
  });
  
  els.hintBtn.addEventListener("click", () => {
    els.hintBox.classList.toggle("hidden");
  });
  
  els.nextBtn.addEventListener("click", () => {
    state.currentIndex = (state.currentIndex + 1) % state.questions.length;
    renderQuestion(true);
  });
  
  els.sampleVoiceBtn.addEventListener("click", () => {
    const samples = {
      hr: "Maine final year mein ek placement portal project banaya using Node and sequel, and I solved login issues for 150 students before our deadline.",
      technical: "In my project I used doctor containers and REST APIs so that backend deployment was fast and reliable.",
      career: "I am a B.Tech CSE graduate knowing Python, SQL, and basic React, looking for entry-level backend or analyst roles."
    };
    els.transcriptInput.value = samples[state.mode] || samples.hr;
  });
  
  els.fixAmbiguityBtn.addEventListener("click", () => {
    if (!state.pendingAmbiguity) return;
    const regex = new RegExp(state.pendingAmbiguity.heard, "gi");
    els.transcriptInput.value = els.transcriptInput.value.replace(regex, state.pendingAmbiguity.intended);
    els.ambiguityAlert.classList.add("hidden");
    state.pendingAmbiguity = null;
    submitForEvaluation();
  });
  
  els.dismissAmbiguityBtn.addEventListener("click", () => {
    els.ambiguityAlert.classList.add("hidden");
    state.pendingAmbiguity = null;
  });
  
  els.dismissAmbiguityBtn.addEventListener("click", () => {
    els.ambiguityAlert.classList.add("hidden");
    state.pendingAmbiguity = null;
  });
  
  els.evaluateBtn.addEventListener("click", submitForEvaluation);
  
  checkHealth();
  loadQuestions("hr");
  setupSpeechRecognition();