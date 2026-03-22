import {
  polar,
  hourToAngle,
  arcDuration,
  buildArcPath,
  buildHourTicks,
  fmt,
} from "../utils/geometry"
import { CX, CY, R_OUTER, R_INNER, R_HIT } from "../constants"

const HOUR_TICKS = buildHourTicks() // static, computed once

/**
 * Renders the 24-hour SVG clock with all session arcs, ticks, labels,
 * drag handles, and the delete button for the selected session.
 *
 * All interaction callbacks come from useClockDrag; this component is pure UI.
 */
export const ClockCanvas = ({
  sessions,
  sections,
  selectedId,
  hoveredId,
  svgRef,
  onSvgMouseDown,
  onBeginMove,
  onBeginResize,
  onSelectSession,
  onDeleteSession,
  hoverHandlers,
}) => {
  const sectionOf = sectionId =>
    sections.find(s => s.id === sectionId) ?? { label: "?", color: "#888" }

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 480 480"
      width="500"
      height="500"
      onMouseDown={onSvgMouseDown}
      style={{ userSelect: "none", overflow: "visible", display: "block" }}
    >
      {/* ── Decorative outer rings ── */}
      <circle
        cx={CX}
        cy={CY}
        r={R_OUTER + 30}
        fill="none"
        stroke="rgba(255,255,255,0.025)"
        strokeWidth="1"
      />
      <circle
        cx={CX}
        cy={CY}
        r={R_OUTER + 15}
        fill="none"
        stroke="rgba(255,255,255,0.04)"
        strokeWidth="0.5"
      />

      {/* ── Clickable donut background ── */}
      <path
        className="hour-ring"
        d={buildArcPath(0, 0, R_OUTER, R_INNER, 0)}
        fill="rgba(255,255,255,0.022)"
        stroke="none"
        style={{ cursor: "crosshair" }}
      />

      {/* ── Hour grid lines ── */}
      {HOUR_TICKS.map(({ hour, isMajor, inner, outer }) => (
        <line
          key={hour}
          x1={inner.x}
          y1={inner.y}
          x2={outer.x}
          y2={outer.y}
          stroke={isMajor ? "rgba(255,255,255,0.13)" : "rgba(255,255,255,0.045)"}
          strokeWidth={isMajor ? 1 : 0.5}
          style={{ pointerEvents: "none" }}
        />
      ))}

      {/* ── Hour number labels ── */}
      {HOUR_TICKS.map(({ hour, isMajor, label }) => (
        <text
          key={hour}
          x={label.x}
          y={label.y}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={isMajor ? 14 : 11}
          fontWeight={isMajor ? "500" : "400"}
          fill={isMajor ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.38)"}
          fontFamily="'DM Mono', monospace"
          style={{ pointerEvents: "none", userSelect: "none" }}
        >
          {hour}
        </text>
      ))}

      {/* ── Inner circle fill ── */}
      <circle
        cx={CX}
        cy={CY}
        r={R_INNER}
        fill="rgba(0,0,0,0.5)"
        stroke="rgba(255,255,255,0.06)"
        strokeWidth="1"
      />

      {/* ── Session arcs ── */}
      {sessions.map(ss => {
        const sec = sectionOf(ss.sectionId)
        const isSel = selectedId === ss.id
        const isHov = hoveredId === ss.id
        const dur = arcDuration(ss.startHour, ss.endHour)
        const midA = hourToAngle(ss.startHour + dur / 2)
        const midP = polar(midA, (R_INNER + R_OUTER) / 2)

        // Start / end handle positions
        const sHandlePos = polar(hourToAngle(ss.startHour), (R_INNER + R_OUTER) / 2)
        const eHandlePos = polar(hourToAngle(ss.endHour), (R_INNER + R_OUTER) / 2)

        // Visual arc (pointer-events: none — hit area handles mouse)
        const visPath = buildArcPath(ss.startHour, ss.endHour, R_OUTER, R_INNER, 2)
        // Oversized transparent hit area prevents flicker at anti-aliased edges
        const hitPath = buildArcPath(ss.startHour, ss.endHour, R_OUTER + 6, R_INNER - 6, 0)

        const glow = isSel
          ? `drop-shadow(0 0 14px ${sec.color}88)`
          : isHov
            ? `drop-shadow(0 0 7px ${sec.color}55)`
            : "none"

        return (
          <g key={ss.id}>
            {/* Visual arc */}
            <path
              d={visPath}
              fill={isSel || isHov ? sec.color : sec.color + "bb"}
              stroke={isSel ? "rgba(255,255,255,0.5)" : "none"}
              strokeWidth={isSel ? 1.5 : 0}
              style={{
                filter: glow,
                transition: "fill 0.12s, filter 0.12s",
                pointerEvents: "none",
              }}
            />

            {/* Hit area — receives all mouse events */}
            <path
              className="block-arc"
              d={hitPath}
              fill="transparent"
              stroke="none"
              onMouseDown={e => onBeginMove(e, ss.id)}
              onClick={e => {
                e.stopPropagation()
                onSelectSession(ss.id)
              }}
              {...hoverHandlers(ss.id, sec, ss)}
            />

            {/* Section label inside arc */}
            {dur >= 1.5 && (
              <text
                x={midP.x}
                y={midP.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={dur >= 3 ? 13 : 10}
                fontWeight="500"
                fill="white"
                fontFamily="'DM Sans', system-ui, sans-serif"
                style={{ pointerEvents: "none", userSelect: "none" }}
              >
                {sec.label}
              </text>
            )}

            {/* Resize handles + delete button (selected only) */}
            {isSel && (
              <>
                {/* Start handle */}
                <circle
                  className="drag-hdl"
                  cx={sHandlePos.x}
                  cy={sHandlePos.y}
                  r={R_HIT}
                  fill="white"
                  stroke={sec.color}
                  strokeWidth="2.5"
                  style={{ filter: `drop-shadow(0 0 5px ${sec.color})`, cursor: "ew-resize" }}
                  onMouseDown={e => onBeginResize(e, ss.id, "start")}
                />
                <text
                  x={sHandlePos.x}
                  y={sHandlePos.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="7"
                  fontWeight="700"
                  fill={sec.color}
                  style={{ pointerEvents: "none", userSelect: "none" }}
                >
                  S
                </text>

                {/* End handle */}
                <circle
                  className="drag-hdl"
                  cx={eHandlePos.x}
                  cy={eHandlePos.y}
                  r={R_HIT}
                  fill="white"
                  stroke={sec.color}
                  strokeWidth="2.5"
                  style={{ filter: `drop-shadow(0 0 5px ${sec.color})`, cursor: "ew-resize" }}
                  onMouseDown={e => onBeginResize(e, ss.id, "end")}
                />
                <text
                  x={eHandlePos.x}
                  y={eHandlePos.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="7"
                  fontWeight="700"
                  fill={sec.color}
                  style={{ pointerEvents: "none", userSelect: "none" }}
                >
                  E
                </text>

                {/* Delete button — just outside the outer ring at mid-angle */}
                {(() => {
                  const delPos = polar(midA, R_OUTER + 34)
                  return (
                    <g
                      onClick={e => {
                        e.stopPropagation()
                        onDeleteSession(ss.id)
                      }}
                      style={{ cursor: "pointer" }}
                    >
                      <circle
                        cx={delPos.x}
                        cy={delPos.y}
                        r={11}
                        fill="#1a1a2e"
                        stroke={sec.color}
                        strokeWidth="1.5"
                        style={{ filter: `drop-shadow(0 0 4px ${sec.color}66)` }}
                      />
                      <text
                        x={delPos.x}
                        y={delPos.y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="11"
                        fill={sec.color}
                        style={{ userSelect: "none" }}
                      >
                        ✕
                      </text>
                    </g>
                  )
                })()}
              </>
            )}
          </g>
        )
      })}

      {/* ── Center info ── */}
      <text
        x={CX}
        y={CY - 8}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize="11"
        fill="rgba(255,255,255,0.2)"
        fontFamily="'DM Sans', system-ui, sans-serif"
        style={{ pointerEvents: "none" }}
      >
        {sessions.length} session{sessions.length !== 1 ? "s" : ""}
      </text>
      <text
        x={CX}
        y={CY + 9}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize="9"
        fill="rgba(255,255,255,0.09)"
        fontFamily="'DM Sans', system-ui, sans-serif"
        style={{ pointerEvents: "none" }}
      >
        click ring to add
      </text>
    </svg>
  )
}
