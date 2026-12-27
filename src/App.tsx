import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { io } from "socket.io-client";
import {
  Activity,
  BarChart3,
  Bell,
  CircleHelp,
  Home,
  MessageSquare,
  RefreshCw,
  Sparkles,
  Trophy,
  Wifi,
  Zap,
  UserRound,
  Target,
  TrendingUp,
  ShieldAlert,
} from "lucide-react";

import CommentarySection from "./CommentarySection";
import "./App.css";

type Page =
  | "Match Centre"
  | "Live Match"
  | "Live Commentary"
  | "AI Match Brain"
  | "Predictions"
  | "Fan Chat"
  | "Analytics"
  | "Player Comparison"
  | "Ask the Match";

type Player = {
  name: string;
  runs?: number;
  balls?: number;
  fours?: number;
  sixes?: number;
};

type Ball = {
  sequence?: number;
  over?: string;
  runs?: number;
  wicket?: boolean;
  result?: string;
  commentary?: string;
  timestamp?: string;
  striker?: string;
  bowler?: string;
  momentum?: number;
};

type Match = {
  id: string;
  team1: string;
  team2: string;
  battingTeam: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  totalOvers: number;
  status: string;
  overs: string;
  currentRunRate: number;
  recentBalls: Ball[];
  striker: Player;
  nonStriker: Player;
  bowler: Player & {
    overs: number;
    balls: number;
    runs: number;
    wickets: number;
  };
};

type AIAnalysis = {
  headline?: string;
  situation?: string;
  strengths?: string;
  risks?: string;
  strategy?: string;
  projectedScore?: number;
  pressure?: string;
  momentum?: number;
  winProbability?: {
    battingTeam?: number;
    opponentTeam?: number;
  };
  turningPoint?: string;
  note?: string;
};

type MatchHistoryBall = Ball & {
  sequence?: number;
  momentum?: number;
  runs?: number;
  wicket?: boolean;
  over?: string;
};

type MatchBrain = {
  currentScore?: string;
  score?: string;
  overs?: string;
  runRate?: number;
  currentRunRate?: number;
  projectedScore?: number;
  projectedRange?: string;
  pressure?: string;
  momentum?: number;
  winProbability?: number;
  turningPoint?: string;
  insight?: string;
};

type AskMatchMessage = {
  id: number;
  role: "user" | "assistant";
  text: string;
  time: string;
};

const API_URL = "https://krikbuzz-ai-qcwm.onrender.com/api/match";
const BACKEND_URL = "https://krikbuzz-ai-qcwm.onrender.com";

function formatOver(value?: string) {
  if (!value) return "--";
  return value.includes(".") ? value : `${value}.0`;
}

function getPressureColor(pressure?: string) {
  const value = (pressure || "").toUpperCase();

  if (value.includes("HIGH")) return "#ff6262";
  if (value.includes("MEDIUM")) return "#f6b94a";
  return "#43e8a3";
}

function getStrikeRate(player?: Player) {
  if (!player?.balls) return "0.00";

  return (
    ((player.runs || 0) / player.balls) *
    100
  ).toFixed(2);
}

function getEconomy(bowler?: Match["bowler"]) {
  if (!bowler) return "0.00";

  const totalBalls =
    (bowler.overs || 0) * 6 + (bowler.balls || 0);

  if (totalBalls === 0) return "0.00";

  return (
    (bowler.runs / totalBalls) *
    6
  ).toFixed(2);
}

