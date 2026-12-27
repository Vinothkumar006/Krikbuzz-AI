
import { useState } from "react";
import {
  Mic2,
  Sparkles,
  Zap,
  CircleDot,
  Trophy,
  ShieldAlert,
  Activity,
  TrendingUp,
} from "lucide-react";
import "./CommentarySection.css";

type Ball = {
  sequence?: number;
  over?: string;
  runs?: number;
  wicket?: boolean;
  result?: string;
  commentary?: string;
  timestamp?: string;
};

type Props = {
  balls: Ball[];
  battingTeam?: string;
  currentRunRate?: number;
};

type Filter = "ALL" | "FOURS" | "SIXES" | "WICKETS" | "KEY";

function getType(ball: Ball) {
  const result = (ball.result || "").toUpperCase();

  if (ball.wicket || result.includes("WICKET")) return "WICKET";
  if (result.includes("SIX") || ball.runs === 6) return "SIX";
  if (result.includes("FOUR") || ball.runs === 4) return "FOUR";
  if (ball.runs === 0) return "DOT";
  return "RUN";
}

function getIcon(type: string) {
  if (type === "WICKET") return <ShieldAlert size={22} />;
  if (type === "SIX") return <Zap size={22} />;
  if (type === "FOUR") return <TrendingUp size={22} />;
  if (type === "DOT") return <CircleDot size={22} />;
  return <Activity size={22} />;
}

function getCommentary(ball: Ball, type: string) {
  if (ball.commentary) return ball.commentary;

  if (type === "WICKET") return "OUT! A brilliant delivery. The batter is dismissed!";
  if (type === "SIX") return "SIX! What a powerful hit. The ball sails over the boundary!";
  if (type === "FOUR") return "FOUR! A beautiful shot through the gap. The ball races to the boundary!";
  if (type === "DOT") return "Excellent delivery. The bowler keeps the batter quiet.";
  return `${ball.runs || 0} run${ball.runs === 1 ? "" : "s"} taken. The match moves forward.`;
}

export default function CommentarySection({
  balls,
  battingTeam = "India",
  currentRunRate = 0,
}: Props) {
  const [filter, setFilter] = useState<Filter>("ALL");

  const latest = balls[0];
  const latestType = latest ? getType(latest) : "RUN";

  const filteredBalls = balls.filter((ball) => {
    const type = getType(ball);

    if (filter === "FOURS") return type === "FOUR";
    if (filter === "SIXES") return type === "SIX";
    if (filter === "WICKETS") return type === "WICKET";
    if (filter === "KEY") return ["FOUR", "SIX", "WICKET"].includes(type);

    return true;
  });

  const tabs: { label: string; value: Filter }[] = [
    { label: "All Balls", value: "ALL" },
    { label: "Fours", value: "FOURS" },
    { label: "Sixes", value: "SIXES" },
    { label: "Wickets", value: "WICKETS" },
    { label: "Key Moments", value: "KEY" },
  ];

  return (
    <section className="ai-commentary">

      <div className="commentary-heading">
        <div className="commentary-title-wrap">
          <div className="commentary-mic">
            <Mic2 size={28} />
          </div>

          <div>
            <h2>
              Live <span>Commentary</span>
            </h2>
            <p>Ball-by-ball action, powered by AI</p>
          </div>
        </div>

        <div className="commentary-live">
          <span className="live-pulse" />
          LIVE
        </div>
      </div>

      {latest && (
        <div className={`featured-commentary ${latestType.toLowerCase()}`}>
          <div className="featured-left">
            <div className="featured-over">
              OVER {latest.over || "--"}
            </div>

            <div className="featured-result">
              {latestType === "WICKET"
                ? "WICKET!"
                : latestType === "SIX"
                ? "SIX!"
                : latestType === "FOUR"
                ? "FOUR!"
                : latestType === "DOT"
                ? "DOT BALL"
                : `${latest.runs || 0} RUN`}
            </div>
          </div>

          <div className="featured-divider" />

          <div className="featured-content">
            <div className="featured-label">
              <Sparkles size={16} />
              LATEST DELIVERY
            </div>

            <h3>{getCommentary(latest, latestType)}</h3>

            <p>
              Every delivery matters. Follow the action as it unfolds
              with intelligent match commentary.
            </p>
          </div>

          <div className="featured-ball">
            {getIcon(latestType)}
            <span>
              {latestType === "WICKET"
                ? "OUT"
                : latestType === "SIX"
                ? "6"
                : latestType === "FOUR"
                ? "4"
                : latest.runs || 0}
            </span>
          </div>
        </div>
      )}

      <div className="commentary-filters">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            className={filter === tab.value ? "active" : ""}
            onClick={() => setFilter(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="commentary-feed">
        <div className="feed-topline">
          <div>
            <h3>Delivery Timeline</h3>
            <p>Every ball. Every moment. Every turning point.</p>
          </div>

          <div className="feed-count">
            {filteredBalls.length} BALLS
          </div>
        </div>

        {filteredBalls.length === 0 && (
          <div className="empty-commentary">
            No deliveries in this category yet.
          </div>
        )}

        {filteredBalls.map((ball, index) => {
          const type = getType(ball);

          return (
            <div
              className={`commentary-row ${type.toLowerCase()}`}
              key={ball.sequence ?? `${ball.over}-${index}`}
            >
              <div className="delivery-icon">
                {getIcon(type)}
                <span>{ball.runs || 0}</span>
              </div>

              <div className="delivery-over">
                {ball.over || "--"}
              </div>

              <div className="delivery-detail">
                <div className="delivery-badge">
                  {type === "DOT"
                    ? "DOT BALL"
                    : type === "RUN"
                    ? `${ball.runs || 0} RUN`
                    : type}
                </div>

                <p>{getCommentary(ball, type)}</p>
              </div>

              <div className="delivery-status">
                <span className="delivery-live-dot" />
                LIVE
              </div>
            </div>
          );
        })}
      </div>

      <div className="ai-insight-footer">
        <div className="insight-icon">
          <Sparkles size={26} />
        </div>

        <div className="insight-text">
          <h3>AI Match Insight</h3>
          <p>
            {battingTeam} are scoring at a run rate of{" "}
            <strong>{currentRunRate.toFixed(2)}</strong>.
            Every delivery can change the momentum.
          </p>
        </div>
        

        <div className="insight-tag">
          <Trophy size={17} />
          AI INSIGHT
        </div>
      </div>

    </section>
  );
}
