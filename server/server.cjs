
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");

dotenv.config({ path: "server/.env" });

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

let ai = null;

try {
  const { GoogleGenAI } = require("@google/genai");

  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });
  }
} catch {
  console.log("Gemini unavailable. Using fallback AI responses.");
}

// =====================================================
// DEMO MATCH
// =====================================================

const match = {
  id: "demo",
  team1: "India",
  team2: "Australia",
  battingTeam: "India",
  runs: 120,
  wickets: 3,
  legalBalls: 72,
  totalOvers: 20,
  status: "LIVE",
  recentBalls: [],

  striker: {
    name: "Virat Kohli",
    runs: 52,
    balls: 35,
    fours: 5,
    sixes: 2
  },

  nonStriker: {
    name: "Rohit Sharma",
    runs: 34,
    balls: 22,
    fours: 3,
    sixes: 1
  },

  bowler: {
    name: "Pat Cummins",
    overs: 3,
    balls: 0,
    runs: 22,
    wickets: 1
  }
};

const batters = [
  "Shubman Gill",
  "Suryakumar Yadav",
  "KL Rahul",
  "Hardik Pandya",
  "Rishabh Pant",
  "Ravindra Jadeja"
];

const bowlers = [
  "Mitchell Starc",
  "Josh Hazlewood",
  "Nathan Lyon",
  "Glenn Maxwell",
  "Mitchell Marsh"
];

const history = [];

// =====================================================
// MATCH HELPER FUNCTIONS
// =====================================================

