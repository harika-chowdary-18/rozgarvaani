const QUESTION_BANK = {
    hr: [
      {
        question: "Tell me about a project you built and a challenge you solved.",
        keywords: ["project", "built", "solved", "team", "challenge", "result"],
        sampleAnswer:
          "I built a campus placement tracker for 120 students where tracking interview rounds was manual. I automated status reminders and cut follow-up delays by 40%, resolving a database query bottleneck along the way."
      },
      {
        question: "Why should we hire you for this role?",
        keywords: ["skills", "ownership", "learn", "impact", "problem", "team"],
        sampleAnswer:
          "I combine solid full-stack and SQL fundamentals with fast execution. In my last project, I shipped a working prototype in two weeks and improved API response time by 35%."
      }
    ],
    technical: [
      {
        question: "How do you optimize a slow database query or API endpoint?",
        keywords: ["index", "query", "latency", "cache", "bottleneck", "sql"],
        sampleAnswer:
          "First I profile the slow query or endpoint to find full table scans or N+1 calls. Adding targeted indexes and caching frequent reads reduced response time by 45% in my project."
      },
      {
        question: "Explain how you handle errors and validation in a REST API.",
        keywords: ["status", "validation", "error", "try", "json", "api"],
        sampleAnswer:
          "I validate inputs early, return clear HTTP status codes like 400 or 500 with structured JSON messages, and log unexpected errors without exposing internal stack traces."
      }
    ],
    career: [
      {
        question: "What roles fit your current skills best, and what skill gaps do you want to close?",
        keywords: ["backend", "frontend", "sql", "project", "role", "gap"],
        sampleAnswer:
          "My strongest fit is junior full-stack or backend developer roles because I have built web apps and SQL queries. I want to deepen system design and automated testing before interviews."
      }
    ]
  };
  
  const AMBIGUOUS_TERMS = [
    { heard: "sequel", intended: "SQL" },
    { heard: "doctor", intended: "Docker" }
  ];
  
  
  module.exports = { QUESTION_BANK, AMBIGUOUS_TERMS };