function AnalyticsLineChart({
  title,
  subtitle,
  values,
  labels,
  lineColor,
  emptyText,
}: {
  title: string;
  subtitle: string;
  values: number[];
  labels: string[];
  lineColor: string;
  emptyText: string;
}) {
  const width = 700;
  const height = 220;
  const left = 38;
  const right = 16;
  const top = 18;
  const bottom = 32;

  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;

  const validValues = values.length ? values : [0];

  const maxValue = Math.max(...validValues, 10);
  const minValue = Math.min(...validValues, 0);
  const range = Math.max(maxValue - minValue, 10);

  const points = validValues.map((value, index) => {
    const x =
      left +
      (validValues.length === 1
        ? chartWidth / 2
        : (index / (validValues.length - 1)) * chartWidth);

    const y =
      top +
      chartHeight -
      ((value - minValue) / range) * chartHeight;

    return { x, y, value };
  });

  const linePath = points
    .map((point, index) =>
      `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    )
    .join(" ");

  const areaPath =
    `${linePath} L ${points[points.length - 1].x} ${top + chartHeight}` +
    ` L ${points[0].x} ${top + chartHeight} Z`;

  return (
    <div className="analytics-panel">
      <div className="analytics-panel-heading">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <BarChart3 size={21} />
      </div>

      {values.length === 0 ? (
        <div className="analytics-empty">{emptyText}</div>
      ) : (
        <>
          <div className="analytics-chart-wrap">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="analytics-chart"
              role="img"
              aria-label={title}
            >
              {[0, 1, 2, 3].map((line) => {
                const y = top + (chartHeight / 3) * line;

                return (
                  <line
                    key={line}
                    x1={left}
                    y1={y}
                    x2={width - right}
                    y2={y}
                    stroke="rgba(255,255,255,0.09)"
                    strokeDasharray="5 5"
                  />
                );
              })}

              <path
                d={areaPath}
                fill={lineColor}
                opacity="0.10"
              />

              <path
                d={linePath}
                fill="none"
                stroke={lineColor}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {points.map((point, index) => (
                <circle
                  key={index}
                  cx={point.x}
                  cy={point.y}
                  r="4"
                  fill={lineColor}
                  stroke="#111c2d"
                  strokeWidth="2"
                />
              ))}

              {labels.length > 0 &&
                points.map((point, index) => {
                  const showLabel =
                    index === 0 ||
                    index === points.length - 1 ||
                    index %
                      Math.max(1, Math.floor(points.length / 5)) ===
                      0;

                  return showLabel ? (
                    <text
                      key={`label-${index}`}
                      x={point.x}
                      y={height - 8}
                      textAnchor="middle"
                      fill="#8e9bb0"
                      fontSize="10"
                    >
                      {labels[index] || ""}
                    </text>
                  ) : null;
                })}
            </svg>
          </div>

          <div className="analytics-chart-footer">
            <span>Latest: {values[values.length - 1]}</span>
            <span>Deliveries tracked: {values.length}</span>
          </div>
        </>
      )}
    </div>
  );
}

function AnalyticsInfoCard({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="analytics-panel">
      <div className="analytics-panel-heading">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        {icon}
      </div>
      {children}
    </div>
  );
}

/* =====================================================
   FULL STADIUM CRICKET SIMULATION
===================================================== */

type LiveCricketSimulationProps = {
  match: Match | null;
  latestBall?: Ball;
};

function LiveCricketSimulation({
  match,
  latestBall,
}: LiveCricketSimulationProps) {
  // FIX: use player names, not complete player objects.
  const battingTeam = match?.battingTeam || "INDIA";
  const striker = match?.striker?.name || "Batsman 1";
  const nonStriker = match?.nonStriker?.name || "Batsman 2";
  const bowler = match?.bowler?.name || "Bowler";

  const fielders = [
    { name: "Slip", x: 410, y: 220 },
    { name: "Gully", x: 320, y: 270 },
    { name: "Point", x: 235, y: 350 },
    { name: "Cover", x: 350, y: 440 },
    { name: "Mid-off", x: 500, y: 475 },
    { name: "Mid-on", x: 650, y: 440 },
    { name: "Square Leg", x: 765, y: 350 },
    { name: "Fine Leg", x: 670, y: 225 },
    { name: "Deep", x: 500, y: 125 },
  ];

  const crowd = Array.from({ length: 150 }, (_, i) => ({
    x: 85 + ((i * 67) % 830),
    y: 25 + ((i * 31) % 105),
    r: 1.5 + (i % 3) * 0.5,
  }));

  const Player = ({
    x,
    y,
    name,
    role,
    color = "#e8edf5",
    keeper = false,
  }: {
    x: number;
    y: number;
    name: string;
    role: string;
    color?: string;
    keeper?: boolean;
  }) => (
    <g className={`stadium-player ${keeper ? "keeper-player" : ""}`}>
      <ellipse
        cx={x}
        cy={y + 21}
        rx="13"
        ry="4"
        fill="#063b22"
        opacity=".55"
      />

      <circle
        cx={x}
        cy={y - 17}
        r="7"
        fill="#e5b48d"
        stroke="#6b4936"
        strokeWidth="1"
      />

      <path
        d={`M ${x - 9} ${y - 9} Q ${x} ${y - 14} ${x + 9} ${y - 9} L ${x + 7} ${y + 8} L ${x - 7} ${y + 8} Z`}
        fill={color}
        stroke="#ffffff"
        strokeWidth="1"
      />

      <path
        d={`M ${x - 5} ${y + 8} L ${x - 8} ${y + 20} M ${x + 5} ${y + 8} L ${x + 8} ${y + 20}`}
        stroke="#e5b48d"
        strokeWidth="4"
        strokeLinecap="round"
      />

      <path
        d={`M ${x - 8} ${y - 5} L ${x - 15} ${y + 4} M ${x + 8} ${y - 5} L ${x + 15} ${y + 3}`}
        stroke="#e5b48d"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      <text
        x={x}
        y={y + 34}
        textAnchor="middle"
        fill="white"
        fontSize="10"
        fontWeight="700"
        stroke="#123d28"
        strokeWidth="2.5"
        paintOrder="stroke"
      >
        {role}
      </text>

      <title>{name} - {role}</title>
    </g>
  );

  return (
    <section className="full-stadium-section">
      <div className="stadium-topbar">
        <div>
          <span className="stadium-live-dot"></span>
          <span className="stadium-live-text">LIVE STADIUM VIEW</span>
          <h2>Cricket Match Arena</h2>
          <p>Full ground view • Players • Umpires • Live action</p>
        </div>

        <div className="stadium-top-score">
          <span>{battingTeam}</span>
          <strong>
            {match?.runs ?? 0}/{match?.wickets ?? 0}
          </strong>
          <small>{match?.overs ?? "0.0"} Overs</small>
        </div>
      </div>

      <div className="stadium-screen">
        <svg
          className="stadium-svg"
          viewBox="0 0 1000 620"
          role="img"
          aria-label="Animated cricket stadium with players, umpires, pitch and audience"
        >
          <defs>
            <radialGradient id="stadiumGrass">
              <stop offset="0%" stopColor="#4eaa58" />
              <stop offset="70%" stopColor="#218746" />
              <stop offset="100%" stopColor="#105a36" />
            </radialGradient>

            <linearGradient
              id="stadiumStand"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor="#28364d" />
              <stop offset="100%" stopColor="#101827" />
            </linearGradient>

            <linearGradient
              id="stadiumPitch"
              x1="0"
              y1="0"
              x2="1"
              y2="0"
            >
              <stop offset="0%" stopColor="#b98b57" />
              <stop offset="50%" stopColor="#e1bd86" />
              <stop offset="100%" stopColor="#b98b57" />
            </linearGradient>

            <clipPath id="stadiumFieldClip">
              <ellipse cx="500" cy="340" rx="420" ry="245" />
            </clipPath>
          </defs>

          {/* Stadium background */}
          <rect width="1000" height="620" fill="#080f1d" />

          {/* Stadium stands */}
          <path
            d="M35 155 Q500 -70 965 155 L965 240 Q500 40 35 240 Z"
            fill="url(#stadiumStand)"
            stroke="#64748b"
            strokeWidth="3"
          />

          <path
            d="M55 165 Q500 0 945 165"
            fill="none"
            stroke="#64748b"
            strokeWidth="9"
          />

          <path
            d="M65 190 Q500 35 935 190"
            fill="none"
            stroke="#475569"
            strokeWidth="4"
          />

          {/* Stadium audience */}
          {crowd.map((person, i) => (
            <circle
              key={i}
              cx={person.x}
              cy={person.y}
              r={person.r}
              fill={[
                "#f8fafc",
                "#facc15",
                "#fb7185",
                "#38bdf8",
                "#a78bfa",
              ][i % 5]}
              opacity=".9"
            />
          ))}

          {/* Floodlights */}
          {[65, 935].map((x) => (
            <g key={x}>
              <path
                d={`M${x} 35 L${x} 190`}
                stroke="#94a3b8"
                strokeWidth="5"
              />

              <rect
                x={x - 28}
                y="20"
                width="56"
                height="19"
                rx="5"
                fill="#dbeafe"
              />

              {Array.from({ length: 6 }, (_, i) => (
                <circle
                  key={i}
                  cx={x - 20 + i * 8}
                  cy="29"
                  r="3"
                  fill="#fff7c2"
                />
              ))}
            </g>
          ))}

          {/* Main playing field */}
          <ellipse
            cx="500"
            cy="340"
            rx="435"
            ry="260"
            fill="url(#stadiumGrass)"
            stroke="#d5f5d8"
            strokeWidth="5"
          />

          <ellipse
            cx="500"
            cy="340"
            rx="420"
            ry="245"
            fill="none"
            stroke="#c6f6d5"
            strokeWidth="2"
            strokeDasharray="8 5"
          />

          {/* Grass mowing strips */}
          <g clipPath="url(#stadiumFieldClip)" opacity=".15">
            {Array.from({ length: 12 }, (_, i) => (
              <rect
                key={i}
                x={80 + i * 72}
                y="90"
                width="36"
                height="500"
                fill="#d1fae5"
              />
            ))}
          </g>

          {/* Inner circle */}
          <ellipse
            cx="500"
            cy="340"
            rx="230"
            ry="150"
            fill="none"
            stroke="#d8f5d8"
            strokeWidth="2"
            strokeDasharray="7 6"
          />

          {/* Boundary rope */}
          <ellipse
            cx="500"
            cy="340"
            rx="405"
            ry="230"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4"
            strokeDasharray="3 5"
          />

          {/* Pitch */}
          <rect
            x="450"
            y="205"
            width="100"
            height="270"
            rx="4"
            fill="url(#stadiumPitch)"
            stroke="#f5d6a4"
            strokeWidth="2"
          />

          <path
            d="M450 340 H550"
            stroke="#a77a4a"
            strokeWidth="1"
            opacity=".5"
          />

          {/* Crease lines */}
          <g stroke="white" strokeWidth="3">
            <path d="M425 245 H575" />
            <path d="M425 435 H575" />
            <path d="M450 235 V255 M550 235 V255" />
            <path d="M450 425 V445 M550 425 V445" />
          </g>

          {/* Stumps */}
          {[260, 420].map((y) => (
            <g key={y}>
              <path
                d={`M490 ${y} V${y - 23} M500 ${y} V${y - 23} M510 ${y} V${y - 23}`}
                stroke="#fff5d7"
                strokeWidth="4"
                strokeLinecap="round"
              />

              <path
                d={`M487 ${y - 24} H513`}
                stroke="#fef3c7"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>
          ))}

          {/* Bowler */}
          <Player
            x={500}
            y={165}
            name={bowler}
            role="BOWLER"
            color="#f97316"
          />

          {/* Striker */}
          <g className="batsman-action">
            <Player
              x={500}
              y={390}
              name={striker}
              role="STRIKER"
              color="#e5e7eb"
            />

            <path
              d="M520 382 L541 348"
              stroke="#d9ad70"
              strokeWidth="7"
              strokeLinecap="round"
            />

            <path
              d="M520 382 L517 387"
              stroke="#604329"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>

          {/* Non-striker */}
          <Player
            x={500}
            y={285}
            name={nonStriker}
            role="NON-STRIKER"
            color="#e5e7eb"
          />

          {/* Wicketkeeper */}
          <Player
            x={500}
            y={225}
            name="Wicketkeeper"
            role="KEEPER"
            color="#f97316"
            keeper
          />

          {/* Fielding team */}
          {fielders.map((f, i) => (
            <Player
              key={f.name}
              x={f.x}
              y={f.y}
              name={`Fielder ${i + 1}`}
              role={f.name.toUpperCase()}
              color="#f97316"
            />
          ))}

          {/* Umpires */}
          <Player
            x={570}
            y={390}
            name="On-field Umpire"
            role="UMPIRE"
            color="#111827"
          />

          <Player
            x={570}
            y={280}
            name="Square-leg Umpire"
            role="UMPIRE"
            color="#111827"
          />

          {/* Animated cricket ball */}
          <g className="stadium-ball-flight">
            <circle
              r="8"
              fill="#e11d48"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <path
              d="M-3 -5 L3 5"
              stroke="white"
              strokeWidth="1.5"
            />
          </g>

          {/* Boundary labels */}
          <g fill="white" fontSize="12" fontWeight="800">
            <text x="500" y="95" textAnchor="middle">
              BOUNDARY
            </text>
            <text x="500" y="590" textAnchor="middle">
              BOUNDARY ROPE
            </text>
          </g>

          {/* Camera overlay */}
          <rect
            x="20"
            y="20"
            width="150"
            height="28"
            rx="7"
            fill="#020617"
            opacity=".8"
          />

          <circle cx="37" cy="34" r="5" fill="#ef4444" />

          <text
            x="50"
            y="38"
            fill="white"
            fontSize="11"
            fontWeight="800"
          >
            LIVE CAMERA 01
          </text>
        </svg>

        <div className="stadium-camera-caption">
          <span>FULL STADIUM CAMERA</span>
          <span>FIELD VIEW</span>
        </div>
      </div>

      {/* Live player information */}
      <div className="stadium-bottom-info">
        <div className="stadium-info-card">
          <span>BATSMAN</span>
          <strong>{striker}</strong>
          <small>On strike</small>
        </div>

        <div className="stadium-info-card">
          <span>NON-STRIKER</span>
          <strong>{nonStriker}</strong>
          <small>At non-striker end</small>
        </div>

        <div className="stadium-info-card">
          <span>BOWLER</span>
          <strong>{bowler}</strong>
          <small>Bowling end</small>
        </div>

        <div className="stadium-info-card">
          <span>LAST DELIVERY</span>
          <strong>
            {latestBall?.result || `${latestBall?.runs ?? 0} runs`}
          </strong>
          <small>
            {latestBall?.commentary || "Waiting for next ball"}
          </small>
        </div>
      </div>
    </section>
  );
}

/* =====================================================
   MAIN APP
===================================================== */

function App() {
  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePage, setActivePage] =
    useState<Page>("Match Centre");
    // FAN CHAT STATE
const [fanChatName, setFanChatName] = useState("Cricket Fan");
const [fanChatDraft, setFanChatDraft] = useState("");

type FanChatMessage = {
  id: number;
  name: string;
  avatar: string;
  text: string;
  time: string;
};

const [fanChatMessages, setFanChatMessages] = useState<FanChatMessage[]>([
  {
    id: 1,
    name: "Rahul",
    avatar: "🏏",
    text: "What a brilliant match!",
    time: "Now",
  },
  {
    id: 2,
    name: "Cricket Lover",
    avatar: "🔥",
    text: "Waiting for a big six!",
    time: "Now",
  },
]);

const fanChatRef = useRef<HTMLElement | null>(null);

  // ASK THE MATCH CHATBOT STATE
  const [askMatchMessages, setAskMatchMessages] = useState<AskMatchMessage[]>([
    {
      id: 1,
      role: "assistant",
      text: "Hello! I'm Krikbuzz AI. Ask me anything about cricket, rules, tactics, or the current demo match.",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [askMatchDraft, setAskMatchDraft] = useState("");
  const [askMatchLoading, setAskMatchLoading] = useState(false);
  const [askMatchError, setAskMatchError] = useState("");
  const askMatchMessagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    askMatchMessagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [askMatchMessages, askMatchLoading]);

function sendFanChatMessage(message: string = fanChatDraft) {
  const text = message.trim();

  if (!text) return;

  setFanChatMessages((previous) => [
    ...previous,
    {
      id: Date.now(),
      name: fanChatName.trim() || "Cricket Fan",
      avatar: "👤",
      text,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    },
  ]);

  setFanChatDraft("");
}

  async function sendAskMatchMessage(questionOverride?: string) {
    const question = (questionOverride ?? askMatchDraft).trim();
    if (!question || askMatchLoading) return;

    const time = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const userMessage: AskMatchMessage = {
      id: Date.now(),
      role: "user",
      text: question,
      time,
    };

    setAskMatchMessages((previous) => [...previous, userMessage]);
    setAskMatchDraft("");
    setAskMatchError("");
    setAskMatchLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/api/ask-match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Unable to get an AI answer. Please try again.");
      }

      if (typeof data.answer !== "string" || !data.answer.trim()) {
        throw new Error("Krikbuzz AI returned an empty answer. Please try again.");
      }

      setAskMatchMessages((previous) => [
        ...previous,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: data.answer.trim(),
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } catch (err) {
      const message = err instanceof Error
        ? err.message
        : "Something went wrong while contacting Krikbuzz AI.";
      setAskMatchError(message);
    } finally {
      setAskMatchLoading(false);
    }
  }

  const [aiCommentary, setAiCommentary] = useState("");
  const [commentarySequence, setCommentarySequence] =
    useState<number | null>(null);

  const [aiAnalysis, setAiAnalysis] =
    useState<AIAnalysis | null>(null);
  const [aiAnalysisLoading, setAiAnalysisLoading] =
    useState(false);
  const [aiAnalysisError, setAiAnalysisError] =
    useState("");

  const [nextBall, setNextBall] = useState({
    predictedDelivery: "Analyzing match...",
    prediction: "Gemini is preparing a possible next-ball scenario.",
  });

  const [matchHistory, setMatchHistory] =
    useState<MatchHistoryBall[]>([]);
  const [matchBrain, setMatchBrain] =
    useState<MatchBrain | null>(null);
  const [analyticsLoading, setAnalyticsLoading] =
    useState(false);
  const [analyticsError, setAnalyticsError] =
    useState("");

  const lastAIAnalysisRequest = useRef(0);
  const aiAnalysisTimer = useRef<number | null>(null);

  async function fetchMatch() {
    try {
      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Match API error");
      }

      const data = await response.json();

      setMatch(data);
      setError("");
    } catch {
      setError(
        "Backend is not connected. Start your server on port 5000."
      );
    } finally {
      setLoading(false);
    }
  }

  async function fetchNextBall() {
    try {
      const response = await fetch(
        `${BACKEND_URL}/api/next-ball`
      );

      if (!response.ok) {
        throw new Error("Prediction API error");
      }

      const data = await response.json();

      setNextBall({
        predictedDelivery: data.predictedDelivery || "Good length",
        prediction: data.prediction || "Prediction unavailable.",
      });
    } catch {
      setNextBall({
        predictedDelivery: "Good length",
        prediction: "Could not connect to AI prediction service.",
      });
    }
  }

  async function fetchAIAnalysis() {
    if (aiAnalysisTimer.current !== null) {
      window.clearTimeout(aiAnalysisTimer.current);
      aiAnalysisTimer.current = null;
    }

    lastAIAnalysisRequest.current = Date.now();
    setAiAnalysisLoading(true);
    setAiAnalysisError("");

    try {
      const response = await fetch(
        `${BACKEND_URL}/api/ai-analysis`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({}),
        }
      );

      if (!response.ok) {
        throw new Error("AI Analysis API error");
      }

      const data = await response.json();

      if (data.analysis) {
        setAiAnalysis(data.analysis);
      } else {
        throw new Error("Analysis data unavailable");
      }
    } catch (err) {
      console.error("AI Analysis Error:", err);

      setAiAnalysisError(
        "Unable to load AI analysis. Check your backend and Gemini API."
      );
    } finally {
      setAiAnalysisLoading(false);
    }
  }

  async function fetchAnalyticsData() {
    setAnalyticsLoading(true);
    setAnalyticsError("");

    try {
      const [historyResponse, brainResponse] =
        await Promise.all([
          fetch(`${BACKEND_URL}/api/match-history`),
          fetch(`${BACKEND_URL}/api/ai-match-brain`),
        ]);

      if (!historyResponse.ok || !brainResponse.ok) {
        throw new Error("Analytics API is unavailable.");
      }

      const historyData = await historyResponse.json();
      const brainData = await brainResponse.json();

      const historyArray = Array.isArray(historyData)
        ? historyData
        : historyData.history ||
          historyData.data ||
          historyData.balls ||
          [];

      const brainObject =
        brainData.matchBrain ||
        brainData.brain ||
        brainData.analysis ||
        brainData;

      setMatchHistory(historyArray);
      setMatchBrain(brainObject);
    } catch (err) {
      console.error("Analytics Error:", err);

      setAnalyticsError(
        "Analytics data could not be loaded. Check that your backend has /api/match-history and /api/ai-match-brain."
      );
    } finally {
      setAnalyticsLoading(false);
    }
  }

  // SOCKET.IO LIVE MATCH UPDATES
  useEffect(() => {
    const socket = io(BACKEND_URL);

    socket.on("connect", () => {
      socket.emit("joinMatch", "demo");
      setError("");
    });

    socket.on(
      "matchUpdate",
      (data: { match: Match; ball?: Ball }) => {
        if (data?.match) {
          setMatch(data.match);
          setError("");
        }
      }
    );

    socket.on("disconnect", () => {
      setError(
        "Live connection disconnected. Trying to reconnect..."
      );
    });

    socket.on("connect_error", () => {
      setError(
        "Backend is not connected. Start your server on port 5000."
      );
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // INITIAL MATCH LOAD
  useEffect(() => {
    fetchMatch();
  }, []);

  // NEXT BALL PREDICTION AUTO UPDATE
  useEffect(() => {
    fetchNextBall();

    const timer = window.setInterval(fetchNextBall, 30000);

    return () => window.clearInterval(timer);
  }, []);

  // LOAD AI ANALYSIS WHEN OPENING AI MATCH BRAIN
  useEffect(() => {
    if (activePage === "AI Match Brain") {
      fetchAIAnalysis();
    }
  }, [activePage]);

  // AUTOMATIC AI ANALYSIS REFRESH
  useEffect(() => {
    if (
      activePage !== "AI Match Brain" ||
      !match ||
      lastAIAnalysisRequest.current === 0
    ) {
      return;
    }

    if (aiAnalysisTimer.current !== null) return;

    const minimumInterval = 15000;
    const elapsed =
      Date.now() - lastAIAnalysisRequest.current;

    const delay = Math.max(0, minimumInterval - elapsed);

    aiAnalysisTimer.current = window.setTimeout(() => {
      aiAnalysisTimer.current = null;
      fetchAIAnalysis();
    }, delay);
  }, [
    activePage,
    match?.runs,
    match?.wickets,
    match?.legalBalls,
    match?.battingTeam,
  ]);

  // LOAD AND REFRESH ANALYTICS
  useEffect(() => {
    if (activePage !== "Analytics") return;

    fetchAnalyticsData();

    const timer = window.setInterval(
      fetchAnalyticsData,
      5000
    );

    return () => window.clearInterval(timer);
  }, [activePage]);

  // CLEAN UP AI TIMER
  useEffect(() => {
    return () => {
      if (aiAnalysisTimer.current !== null) {
        window.clearTimeout(aiAnalysisTimer.current);
      }
    };
  }, []);

  // AI COMMENTARY FOR LATEST DELIVERY
  useEffect(() => {
    const latestBall = match?.recentBalls?.[0];

    if (
      !latestBall ||
      latestBall.sequence === commentarySequence
    ) {
      return;
    }

    setCommentarySequence(latestBall.sequence ?? null);

    fetch(`${BACKEND_URL}/api/ai-commentary`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ball: latestBall }),
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.commentary) {
          setAiCommentary(data.commentary);
        }
      })
      .catch(() => {
        setAiCommentary(
          latestBall.commentary || "Delivery completed."
        );
      });
  }, [match, commentarySequence]);

  if (loading && !match) {
    return (
      <div className="krik-loading">
        <Sparkles size={28} />
        <h2>Connecting to Krikbuzz AI...</h2>
        <p>Loading live cricket match data</p>
      </div>
    );
  }

  const latestBall = match?.recentBalls?.[0];

  const displayBalls = (match?.recentBalls || []).map(
    (ball, index) =>
      index === 0 && aiCommentary
        ? { ...ball, commentary: aiCommentary }
        : ball
  );

  const showAll = activePage === "Match Centre";
  const showLiveMatch = activePage === "Live Match";
  const showCommentary = activePage === "Live Commentary";
  const showPrediction = activePage === "Predictions";
  const showAIAnalysis = activePage === "AI Match Brain";
  const showAnalytics = activePage === "Analytics";

  const showPlayerComparison =
    activePage === "Player Comparison";

  const showFanChat = activePage === "Fan Chat";
const showAskMatch = activePage === "Ask the Match";
  // ANALYTICS CALCULATIONS
  const chartHistory = matchHistory.slice(-24);

  const momentumValues = chartHistory.map((ball) =>
    Number(ball.momentum ?? 50)
  );

  const momentumLabels = chartHistory.map(
    (ball) => ball.over || String(ball.sequence ?? "")
  );

  const totalHistoryRuns = matchHistory.reduce(
    (sum, ball) => sum + Number(ball.runs || 0),
    0
  );

  const startingScore = Math.max(
    0,
    (match?.runs || 0) - totalHistoryRuns
  );

  let runningScore = startingScore;

  const progressionValues = chartHistory.map((ball) => {
    runningScore += Number(ball.runs || 0);
    return runningScore;
  });

  const progressionLabels = chartHistory.map(
    (ball) => ball.over || String(ball.sequence ?? "")
  );

  const wicketBalls = matchHistory.filter(
    (ball) => ball.wicket
  );

  const pressure =
    matchBrain?.pressure || aiAnalysis?.pressure || "LOW";

  const pressureColor = getPressureColor(pressure);

  const currentMomentum =
    matchBrain?.momentum ??
    aiAnalysis?.momentum ??
    momentumValues[momentumValues.length - 1] ??
    50;

  const projectedScore =
    matchBrain?.projectedScore ??
    aiAnalysis?.projectedScore ??
    "--";

  const currentInsight =
    matchBrain?.insight ||
    matchBrain?.turningPoint ||
    aiAnalysis?.situation ||
    "AI insights will appear when match data is available.";

  // BATTING PERFORMANCE
  const striker = match?.striker;
  const nonStriker = match?.nonStriker;

  const totalBatterRuns =
    (striker?.runs || 0) + (nonStriker?.runs || 0);

  const totalBatterBalls =
    (striker?.balls || 0) + (nonStriker?.balls || 0);

  const totalFours =
    (striker?.fours || 0) + (nonStriker?.fours || 0);

  const totalSixes =
    (striker?.sixes || 0) + (nonStriker?.sixes || 0);

  const combinedStrikeRate =
    totalBatterBalls > 0
      ? (
          (totalBatterRuns / totalBatterBalls) *
          100
        ).toFixed(2)
      : "0.00";

  // BOWLING PERFORMANCE
  const bowler = match?.bowler;
  const bowlerEconomy = getEconomy(bowler);

  // RUN RATE ANALYSIS
  const currentRunRate = match?.currentRunRate || 0;

  const inningsOvers = match?.legalBalls
    ? match.legalBalls / 6
    : 0;

  const averageRunRate =
    inningsOvers > 0
      ? (match?.runs || 0) / inningsOvers
      : 0;

  // PARTNERSHIP ESTIMATE
  const lastWicketIndex = matchHistory
    .map((ball, index) => (ball.wicket ? index : -1))
    .filter((index) => index >= 0)
    .pop();

  const partnershipHistory = matchHistory.slice(
    lastWicketIndex === undefined ? 0 : lastWicketIndex + 1
  );

  const estimatedPartnershipRuns =
    partnershipHistory.reduce(
      (sum, ball) => sum + Number(ball.runs || 0),
      0
    );

  const estimatedPartnershipBalls =
    partnershipHistory.length;

  const partnershipRunRate =
    estimatedPartnershipBalls > 0
      ? (
          (estimatedPartnershipRuns /
            estimatedPartnershipBalls) *
          6
        ).toFixed(2)
      : "0.00";

  const boundaryPercentage =
    totalBatterRuns > 0
      ? (
          ((totalFours * 4 + totalSixes * 6) /
            totalBatterRuns) *
          100
        ).toFixed(1)
      : "0.0";

  // PLAYER COMPARISON
  const batterOne = striker;
  const batterTwo = nonStriker;

  const batterOneSR = Number(getStrikeRate(batterOne));
  const batterTwoSR = Number(getStrikeRate(batterTwo));

  const leadingBatter =
    (batterOne?.runs || 0) > (batterTwo?.runs || 0)
      ? batterOne
      : (batterTwo?.runs || 0) > (batterOne?.runs || 0)
      ? batterTwo
      : batterOneSR >= batterTwoSR
      ? batterOne
      : batterTwo;

  const batterOneRuns = batterOne?.runs || 0;
  const batterTwoRuns = batterTwo?.runs || 0;

  const maximumBatterRuns = Math.max(
    batterOneRuns,
    batterTwoRuns,
    1
  );

  return (
    <div className="krik-page">
      <aside className="krik-sidebar">
        <div className="krik-logo">
          KRIK<span>BUZZ</span>
          <small>AI CRICKET INTELLIGENCE</small>
        </div>

        <nav>
          <div
            className={`nav-item ${
              activePage === "Match Centre" ? "active" : ""
            }`}
            onClick={() => setActivePage("Match Centre")}
          >
            <Home size={18} /> Match Centre
          </div>

          <div
            className={`nav-item ${
              activePage === "Live Match" ? "active" : ""
            }`}
            onClick={() => setActivePage("Live Match")}
          >
            <Activity size={18} /> Live Match
          </div>

          <div
            className={`nav-item ${
              activePage === "Live Commentary" ? "active" : ""
            }`}
            onClick={() => setActivePage("Live Commentary")}
          >
            <Activity size={18} /> Live Commentary
          </div>

          <div
            className={`nav-item ${
              activePage === "AI Match Brain" ? "active" : ""
            }`}
            onClick={() => setActivePage("AI Match Brain")}
          >
            <Sparkles size={18} /> AI Match Brain
          </div>

          <div
            className={`nav-item ${
              activePage === "Predictions" ? "active" : ""
            }`}
            onClick={() => setActivePage("Predictions")}
          >
            <Trophy size={18} /> Predictions
          </div>

          <div
            className={`nav-item ${
              activePage === "Fan Chat" ? "active" : ""
            }`}
            onClick={() => setActivePage("Fan Chat")}
          >
            <MessageSquare size={18} /> Fan Chat
          </div>

          <div
            className={`nav-item ${
              activePage === "Analytics" ? "active" : ""
            }`}
            onClick={() => setActivePage("Analytics")}
          >
            <BarChart3 size={18} /> Analytics
          </div>

          <div
            className={`nav-item ${
              activePage === "Player Comparison" ? "active" : ""
            }`}
            onClick={() => setActivePage("Player Comparison")}
          >
            <UserRound size={18} /> Player Comparison
          </div>

          <div
            className={`nav-item ${
              activePage === "Ask the Match" ? "active" : ""
            }`}
            onClick={() => setActivePage("Ask the Match")}
          >
            <CircleHelp size={18} /> Ask the Match
          </div>
        </nav>

        <div className="sidebar-connection">
          <Wifi size={16} color="#43e8a3" />
          <span>DEMO SERVER CONNECTED</span>
        </div>
      </aside>

      <main className="krik-main">
        <header className="krik-header">
          <div>
            <h1>
              {activePage === "Match Centre"
                ? "Live Match Centre"
                : activePage}
            </h1>

            <p>
              {activePage === "Match Centre"
                ? "Real-time cricket action, powered by intelligence."
                : activePage === "Live Match"
                ? "Live scoreboard and player performance."
                : activePage === "Live Commentary"
                ? "Follow every delivery with AI-powered commentary."
                : activePage === "AI Match Brain"
                ? "Artificial intelligence cricket match analysis."
                : activePage === "Predictions"
                ? "AI-powered next-ball prediction."
                : activePage === "Analytics"
                ? "Live match statistics and performance insights."
                : activePage === "Player Comparison"
                ? "Compare current batter performance and player statistics."
                : "Explore the Krikbuzz AI cricket experience."}
            </p>
          </div>

          <div className="live-badge">
            <span />
            {match?.status || "LIVE"}
          </div>
        </header>

        {error && (
          <div className="connection-error">
            {error}
            <button onClick={fetchMatch}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        )}

        {/* SCOREBOARD */}
        {(showAll || showLiveMatch || showAnalytics) && (
          <section className="scoreboard">
            <div className="scoreboard-header">
              <div>
                <span className="score-label">LIVE DEMO MATCH</span>
                <h3>
                  {match?.team1 || "India"} vs{" "}
                  {match?.team2 || "Australia"}
                </h3>
              </div>

              <span className="demo-tag">SIMULATED MATCH</span>
            </div>

            <div className="scoreboard-score">
              <div>
                <div className="team-name">
                  🇮🇳 {match?.battingTeam || "India"}
                </div>

                <div className="big-score">
                  {match?.runs ?? 0}/{match?.wickets ?? 0}
                </div>

                <p>{match?.overs || "0.0"} Overs</p>
              </div>

              <div className="score-vs">VS</div>

              <div className="opponent-score">
                <div className="team-name">
                  🇦🇺 {match?.team2 || "Australia"}
                </div>

                <div className="big-score">—</div>
                <p>Awaiting innings</p>
              </div>
            </div>

            <div className="scoreboard-footer">
              <span>
                Run Rate{" "}
                <strong>
                  {match?.currentRunRate?.toFixed(2) ?? "0.00"}
                </strong>
              </span>

              <span>Format <strong>T20</strong></span>
              <span>Match <strong>DEMO</strong></span>
            </div>
          </section>
        )}

        {/* REALISTIC CRICKET MATCH SIMULATION */}
        {showLiveMatch && (
          <LiveCricketSimulation
            match={match}
            latestBall={latestBall}
          />
        )}

        {/* STAT CARDS */}
        {(showAll || showAnalytics) && (
          <div className="stats-grid">
            <div className="stat-card">
              <Activity size={20} />
              <span>LIVE SCORE</span>
              <strong>
                {match?.runs ?? 0}/{match?.wickets ?? 0}
              </strong>
            </div>

            <div className="stat-card">
              <Zap size={20} />
              <span>RUN RATE</span>
              <strong>
                {match?.currentRunRate?.toFixed(2) ?? "0.00"}
              </strong>
            </div>

            <div className="stat-card">
              <Bell size={20} />
              <span>OVERS</span>
              <strong>{match?.overs || "0.0"}</strong>
            </div>
          </div>
        )}

        {/* PLAYER DETAILS */}
        {(showAll || showLiveMatch) && (
          <section className="player-section">
            <div className="player-section-heading">
              <div>
                <h2>Player Matchup</h2>
                <p>Live batter vs bowler statistics</p>
              </div>

              <span className="live-mini">
                <span /> LIVE STATS
              </span>
            </div>

            <div className="player-grid">
              <div className="player-card batter-card">
                <div className="player-card-top">
                  <span className="player-role">STRIKER</span>
                  <div className="player-icon batter-icon">
                    <UserRound size={25} />
                  </div>
                </div>

                <h3>{match?.striker?.name || "Virat Kohli"}</h3>

                <div className="player-score">
                  {match?.striker?.runs ?? 0}<small> runs</small>
                </div>

                <div className="player-detail">
                  <span>Balls Faced</span>
                  <strong>{match?.striker?.balls ?? 0}</strong>
                </div>

                <div className="player-detail">
                  <span>Fours</span>
                  <strong>{match?.striker?.fours ?? 0}</strong>
                </div>

                <div className="player-detail">
                  <span>Sixes</span>
                  <strong>{match?.striker?.sixes ?? 0}</strong>
                </div>

                <div className="player-detail">
                  <span>Strike Rate</span>
                  <strong>{getStrikeRate(match?.striker)}</strong>
                </div>
              </div>

              <div className="player-card nonstriker-card">
                <div className="player-card-top">
                  <span className="player-role">NON-STRIKER</span>
                  <div className="player-icon">
                    <UserRound size={25} />
                  </div>
                </div>

                <h3>{match?.nonStriker?.name || "Rohit Sharma"}</h3>

                <div className="player-score">
                  {match?.nonStriker?.runs ?? 0}<small> runs</small>
                </div>

                <div className="player-detail">
                  <span>Balls Faced</span>
                  <strong>{match?.nonStriker?.balls ?? 0}</strong>
                </div>

                <div className="player-detail">
                  <span>Fours</span>
                  <strong>{match?.nonStriker?.fours ?? 0}</strong>
                </div>

                <div className="player-detail">
                  <span>Sixes</span>
                  <strong>{match?.nonStriker?.sixes ?? 0}</strong>
                </div>

                <div className="player-detail">
                  <span>Strike Rate</span>
                  <strong>{getStrikeRate(match?.nonStriker)}</strong>
                </div>
              </div>

              <div className="player-card bowler-card">
                <div className="player-card-top">
                  <span className="player-role">CURRENT BOWLER</span>
                  <div className="player-icon bowler-icon">
                    <Target size={25} />
                  </div>
                </div>

                <h3>{match?.bowler?.name || "Pat Cummins"}</h3>

                <div className="player-score">
                  {match?.bowler?.wickets ?? 0}<small> wickets</small>
                </div>

                <div className="player-detail">
                  <span>Overs</span>
                  <strong>
                    {match?.bowler
                      ? `${match.bowler.overs}.${match.bowler.balls}`
                      : "0.0"}
                  </strong>
                </div>

                <div className="player-detail">
                  <span>Runs Given</span>
                  <strong>{match?.bowler?.runs ?? 0}</strong>
                </div>

                <div className="player-detail">
                  <span>Wickets</span>
                  <strong>{match?.bowler?.wickets ?? 0}</strong>
                </div>

                <div className="player-detail">
                  <span>Economy</span>
                  <strong>{bowlerEconomy}</strong>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ANALYTICS PAGE */}
        {showAnalytics && (
          <section className="analytics-section">
            <div className="analytics-title-row">
              <div>
                <h2>Match Analytics</h2>
                <p>
                  Ball-by-ball performance tracking and match intelligence.
                </p>
              </div>

              <button
                className="analytics-refresh"
                onClick={fetchAnalyticsData}
                disabled={analyticsLoading}
              >
                <RefreshCw
                  size={15}
                  className={analyticsLoading ? "analytics-spinning" : ""}
                />
                Refresh
              </button>
            </div>

            {analyticsError && (
              <div className="analytics-error">
                <ShieldAlert size={17} />
                {analyticsError}
              </div>
            )}

            <div className="analytics-overview-grid">
              <div className="analytics-metric-card">
                <div className="analytics-metric-icon momentum-icon">
                  <TrendingUp size={21} />
                </div>
                <span>LIVE MOMENTUM</span>
                <strong>
                  {Math.round(currentMomentum)}<small>/100</small>
                </strong>
                <p>Current match momentum</p>
              </div>

              <div className="analytics-metric-card">
                <div className="analytics-metric-icon pressure-icon">
                  <Activity size={21} />
                </div>
                <span>PRESSURE LEVEL</span>
                <strong style={{ color: pressureColor }}>
                  {String(pressure).toUpperCase()}
                </strong>
                <p>AI match pressure assessment</p>
              </div>

              <div className="analytics-metric-card">
                <div className="analytics-metric-icon projection-icon">
                  <Target size={21} />
                </div>
                <span>PROJECTED SCORE</span>
                <strong>{projectedScore}</strong>
                <p>AI-based score projection</p>
              </div>

              <div className="analytics-metric-card">
                <div className="analytics-metric-icon wicket-icon">
                  <Trophy size={21} />
                </div>
                <span>WICKETS FALLEN</span>
                <strong>{match?.wickets ?? 0}</strong>
                <p>Current innings wickets</p>
              </div>
            </div>

            <div className="analytics-chart-grid">
              <AnalyticsLineChart
                title="Live Momentum Graph"
                subtitle="Momentum movement across recent deliveries"
                values={momentumValues}
                labels={momentumLabels}
                lineColor="#8c7bff"
                emptyText="Momentum data will appear after deliveries are recorded."
              />

              <AnalyticsLineChart
                title="Run Progression"
                subtitle="Cumulative score progression during the innings"
                values={progressionValues}
                labels={progressionLabels}
                lineColor="#43e8a3"
                emptyText="Run progression will appear after deliveries are recorded."
              />
            </div>

            {/* BATTING PERFORMANCE */}
            <div className="analytics-panel">
              <div className="analytics-panel-heading">
                <div>
                  <h3>Batting Performance</h3>
                  <p>Current batting partnership player statistics</p>
                </div>
                <UserRound size={21} />
              </div>

              <div className="analytics-overview-grid">
                <div className="analytics-metric-card">
                  <span>BATTER RUNS</span>
                  <strong>{totalBatterRuns}</strong>
                  <p>Combined current batter runs</p>
                </div>

                <div className="analytics-metric-card">
                  <span>STRIKE RATE</span>
                  <strong>{combinedStrikeRate}</strong>
                  <p>Combined batting strike rate</p>
                </div>

                <div className="analytics-metric-card">
                  <span>BOUNDARIES</span>
                  <strong>{totalFours + totalSixes}</strong>
                  <p>{totalFours} fours · {totalSixes} sixes</p>
                </div>

                <div className="analytics-metric-card">
                  <span>BOUNDARY RUNS</span>
                  <strong>{totalFours * 4 + totalSixes * 6}</strong>
                  <p>{boundaryPercentage}% of batter runs</p>
                </div>
              </div>

              <div className="analytics-player-table">
                <div className="analytics-player-row analytics-player-header">
                  <span>BATTER</span>
                  <span>RUNS</span>
                  <span>BALLS</span>
                  <span>4s</span>
                  <span>6s</span>
                  <span>SR</span>
                </div>

                {[striker, nonStriker].map((player, index) => (
                  <div className="analytics-player-row" key={index}>
                    <span>
                      {player?.name ||
                        (index === 0 ? "Striker" : "Non-striker")}
                    </span>
                    <strong>{player?.runs ?? 0}</strong>
                    <span>{player?.balls ?? 0}</span>
                    <span>{player?.fours ?? 0}</span>
                    <span>{player?.sixes ?? 0}</span>
                    <strong>{getStrikeRate(player)}</strong>
                  </div>
                ))}
              </div>
            </div>

            {/* BOWLING PERFORMANCE */}
            <div className="analytics-panel">
              <div className="analytics-panel-heading">
                <div>
                  <h3>Bowling Performance</h3>
                  <p>Current bowler statistics and economy</p>
                </div>
                <Target size={21} />
              </div>

              <div className="analytics-overview-grid">
                <div className="analytics-metric-card">
                  <span>CURRENT BOWLER</span>
                  <strong>{bowler?.name || "Not available"}</strong>
                  <p>Bowling at the current end</p>
                </div>

                <div className="analytics-metric-card">
                  <span>WICKETS</span>
                  <strong>{bowler?.wickets ?? 0}</strong>
                  <p>Wickets taken</p>
                </div>

                <div className="analytics-metric-card">
                  <span>RUNS CONCEDED</span>
                  <strong>{bowler?.runs ?? 0}</strong>
                  <p>Total runs given</p>
                </div>

                <div className="analytics-metric-card">
                  <span>ECONOMY RATE</span>
                  <strong>{bowlerEconomy}</strong>
                  <p>Runs conceded per over</p>
                </div>
              </div>

              <div className="analytics-player-row analytics-player-header">
                <span>BOWLER</span>
                <span>OVERS</span>
                <span>RUNS</span>
                <span>WICKETS</span>
                <span>ECONOMY</span>
              </div>

              <div className="analytics-player-row">
                <span>{bowler?.name || "Current bowler"}</span>
                <strong>
                  {bowler ? `${bowler.overs}.${bowler.balls}` : "0.0"}
                </strong>
                <span>{bowler?.runs ?? 0}</span>
                <span>{bowler?.wickets ?? 0}</span>
                <strong>{bowlerEconomy}</strong>
              </div>
            </div>

            {/* RUN RATE ANALYSIS */}
            <div className="analytics-panel">
              <div className="analytics-panel-heading">
                <div>
                  <h3>Run Rate Analysis</h3>
                  <p>Current scoring speed and innings comparison</p>
                </div>
                <TrendingUp size={21} />
              </div>

              <div className="analytics-overview-grid">
                <div className="analytics-metric-card">
                  <span>CURRENT RUN RATE</span>
                  <strong>{currentRunRate.toFixed(2)}</strong>
                  <p>Current innings scoring rate</p>
                </div>

                <div className="analytics-metric-card">
                  <span>INNINGS AVERAGE RATE</span>
                  <strong>{averageRunRate.toFixed(2)}</strong>
                  <p>Calculated from available innings data</p>
                </div>

                <div className="analytics-metric-card">
                  <span>PROJECTED SCORE</span>
                  <strong>{projectedScore}</strong>
                  <p>AI score projection</p>
                </div>

                <div className="analytics-metric-card">
                  <span>REQUIRED RUN RATE</span>
                  <strong>N/A</strong>
                  <p>
                    Target score is not supplied by the current backend
                  </p>
                </div>
              </div>

              <div className="analytics-insight-note">
                <Activity size={18} />
                <p>
                  The current run rate shows the team's scoring speed.
                  Required run rate will become available when the backend
                  provides a target score and remaining overs.
                </p>
              </div>
            </div>

            {/* PARTNERSHIP ANALYSIS */}
            <div className="analytics-panel">
              <div className="analytics-panel-heading">
                <div>
                  <h3>Partnership Analysis</h3>
                  <p>Estimated runs since the latest recorded wicket</p>
                </div>
                <Activity size={21} />
              </div>

              <div className="analytics-overview-grid">
                <div className="analytics-metric-card">
                  <span>PARTNERSHIP RUNS</span>
                  <strong>{estimatedPartnershipRuns}</strong>
                  <p>From available ball history</p>
                </div>

                <div className="analytics-metric-card">
                  <span>DELIVERIES RECORDED</span>
                  <strong>{estimatedPartnershipBalls}</strong>
                  <p>Deliveries after the last wicket</p>
                </div>

                <div className="analytics-metric-card">
                  <span>PARTNERSHIP RUN RATE</span>
                  <strong>{partnershipRunRate}</strong>
                  <p>Estimated runs per over</p>
                </div>

                <div className="analytics-metric-card">
                  <span>WICKETS LOST</span>
                  <strong>{match?.wickets ?? 0}</strong>
                  <p>Current innings wickets</p>
                </div>
              </div>

              <div className="analytics-insight-note">
                <ShieldAlert size={18} />
                <p>
                  Partnership figures are estimates based on the available
                  delivery history. Exact batter-wise partnership statistics
                  require the backend to record batter runs and wicket details.
                </p>
              </div>
            </div>

            {/* WICKET TIMELINE AND PRESSURE */}
            <div className="analytics-bottom-grid">
              <AnalyticsInfoCard
                title="Wicket Timeline"
                subtitle="Delivery points where wickets were recorded"
                icon={<Trophy size={21} />}
              >
                {wicketBalls.length === 0 ? (
                  <div className="analytics-empty">
                    No wickets recorded in the available ball history.
                  </div>
                ) : (
                  <div className="wicket-timeline">
                    {wicketBalls.map((ball, index) => (
                      <div
                        className="wicket-event"
                        key={`${ball.sequence ?? index}-${index}`}
                      >
                        <div className="wicket-event-marker">
                          <span>{index + 1}</span>
                        </div>

                        <div>
                          <strong>Wicket {index + 1}</strong>
                          <p>
                            Over {formatOver(ball.over)}
                            {ball.striker ? ` · ${ball.striker}` : ""}
                          </p>
                          <small>
                            {ball.commentary ||
                              ball.result ||
                              "Wicket recorded"}
                          </small>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </AnalyticsInfoCard>

              <div className="analytics-panel pressure-panel">
                <div className="analytics-panel-heading">
                  <div>
                    <h3>Match Pressure</h3>
                    <p>Current AI pressure assessment</p>
                  </div>
                  <Activity size={21} />
                </div>

                <div className="pressure-gauge">
                  <div
                    className="pressure-gauge-circle"
                    style={{
                      borderColor: pressureColor,
                      boxShadow: `0 0 25px ${pressureColor}25`,
                    }}
                  >
                    <strong style={{ color: pressureColor }}>
                      {String(pressure).toUpperCase()}
                    </strong>
                    <span>PRESSURE</span>
                  </div>
                </div>

                <div className="pressure-scale">
                  <span>LOW</span>
                  <span>MEDIUM</span>
                  <span>HIGH</span>
                </div>

                <p className="pressure-description">
                  {matchBrain?.insight ||
                    "Pressure is estimated from the current match situation and available match data."}
                </p>
              </div>
            </div>

            {/* AI MATCH INSIGHTS */}
            <div className="analytics-panel ai-insights-panel">
              <div className="analytics-panel-heading">
                <div>
                  <h3><Sparkles size={19} /> AI Match Insights</h3>
                  <p>Automated interpretation of the current match</p>
                </div>
                <span className="analytics-ai-tag">AI POWERED</span>
              </div>

              <div className="ai-insight-content">
                <div className="ai-insight-main">
                  <span className="ai-insight-label">
                    CURRENT MATCH INSIGHT
                  </span>
                  <p>{currentInsight}</p>
                </div>

                <div className="ai-insight-details">
                  <div>
                    <span>Current Score</span>
                    <strong>
                      {match?.runs ?? 0}/{match?.wickets ?? 0}
                    </strong>
                  </div>

                  <div>
                    <span>Overs</span>
                    <strong>{match?.overs || "0.0"}</strong>
                  </div>

                  <div>
                    <span>Run Rate</span>
                    <strong>
                      {match?.currentRunRate?.toFixed(2) || "0.00"}
                    </strong>
                  </div>

                  <div>
                    <span>Turning Point</span>
                    <strong>
                      {matchBrain?.turningPoint ||
                        aiAnalysis?.turningPoint ||
                        "Not available"}
                    </strong>
                  </div>
                </div>
              </div>

              {analyticsLoading && (
                <div className="analytics-loading-text">
                  <RefreshCw size={14} className="analytics-spinning" />
                  Updating analytics...
                </div>
              )}
            </div>
          </section>
        )}

        {/* PLAYER PERFORMANCE COMPARISON */}
        {showPlayerComparison && (
          <section className="analytics-section">
            <div className="analytics-title-row">
              <div>
                <h2>AI Player Performance Comparison</h2>
                <p>
                  Compare the current batting partnership using live match
                  statistics.
                </p>
              </div>
              <span className="analytics-ai-tag">LIVE DATA</span>
            </div>

            <div className="analytics-overview-grid">
              <div className="analytics-metric-card">
                <div className="analytics-metric-icon momentum-icon">
                  <Trophy size={21} />
                </div>
                <span>CURRENT RUNS LEADER</span>
                <strong>{leadingBatter?.name || "Unavailable"}</strong>
                <p>{leadingBatter?.runs || 0} runs scored</p>
              </div>

              <div className="analytics-metric-card">
                <div className="analytics-metric-icon pressure-icon">
                  <TrendingUp size={21} />
                </div>
                <span>STRIKER STRIKE RATE</span>
                <strong>{getStrikeRate(batterOne)}</strong>
                <p>{batterOne?.name || "Striker"}</p>
              </div>

              <div className="analytics-metric-card">
                <div className="analytics-metric-icon projection-icon">
                  <Activity size={21} />
                </div>
                <span>NON-STRIKER STRIKE RATE</span>
                <strong>{getStrikeRate(batterTwo)}</strong>
                <p>{batterTwo?.name || "Non-striker"}</p>
              </div>

              <div className="analytics-metric-card">
                <div className="analytics-metric-icon wicket-icon">
                  <Target size={21} />
                </div>
                <span>CURRENT BOWLER</span>
                <strong>{bowler?.name || "Unavailable"}</strong>
                <p>{bowler?.wickets || 0} wickets</p>
              </div>
            </div>

            <div className="analytics-chart-grid">
              {[batterOne, batterTwo].map((player, index) => {
                const runs = player?.runs || 0;
                const balls = player?.balls || 0;
                const fours = player?.fours || 0;
                const sixes = player?.sixes || 0;
                const strikeRate = getStrikeRate(player);
                const barWidth =
                  (runs / maximumBatterRuns) * 100;

                return (
                  <div className="analytics-panel" key={index}>
                    <div className="analytics-panel-heading">
                      <div>
                        <h3>{player?.name || "Player"}</h3>
                        <p>
                          {index === 0
                            ? "Current Striker"
                            : "Non-Striker"}
                        </p>
                      </div>
                      <UserRound size={22} />
                    </div>

                    <div className="analytics-metric-card">
                      <span>TOTAL RUNS</span>
                      <strong>{runs}</strong>
                    </div>

                    <div className="analytics-player-row">
                      <span>Balls</span>
                      <strong>{balls}</strong>
                    </div>

                    <div className="analytics-player-row">
                      <span>Fours</span>
                      <strong>{fours}</strong>
                    </div>

                    <div className="analytics-player-row">
                      <span>Sixes</span>
                      <strong>{sixes}</strong>
                    </div>

                    <div className="analytics-player-row">
                      <span>Strike Rate</span>
                      <strong>{strikeRate}</strong>
                    </div>

                    <div className="comparison-bar">
                      <div
                        className="comparison-bar-fill"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="analytics-panel">
              <div className="analytics-panel-heading">
                <div>
                  <h3>Bowler Performance</h3>
                  <p>Current bowler's match statistics</p>
                </div>
                <Target size={21} />
              </div>

              <div className="analytics-overview-grid">
                <div className="analytics-metric-card">
                  <span>BOWLER</span>
                  <strong>{bowler?.name || "--"}</strong>
                </div>

                <div className="analytics-metric-card">
                  <span>OVERS</span>
                  <strong>
                    {bowler
                      ? `${bowler.overs}.${bowler.balls}`
                      : "0.0"}
                  </strong>
                </div>

                <div className="analytics-metric-card">
                  <span>RUNS CONCEDED</span>
                  <strong>{bowler?.runs || 0}</strong>
                </div>

                <div className="analytics-metric-card">
                  <span>WICKETS</span>
                  <strong>{bowler?.wickets || 0}</strong>
                </div>
              </div>
            </div>

            <div className="analytics-panel ai-insights-panel">
              <div className="analytics-panel-heading">
                <div>
                  <h3>
                    <Sparkles size={19} /> Player Performance Insight
                  </h3>
                  <p>
                    Insights based on the current match statistics
                  </p>
                </div>
                <span className="analytics-ai-tag">LIVE ANALYSIS</span>
              </div>

              <div className="ai-insight-content">
                <div className="ai-insight-main">
                  <span className="ai-insight-label">
                    CURRENT RUNS LEADER
                  </span>
                  <p>
                    {leadingBatter?.name || "No player data"} is currently
                    leading the active batting partnership with{" "}
                    {leadingBatter?.runs || 0} runs.
                  </p>
                </div>
              </div>

              <div className="analytics-insight-note">
                <ShieldAlert size={18} />
                <p>
                  This comparison uses the two active batters and the current
                  bowler supplied by the backend. Historical player comparisons
                  require complete player statistics from the backend.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* GEMINI AI MATCH BRAIN ANALYSIS */}
        {(showAll || showAIAnalysis) && (
          <section className="next-ball-card">
            <div className="next-ball-icon">
              <Sparkles size={27} />
            </div>

            <div className="next-ball-content">
              <div className="next-ball-label">
                GEMINI AI · MATCH BRAIN ANALYSIS
              </div>

              <h3>
                {aiAnalysisLoading
                  ? "Gemini is analyzing the match..."
                  : aiAnalysis?.headline || "AI Match Brain"}
              </h3>

              {aiAnalysisLoading && (
                <p>
                  Analyzing the current score, run rate, wickets,
                  momentum and match situation.
                </p>
              )}

              {aiAnalysisError && <p>{aiAnalysisError}</p>}

              {aiAnalysis && !aiAnalysisLoading && (
                <>
                  <p>
                    <strong>Match Situation:</strong>{" "}
                    {aiAnalysis.situation}
                  </p>
                  <p>
                    <strong>Strengths:</strong>{" "}
                    {aiAnalysis.strengths}
                  </p>
                  <p>
                    <strong>Risks:</strong> {aiAnalysis.risks}
                  </p>
                  <p>
                    <strong>AI Strategy:</strong>{" "}
                    {aiAnalysis.strategy}
                  </p>
                  <p>
                    <strong>Turning Point:</strong>{" "}
                    {aiAnalysis.turningPoint}
                  </p>
                  <p>
                    <strong>Projected Score:</strong>{" "}
                    {aiAnalysis.projectedScore ?? "--"}
                  </p>
                  <p>
                    <strong>Pressure:</strong>{" "}
                    {aiAnalysis.pressure || "--"}
                  </p>
                  <p>
                    <strong>Momentum:</strong>{" "}
                    {aiAnalysis.momentum ?? "--"}/100
                  </p>
                  <p>
                    <strong>Batting Team Win Estimate:</strong>{" "}
                    {aiAnalysis.winProbability?.battingTeam ?? "--"}%
                  </p>
                  <p>
                    <strong>Opponent Win Estimate:</strong>{" "}
                    {aiAnalysis.winProbability?.opponentTeam ?? "--"}%
                  </p>
                  {aiAnalysis.note && <small>{aiAnalysis.note}</small>}
                </>
              )}

              <button
                onClick={fetchAIAnalysis}
                disabled={aiAnalysisLoading}
                style={{
                  marginTop: "15px",
                  padding: "10px 16px",
                  borderRadius: "8px",
                  cursor: aiAnalysisLoading ? "not-allowed" : "pointer",
                }}
              >
                <RefreshCw
                  size={14}
                  style={{
                    marginRight: "7px",
                    verticalAlign: "middle",
                  }}
                />
                {aiAnalysisLoading
                  ? "Analyzing..."
                  : "Refresh AI Analysis"}
              </button>
            </div>

            <div className="next-ball-badge">
              <Zap size={20} />
              AI
            </div>
          </section>
        )}

        {/* NEXT BALL PREDICTION */}
        {(showAll || showPrediction) && (
          <section className="next-ball-card">
            <div className="next-ball-icon">
              <Sparkles size={27} />
            </div>

            <div className="next-ball-content">
              <div className="next-ball-label">
                GEMINI AI · NEXT BALL PREVIEW
              </div>

              <h3>{nextBall.predictedDelivery}</h3>
              <p>{nextBall.prediction}</p>

              <small>
                Prediction only · Actual next delivery may differ
              </small>
            </div>

            <div className="next-ball-badge">
              <Zap size={20} />
              AI
            </div>
          </section>
        )}

        {/* LATEST DELIVERY */}
        {(showAll || showCommentary) && (
          <section className="latest-delivery-card">
            <div className="latest-delivery-top">
              <div>
                <span className="latest-label">LATEST DELIVERY</span>
                <h3>
                  Over {latestBall?.over || match?.overs || "--"}
                </h3>
              </div>

              <span className="latest-live">● LIVE</span>
            </div>

            <p className="latest-commentary">
              {aiCommentary ||
                latestBall?.commentary ||
                "Waiting for the next delivery..."}
            </p>

            <div className="latest-players">
              <span>
                🏏 {latestBall?.striker ||
                  match?.striker?.name ||
                  "Batter"}
              </span>

              <span>
                🎯 {latestBall?.bowler ||
                  match?.bowler?.name ||
                  "Bowler"}
              </span>
            </div>
          </section>
        )}

        {/* BALL BY BALL COMMENTARY */}
        {(showAll || showCommentary) && (
          <CommentarySection
            balls={displayBalls}
            battingTeam={match?.battingTeam || "India"}
            currentRunRate={match?.currentRunRate || 0}
          />
        )}

        {/* FAN CHAT */}
{showFanChat && (
  <section className="kb-fanchat" ref={fanChatRef}>
    <div className="kb-fanchat-heading">
      <div>
        <span className="kb-fanchat-eyebrow">
          KRIKBUZZ COMMUNITY
        </span>
        <h2>
          <MessageSquare size={22} /> Fan Chat
        </h2>
        <p>Share your cricket reactions with other fans.</p>
      </div>

      <span className="kb-fanchat-live">● LIVE CHAT</span>
    </div>

    <div className="kb-fanchat-score">
      <div>
        <small>{match?.battingTeam || "Batting Team"}</small>
        <strong>
          {match?.runs ?? 0}/{match?.wickets ?? 0}
        </strong>
      </div>
      <span>{match?.overs || "0.0"} Overs</span>
      <span>RR {match?.currentRunRate?.toFixed(2) ?? "0.00"}</span>
    </div>

    <label className="kb-fanchat-name">
      Your fan name
      <input
        value={fanChatName}
        onChange={(event) => setFanChatName(event.target.value)}
        placeholder="Enter your name"
        maxLength={24}
      />
    </label>

    <div className="kb-fanchat-messages">
      {fanChatMessages.map((message) => (
        <div className="kb-fanchat-message" key={message.id}>
          <div className="kb-fanchat-avatar">
            {message.avatar}
          </div>

          <div className="kb-fanchat-message-body">
            <div className="kb-fanchat-message-meta">
              <strong>{message.name}</strong>
              <time>{message.time}</time>
            </div>
            <p>{message.text}</p>
          </div>
        </div>
      ))}
    </div>

    <div className="kb-fanchat-quick">
      {["🏏 What a shot!", "🔥 Big over!", "👏 Great bowling!", "😮 Amazing!"].map(
        (message) => (
          <button
            type="button"
            key={message}
            onClick={() => sendFanChatMessage(message)}
          >
            {message}
          </button>
        )
      )}
    </div>

    <form
      className="kb-fanchat-compose"
      onSubmit={(event) => {
        event.preventDefault();
        sendFanChatMessage();
      }}
    >
      <input
        value={fanChatDraft}
        onChange={(event) => setFanChatDraft(event.target.value)}
        placeholder="Type your cricket message..."
        maxLength={300}
      />

      <button type="submit" disabled={!fanChatDraft.trim()}>
        Send <MessageSquare size={16} />
      </button>
    </form>

    <small className="kb-fanchat-note">
      Local demo chat. Messages are not yet shared between users.
    </small>
  </section>
)}

{/* ASK THE MATCH AI CHATBOT */}
{showAskMatch && (
  <section className="kb-askmatch" style={{
    background: "linear-gradient(145deg, #111d31, #0b1423)",
    border: "1px solid rgba(111, 139, 180, 0.25)",
    borderRadius: "18px",
    padding: "22px",
    color: "#edf4ff",
    boxShadow: "0 18px 45px rgba(0,0,0,0.18)",
  }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "14px", flexWrap: "wrap", marginBottom: "18px" }}>
      <div>
        <span style={{ color: "#55e6ad", fontSize: "11px", fontWeight: 800, letterSpacing: "1.5px" }}>KRIKBUZZ AI ASSISTANT</span>
        <h2 style={{ margin: "7px 0", display: "flex", alignItems: "center", gap: "10px", fontSize: "25px" }}>
          <Sparkles size={24} color="#8c9cff" /> Ask the Match
        </h2>
        <p style={{ margin: 0, color: "#9eacc2", lineHeight: 1.6 }}>Your cricket knowledge companion, powered by Gemini AI.</p>
      </div>
      <span style={{ border: "1px solid rgba(85,230,173,.35)", color: "#55e6ad", borderRadius: "30px", padding: "7px 12px", fontSize: "11px", fontWeight: 800 }}>● GEMINI AI</span>
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "10px", padding: "14px", marginBottom: "16px", background: "rgba(255,255,255,.045)", border: "1px solid rgba(255,255,255,.07)", borderRadius: "12px" }}>
      <div><small style={{ display: "block", color: "#8e9bb0" }}>CURRENT MATCH</small><strong>{match?.team1 || "India"} vs {match?.team2 || "Australia"}</strong></div>
      <div><small style={{ display: "block", color: "#8e9bb0" }}>SCORE</small><strong style={{ color: "#fff", fontSize: "20px" }}>{match ? `${match.runs}/${match.wickets}` : "--"}</strong></div>
      <div><small style={{ display: "block", color: "#8e9bb0" }}>OVERS</small><strong>{match?.overs || "0.0"}</strong></div>
      <div><small style={{ display: "block", color: "#8e9bb0" }}>RUN RATE</small><strong>{match?.currentRunRate?.toFixed(2) ?? "0.00"}</strong></div>
    </div>

    <div style={{ background: "rgba(4,10,20,.48)", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "14px", minHeight: "300px", maxHeight: "480px", overflowY: "auto" }}>
      {askMatchMessages.map((message) => (
        <div key={message.id} style={{ display: "flex", justifyContent: message.role === "user" ? "flex-end" : "flex-start", marginBottom: "14px" }}>
          <div style={{ maxWidth: " min(88%, 680px)", background: message.role === "user" ? "#2459a8" : "#18263b", border: "1px solid rgba(255,255,255,.08)", borderRadius: message.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px", padding: "12px 14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "18px", marginBottom: "7px", fontSize: "11px", color: message.role === "user" ? "#dceaff" : "#65e5b1" }}>
              <strong>{message.role === "user" ? "YOU" : "KRIKBUZZ AI"}</strong>
              <time style={{ color: "#a8b5c8" }}>{message.time}</time>
            </div>
            <p style={{ margin: 0, whiteSpace: "pre-wrap", lineHeight: 1.65, overflowWrap: "anywhere" }}>{message.text}</p>
          </div>
        </div>
      ))}
      {askMatchLoading && (
        <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: "12px" }}>
          <div style={{ background: "#18263b", borderRadius: "12px", padding: "12px 15px", color: "#aebbd0" }}>
            <Sparkles size={15} style={{ verticalAlign: "middle", marginRight: "8px" }} /> Krikbuzz AI is thinking...
          </div>
        </div>
      )}
      <div ref={askMatchMessagesEndRef} />
    </div>

    {askMatchError && (
      <div role="alert" style={{ marginTop: "12px", padding: "11px 13px", borderRadius: "9px", background: "rgba(255,90,90,.10)", border: "1px solid rgba(255,90,90,.28)", color: "#ffaaaa", fontSize: "13px" }}>
        {askMatchError}
      </div>
    )}

    <div style={{ margin: "16px 0 10px", color: "#9eacc2", fontSize: "12px", fontWeight: 700 }}>TRY ASKING</div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "15px" }}>
      {["Explain the current match situation", "What is the run rate?", "Who are the current batters?", "How can the batting team improve?"].map((prompt) => (
        <button key={prompt} type="button" disabled={askMatchLoading} onClick={() => sendAskMatchMessage(prompt)} style={{ border: "1px solid rgba(140,156,255,.28)", background: "rgba(100,120,190,.10)", color: "#cbd6ff", borderRadius: "20px", padding: "8px 12px", cursor: askMatchLoading ? "not-allowed" : "pointer", fontSize: "12px" }}>
          {prompt}
        </button>
      ))}
    </div>

    <form onSubmit={(event) => { event.preventDefault(); void sendAskMatchMessage(); }} style={{ display: "flex", gap: "9px", alignItems: "stretch" }}>
      <input
        value={askMatchDraft}
        onChange={(event) => setAskMatchDraft(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendAskMatchMessage(); } }}
        placeholder="Ask anything about cricket or this match..."
        maxLength={1000}
        disabled={askMatchLoading}
        aria-label="Ask Krikbuzz AI a question"
        style={{ flex: 1, minWidth: 0, border: "1px solid rgba(150,170,205,.25)", background: "#0b1423", color: "#fff", borderRadius: "10px", padding: "13px 14px", outline: "none" }}
      />
      <button type="submit" disabled={!askMatchDraft.trim() || askMatchLoading} style={{ border: 0, borderRadius: "10px", padding: "0 18px", background: !askMatchDraft.trim() || askMatchLoading ? "#40516b" : "#3478e5", color: "white", fontWeight: 800, cursor: !askMatchDraft.trim() || askMatchLoading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
        {askMatchLoading ? "Wait..." : "Ask"} <MessageSquare size={16} />
      </button>
    </form>
    <small style={{ display: "block", color: "#8291a8", marginTop: "11px", lineHeight: 1.5 }}>Current-match answers use the match data supplied by your demo backend. The displayed match is simulated, not a confirmed real-world live fixture.</small>
  </section>
)}

        <footer className="krik-footer">
          KRIKBUZZ AI · INTELLIGENT CRICKET UNIVERSE
        </footer>
      </main>
    </div>
  );
}

export default App;