function getOvers() {
  return `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;
}

function getRunRate() {
  if (!match.legalBalls) return 0;

  return Number(
    ((match.runs / match.legalBalls) * 6).toFixed(2)
  );
}

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function switchStrike() {
  const temp = match.striker;
  match.striker = match.nonStriker;
  match.nonStriker = temp;
}

function addNewBatter() {
  match.striker = {
    name: randomItem(batters),
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0
  };
}

function changeBowler() {
  match.bowler.name = randomItem(bowlers);
  match.bowler.overs = 0;
  match.bowler.balls = 0;
  match.bowler.runs = 0;
  match.bowler.wickets = 0;
}

function getProjectedScore() {
  const oversPlayed = match.legalBalls / 6;

  if (oversPlayed === 0) return 0;

  const currentRate = match.runs / oversPlayed;

  const remainingOvers = Math.max(
    0,
    match.totalOvers - oversPlayed
  );

  const wicketFactor = Math.max(
    0.65,
    1 - match.wickets * 0.035
  );

  return Math.round(
    match.runs + currentRate * remainingOvers * wicketFactor
  );
}

function getPressure() {
  const rr = getRunRate();

  if (match.wickets >= 7 || rr < 5) return "HIGH";
  if (match.wickets >= 4 || rr < 7) return "MEDIUM";

  return "LOW";
}

function getMomentum() {
  const lastBalls = history.slice(-12);

  if (lastBalls.length === 0) return 50;

  let momentum = 50;

  lastBalls.forEach((ball) => {
    if (ball.wicket) {
      momentum -= 12;
    } else if (ball.runs === 6) {
      momentum += 8;
    } else if (ball.runs === 4) {
      momentum += 5;
    } else if (ball.runs >= 1) {
      momentum += ball.runs;
    } else {
      momentum -= 1;
    }
  });

  return Math.max(
    0,
    Math.min(100, Math.round(momentum))
  );
}

function getTurningPoint() {
  const lastBall = history[history.length - 1];

  if (!lastBall) {
    return "Waiting for a match-changing moment.";
  }

  if (lastBall.wicket) {
    return `WICKET! ${lastBall.striker} dismissed. The bowling side gains momentum.`;
  }

  if (lastBall.runs === 6) {
    return `SIX! ${lastBall.striker} shifts the momentum with a powerful hit.`;
  }

  if (lastBall.runs === 4) {
    return `FOUR! ${lastBall.striker} puts pressure on the bowler.`;
  }

  if (match.wickets >= 7) {
    return "The batting side must protect its remaining wickets.";
  }

  return "No major turning point detected in the latest delivery.";
}

function getWinProbability() {
  const rr = getRunRate();
  const wickets = match.wickets;
  const overs = match.legalBalls / 6;

  let probability = 50;

  probability += (rr - 7) * 3.5;
  probability -= wickets * 4;
  probability += Math.min(overs, 10) * 0.5;

  probability = Math.max(
    8,
    Math.min(92, probability)
  );

  return {
    battingTeam: Math.round(probability),
    opponentTeam: Math.round(100 - probability)
  };
}

// =====================================================
// AI MATCH BRAIN
// =====================================================

function getMatchBrain() {
  const oversPlayed = match.legalBalls / 6;

  const remainingOvers = Math.max(
    0,
    match.totalOvers - oversPlayed
  );

  const projectedScore = getProjectedScore();
  const momentum = getMomentum();
  const pressure = getPressure();
  const winProbability = getWinProbability();

  let insight = "";

  if (match.wickets >= 7) {
    insight =
      "The batting side is under severe pressure. Protecting wickets is now the priority.";
  } else if (getRunRate() >= 9) {
    insight =
      "The batting side is scoring quickly. Maintaining this momentum could produce a strong total.";
  } else if (getRunRate() < 5) {
    insight =
      "The scoring rate is slow. Rotating strike and finding boundaries could improve the innings.";
  } else {
    insight =
      "The match is balanced. The next few overs could determine the direction of the innings.";
  }

  const projectedLow = Math.max(
    match.runs,
    projectedScore - 12
  );

  const projectedHigh = projectedScore + 15;

  return {
    battingTeam: match.battingTeam,
    opponentTeam: match.team2,
    score: `${match.runs}/${match.wickets}`,
    overs: getOvers(),
    runRate: getRunRate(),
    wickets: match.wickets,
    remainingOvers: Number(remainingOvers.toFixed(1)),

    projectedScore,
    projectedRange: `${projectedLow}-${projectedHigh}`,

    pressure,
    momentum,

    winProbability,

    turningPoint: getTurningPoint(),
    insight,

    history: history.slice(-12).map((ball, index) => ({
      ball: index + 1,
      runs: ball.runs,
      wicket: ball.wicket,
      momentum: ball.momentum
    })),

    updatedAt: new Date().toISOString()
  };
}

// =====================================================
// MATCH DATA
// =====================================================

function getMatchData() {
  return {
    ...match,
    striker: { ...match.striker },
    nonStriker: { ...match.nonStriker },
    bowler: { ...match.bowler },
    recentBalls: [...match.recentBalls],
    overs: getOvers(),
    runRate: getRunRate(),
    currentRunRate: getRunRate()
  };
}

function emitMatchUpdate(ball = null) {
  io.to("demo").emit("matchUpdate", {
    match: getMatchData(),
    ball,
    matchBrain: getMatchBrain()
  });
}

// =====================================================
// AUTOMATIC BALL SIMULATION
// =====================================================

function simulateBall() {
  if (match.status !== "LIVE") return;

  if (match.legalBalls >= 120 || match.wickets >= 10) {
    match.status = "COMPLETED";
    emitMatchUpdate();
    return;
  }

  const outcome = randomItem([
    0, 0, 1, 1, 2, 2, 3, 4, 4, 6, "W"
  ]);

  const strikerName = match.striker.name;
  const bowlerName = match.bowler.name;

  let runs = 0;
  let wicket = false;
  let result = "DOT BALL";

  match.legalBalls++;
  match.striker.balls++;
  match.bowler.balls++;

  if (outcome === "W") {
    wicket = true;
    result = "WICKET";

    match.wickets++;
    match.bowler.wickets++;

    if (match.wickets < 10) {
      addNewBatter();
    }
  } else {
    runs = outcome;

    match.runs += runs;
    match.striker.runs += runs;
    match.bowler.runs += runs;

    if (runs === 4) {
      match.striker.fours++;
      result = "FOUR";
    } else if (runs === 6) {
      match.striker.sixes++;
      result = "SIX";
    } else if (runs > 0) {
      result = `${runs} RUN${runs === 1 ? "" : "S"}`;
    }

    if (runs % 2 === 1) {
      switchStrike();
    }
  }

  const ball = {
    sequence: match.legalBalls,
    over: getOvers(),
    runs,
    wicket,
    result,
    striker: strikerName,
    bowler: bowlerName,

    commentary: wicket
      ? `${strikerName} is OUT! ${bowlerName} takes the wicket.`
      : runs === 6
      ? `${strikerName} launches it for SIX!`
      : runs === 4
      ? `${strikerName} finds the boundary for FOUR!`
      : runs === 0
      ? `${bowlerName} delivers a dot ball to ${strikerName}.`
      : `${strikerName} takes ${runs} run${runs === 1 ? "" : "s"}.`,

    timestamp: new Date().toISOString()
  };

  history.push({
    ...ball,
    momentum: getMomentum()
  });

  match.recentBalls.push(ball);

  if (match.recentBalls.length > 30) {
    match.recentBalls.shift();
  }

  if (match.bowler.balls >= 6) {
    match.bowler.overs++;
    match.bowler.balls = 0;

    switchStrike();
    changeBowler();
  }

  if (match.legalBalls >= 120 || match.wickets >= 10) {
    match.status = "COMPLETED";
  }

  emitMatchUpdate(ball);
}

// =====================================================
// SOCKET.IO CONNECTION
// =====================================================

io.on("connection", (socket) => {
  console.log("Frontend connected:", socket.id);

  socket.on("joinMatch", (matchId) => {
    socket.join(matchId || "demo");

    socket.emit("matchUpdate", {
      match: getMatchData(),
      ball: null,
      matchBrain: getMatchBrain()
    });
  });

  socket.on("disconnect", () => {
    console.log("Frontend disconnected:", socket.id);
  });
});

// =====================================================
// BASIC API ROUTES
// =====================================================

app.get("/", (req, res) => {
  res.send("Krikbuzz AI Match Brain 2.0 Server Running");
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    websocket: "enabled",
    gemini: ai ? "enabled" : "disabled"
  });
});

app.get("/api/match", (req, res) => {
  res.json(getMatchData());
});

app.get("/api/ai-match-brain", (req, res) => {
  res.json(getMatchBrain());
});

app.get("/api/match-history", (req, res) => {
  res.json(history.slice(-30));
});

// =====================================================
// AI COMMENTARY
// =====================================================

app.post("/api/ai-commentary", async (req, res) => {
  const { ball } = req.body;

  if (!ball) {
    return res.status(400).json({
      error: "Ball information is required"
    });
  }

  const fallback = ball.commentary || ball.result;

  if (!ai) {
    return res.json({ commentary: fallback });
  }

  try {
    const prompt = `
You are an energetic cricket commentator.
Write two short sentences using only the supplied match facts.

Batter: ${ball.striker}
Bowler: ${ball.bowler}
Result: ${ball.result}
Runs: ${ball.runs}
Wicket: ${ball.wicket}

Commentary:
${fallback}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt
    });

    res.json({
      commentary: response.text || fallback
    });
  } catch (error) {
    console.error("Gemini commentary error:", error.message);

    res.json({
      commentary: fallback
    });
  }
});

