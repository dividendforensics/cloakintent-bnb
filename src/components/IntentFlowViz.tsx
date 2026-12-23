import type { ConfidentialIntentPlan } from "../core/cloakEngine";
import { shortHex } from "../core/sha256";

interface IntentFlowVizProps {
  plan: ConfidentialIntentPlan;
  selectedIndex: number;
  onSelectChunk: (index: number) => void;
}

export function IntentFlowViz({ plan, selectedIndex, onSelectChunk }: IntentFlowVizProps) {
  const n = plan.chunks.length;
  const width = 920;
  const height = Math.max(250, 74 * n + 40);
  const midY = height / 2;
  const srcX = 105;
  const dstX = width - 105;
  const hopX = width / 2;
  const selected = plan.chunks[selectedIndex] ?? plan.chunks[0];

  return (
    <div className="panel" style={{ marginTop: 16 }}>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Interactive Multi-Hop Confidential Solver Flow</h2>
          <p className="panel-subtitle">
            Click any solver chunk below to inspect its stealth commitment, jittered deadline,
            replay-protection nonce, and exact slippage floor.
          </p>
        </div>
        <span className="badge badge-cyan">{n} UNLINKED HOPS</span>
      </div>

      <div className="svg-wrap">
        <svg viewBox={`0 0 ${width} ${height}`} className="flow-svg" role="img" aria-label="Confidential Intent Routing Graph">
          <defs>
            <linearGradient id="streamActive" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="50%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#f0b90b" />
            </linearGradient>
            <linearGradient id="streamIdle" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(148,163,184,0.35)" />
              <stop offset="100%" stopColor="rgba(148,163,184,0.18)" />
            </linearGradient>
          </defs>

          {plan.chunks.map((c, idx) => {
            const cy = 48 + idx * ((height - 96) / Math.max(1, n - 1));
            const isActive = idx === selectedIndex;
            const pathL = `M ${srcX + 68} ${midY} C ${srcX + 185} ${midY}, ${hopX - 195} ${cy}, ${hopX - 108} ${cy}`;
            const pathR = `M ${hopX + 108} ${cy} C ${hopX + 195} ${cy}, ${dstX - 185} ${midY}, ${dstX - 68} ${midY}`;

            return (
              <g key={c.chunkId} onClick={() => onSelectChunk(idx)} style={{ cursor: "pointer" }}>
                <path
                  d={pathL}
                  fill="none"
                  stroke={isActive ? "url(#streamActive)" : "url(#streamIdle)"}
                  strokeWidth={isActive ? 3.2 : 1.5}
                  strokeDasharray={isActive ? undefined : "5 5"}
                />
                <path
                  d={pathR}
                  fill="none"
                  stroke={isActive ? "url(#streamActive)" : "url(#streamIdle)"}
                  strokeWidth={isActive ? 3.2 : 1.5}
                  strokeDasharray={isActive ? undefined : "5 5"}
                />
                <rect
                  x={hopX - 108}
                  y={cy - 24}
                  width={216}
                  height={48}
                  rx={10}
                  fill={isActive ? "rgba(16, 185, 129, 0.16)" : "rgba(15, 23, 42, 0.9)"}
                  stroke={isActive ? "#f0b90b" : "rgba(148, 163, 184, 0.35)"}
                  strokeWidth={isActive ? 2 : 1}
                />
                <text
                  x={hopX}
                  y={cy - 4}
                  textAnchor="middle"
                  fill={isActive ? "#f0b90b" : "#e2e8f0"}
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="Inter, sans-serif"
                >
                  {`C${idx + 1}: ${c.amountFormatted} (${c.sharePct}%)`}
                </text>
                <text
                  x={hopX}
                  y={cy + 14}
                  textAnchor="middle"
                  fill={isActive ? "#67e8f9" : "#94a3b8"}
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`+T${c.deadlineOffsetSec}s · ${shortHex(c.stealthCommitment, 6, 4)}`}
                </text>
              </g>
            );
          })}

          {/* Origin Node */}
          <rect
            x={srcX - 72}
            y={midY - 38}
            width={144}
            height={76}
            rx={14}
            fill="rgba(16, 185, 129, 0.14)"
            stroke="#10b981"
            strokeWidth={2}
          />
          <text x={srcX} y={midY - 8} textAnchor="middle" fill="#10b981" fontSize="11" fontWeight="700">
            ORIGIN TREASURY
          </text>
          <text x={srcX} y={midY + 12} textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="800">
            {plan.originBlockchain.toUpperCase()} {plan.originSymbol}
          </text>
          <text x={srcX} y={midY + 28} textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
            {plan.totalAmountFormatted}
          </text>

          {/* Destination Node */}
          <rect
            x={dstX - 72}
            y={midY - 38}
            width={144}
            height={76}
            rx={14}
            fill="rgba(240, 185, 11, 0.14)"
            stroke="#f0b90b"
            strokeWidth={2}
          />
          <text x={dstX} y={midY - 8} textAnchor="middle" fill="#f0b90b" fontSize="11" fontWeight="700">
            BNB SETTLEMENT
          </text>
          <text x={dstX} y={midY + 12} textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="800">
            BSC {plan.destSymbol}
          </text>
          <text x={dstX} y={midY + 28} textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
            Chain ID 56 / 97
          </text>
        </svg>
      </div>

      <div className="chunk-inspector">
        <div className="kv-row">
          <span className="kv-key">Selected Chunk</span>
          <span className="kv-val" style={{ color: "var(--gold)" }}>
            #{selected.index + 1} · {selected.solverHopLabel} ({selected.amountFormatted})
          </span>
        </div>
        <div className="kv-row">
          <span className="kv-key">Stealth Commitment (SHA-256)</span>
          <span className="kv-val" style={{ color: "var(--cyan)" }}>
            0x{selected.stealthCommitment}
          </span>
        </div>
        <div className="kv-row">
          <span className="kv-key">Replay-Protection Nonce</span>
          <span className="kv-val">0x{selected.nonce}</span>
        </div>
        <div className="kv-row">
          <span className="kv-key">Jittered Deadline / Slippage Floor</span>
          <span className="kv-val" style={{ color: "var(--emerald)" }}>
            +T{selected.deadlineOffsetSec}s ({selected.deadlineIso}) · minOut {selected.minOutputMicro} micro
          </span>
        </div>
      </div>
    </div>
  );
}