// =====================================================
// NEXT BALL PREDICTION
// =====================================================

app.get("/api/next-ball", async (req, res) => {
  const fallback =
    "A good-length delivery may target the stumps. The batter could rotate strike or attack a loose ball.";

  if (!ai) {
    return res.json({
      predictedDelivery: "Possible next delivery",
      prediction: fallback
    });
  }

  try {
    const prompt = `
Predict one possible next cricket delivery.
This is a prediction, not a confirmed event.
Keep it under 50 words.

Score: ${match.runs}/${match.wickets}
Overs: ${getOvers()}
Batter: ${match.striker.name}
Bowler: ${match.bowler.name}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt
    });

    res.json({
      predictedDelivery: "Possible next delivery",
      prediction: response.text || fallback
    });
  } catch (error) {
    console.error("Gemini prediction error:", error.message);

    res.json({
      predictedDelivery: "Possible next delivery",
      prediction: fallback
    });
  }
});

// =====================================================
// GEMINI-POWERED MATCH ANALYSIS
// POST /api/ai-analysis
// =====================================================

app.post("/api/ai-analysis", async (req, res) => {
  const matchBrain = getMatchBrain();

  const matchContext = {
    teams: `${match.team1} vs ${match.team2}`,
    battingTeam: match.battingTeam,
    score: `${match.runs}/${match.wickets}`,
    overs: getOvers(),
    totalOvers: match.totalOvers,
    runRate: getRunRate(),
    striker: match.striker,
    nonStriker: match.nonStriker,
    bowler: match.bowler,
    pressure: matchBrain.pressure,
    momentum: matchBrain.momentum,
    projectedScore: matchBrain.projectedScore,
    winProbability: matchBrain.winProbability,
    recentBalls: history.slice(-12),
    matchStatus: match.status
  };

  const fallbackAnalysis = {
    headline: "Current Match Analysis",

    situation: `${match.battingTeam} are ${match.runs}/${match.wickets} after ${getOvers()} overs, scoring at ${getRunRate()} runs per over.`,

    strengths: match.wickets < 5
      ? "The batting side has wickets available to build or accelerate the innings."
      : "The batting side needs to balance scoring with protecting its remaining wickets.",

    risks: match.wickets >= 7
      ? "A few quick wickets could sharply reduce the final total."
      : "A slowdown in scoring or a cluster of wickets could change the match momentum.",

    strategy: getRunRate() < 6
      ? "Rotate strike regularly and look for scoring opportunities without taking unnecessary risks."
      : "Maintain the scoring rate while choosing attacking deliveries carefully.",

    projectedScore: matchBrain.projectedScore,
    pressure: matchBrain.pressure,
    momentum: matchBrain.momentum,
    note: "Fallback analysis based on current match data. Gemini AI is unavailable."
  };

  if (!ai) {
    return res.json({
      source: "fallback",
      analysis: fallbackAnalysis,
      match: matchContext
    });
  }

  try {
    const prompt = `
You are Krikbuzz AI, a cricket match analyst.

Analyze the supplied match data. Use only the facts given.
Do not invent player statistics, match events, or claim this is a real live match.
This is a simulated demo match.
Give concise, clear, useful analysis for a cricket dashboard.
Return valid JSON only, with these keys:
headline, situation, strengths, risks, strategy, projectedScore, pressure, momentum, winProbability, turningPoint.

Match data:
${JSON.stringify(matchContext, null, 2)}

Existing rule-based match insight:
${matchBrain.insight}

Keep each text field to 1-3 sentences.
Projected score must be a number.
Pressure should be LOW, MEDIUM, or HIGH.
Momentum should be a number from 0 to 100.
winProbability should be an object with battingTeam and opponentTeam percentage numbers.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt
    });

    const responseText = response.text || "";

    const cleanText = responseText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    let analysis;

    try {
      analysis = JSON.parse(cleanText);
    } catch {
      analysis = {
        headline: "AI Match Analysis",
        situation: responseText || fallbackAnalysis.situation,
        strengths: fallbackAnalysis.strengths,
        risks: fallbackAnalysis.risks,
        strategy: fallbackAnalysis.strategy,
        projectedScore: matchBrain.projectedScore,
        pressure: matchBrain.pressure,
        momentum: matchBrain.momentum,
        winProbability: matchBrain.winProbability,
        turningPoint: matchBrain.turningPoint
      };
    }

    res.json({
      source: "gemini",
      analysis,
      match: matchContext,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error("Gemini match analysis error:", error.message);

    res.json({
      source: "fallback",
      analysis: fallbackAnalysis,
      match: matchContext,
      error: "Gemini analysis failed. Returning fallback analysis."
    });
  }
});

// =====================================================
// ASK THE MATCH - LOCAL FALLBACK ANSWERS
// =====================================================

function getAskMatchFallback(question) {
  const q = question.toLowerCase();

  const score = `${match.runs}/${match.wickets}`;
  const overs = getOvers();
  const runRate = getRunRate();

  const striker = match.striker;
  const nonStriker = match.nonStriker;
  const bowler = match.bowler;

  if (
    q.includes("current match") ||
    q.includes("match situation") ||
    q.includes("explain the match")
  ) {
    return `India are currently ${score} after ${overs} overs against Australia in this simulated T20 match.

The current run rate is ${runRate} runs per over.

${striker.name} is batting on ${striker.runs} runs from ${striker.balls} balls, while ${nonStriker.name} is on ${nonStriker.runs} runs from ${nonStriker.balls} balls.

${match.wickets <= 4
  ? "India have wickets available and can look to build a strong total."
  : "India need to balance attacking shots with protecting their remaining wickets."}

The next few overs will be important for determining the final score.`;
  }

  if (
    q.includes("run rate") ||
    q.includes("scoring rate")
  ) {
    return `India's current run rate is ${runRate} runs per over.

The team has scored ${match.runs} runs in ${overs} overs.

Run rate is calculated by dividing total runs by overs played.`;
  }

  if (
    q.includes("batter") ||
    q.includes("batsman") ||
    q.includes("striker")
  ) {
    return `The current batters are:

1. ${striker.name}: ${striker.runs} runs from ${striker.balls} balls, with ${striker.fours} fours and ${striker.sixes} sixes.

2. ${nonStriker.name}: ${nonStriker.runs} runs from ${nonStriker.balls} balls, with ${nonStriker.fours} fours and ${nonStriker.sixes} sixes.

The current bowler is ${bowler.name}.`;
  }

  if (
    q.includes("improve") ||
    q.includes("batting team") ||
    q.includes("strategy") ||
    q.includes("what should india")
  ) {
    return `India should focus on rotating the strike and avoiding unnecessary wickets.

${runRate < 6
  ? "The current scoring rate is relatively slow, so finding boundaries and taking singles will be important."
  : "The current scoring rate is healthy. The batters should maintain momentum while choosing the right deliveries to attack."}

The team should also use the remaining wickets carefully.`;
  }

  if (
    q.includes("score") ||
    q.includes("how many runs")
  ) {
    return `India's current score is ${score} in ${overs} overs.

Current run rate: ${runRate}

Current striker: ${striker.name}

Non-striker: ${nonStriker.name}

Remember, this is a simulated demo match.`;
  }

  return `Krikbuzz AI is temporarily operating in backup mode because the Gemini API daily request quota has been reached.

Here is the current simulated match information:

Score: ${score}
Overs: ${overs}
Run rate: ${runRate}
Striker: ${striker.name}
Non-striker: ${nonStriker.name}
Bowler: ${bowler.name}

For detailed cricket knowledge and general questions, Gemini AI will be available again when your API quota resets or additional quota becomes available.`;
}

// =====================================================
// ASK THE MATCH - GEMINI AI CRICKET CHATBOT
// POST /api/ask-match
// =====================================================

app.post("/api/ask-match", async (req, res) => {
  const question = String(req.body?.question || "").trim();

  if (!question) {
    return res.status(400).json({
      error: "Please enter a cricket question."
    });
  }

  if (question.length > 1000) {
    return res.status(400).json({
      error: "Question is too long. Please keep it under 1000 characters."
    });
  }

  const matchContext = {
    teams: `${match.team1} vs ${match.team2}`,
    battingTeam: match.battingTeam,
    score: `${match.runs}/${match.wickets}`,
    overs: getOvers(),
    totalOvers: match.totalOvers,
    runRate: getRunRate(),
    striker: match.striker,
    nonStriker: match.nonStriker,
    bowler: match.bowler,
    recentBalls: history.slice(-12).map((ball) => ({
      runs: ball.runs,
      wicket: ball.wicket,
      result: ball.result,
      commentary: ball.commentary
    })),
    status: match.status
  };

  // Gemini is not configured.
  if (!ai) {
    return res.json({
      answer: getAskMatchFallback(question),
      source: "fallback",
      matchContext,
      generatedAt: new Date().toISOString()
    });
  }

  try {
    const prompt = `
You are Krikbuzz AI, an intelligent and friendly cricket expert.

Answer the user's cricket question clearly and naturally.

You can answer questions about:
- Cricket rules and laws
- Batting, bowling and fielding
- International and domestic cricket
- Cricket formats such as Test, ODI and T20
- Player roles and strategies
- Run rate, strike rate and match calculations
- Match situations and tactical decisions
- The current match data supplied below

IMPORTANT RULES:
1. Answer the user's actual question.
2. Use simple English and explain technical terms when needed.
3. For current-match questions, use only the supplied match data.
4. Never invent live scores, wickets, player statistics or match events.
5. This is a simulated demo match, not a confirmed real-world live match.
6. If the supplied data does not contain the answer, say so clearly.
7. For general cricket questions, answer using your cricket knowledge.
8. Keep answers helpful and well structured.
9. Do not return JSON. Return a normal text answer.

CURRENT MATCH CONTEXT:
${JSON.stringify(matchContext, null, 2)}

USER QUESTION:
${question}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt
    });

    const answer = response.text?.trim();

    if (!answer) {
      throw new Error("Gemini returned an empty answer.");
    }

    return res.json({
      answer,
      source: "gemini",
      matchContext,
      generatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error(
      "Ask the Match Gemini error:",
      error.message
    );

    // Use local backup when Gemini quota is exceeded
    // or Gemini is temporarily unavailable.
    return res.json({
      answer: getAskMatchFallback(question),
      source: "fallback",
      matchContext,
      generatedAt: new Date().toISOString()
    });
  }
});

// =====================================================
// START SERVER
// =====================================================

server.listen(PORT, () => {
  console.log(`Krikbuzz AI server running on http://localhost:${PORT}`);
  console.log("Socket.IO enabled");
});

setInterval(simulateBall, 3000);
