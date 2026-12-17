/**
 * Section 03 on /: the three stages, left to right, each a little larger than
 * the last, linked by dotted paths. Plan is a page of notes, Build a video frame
 * with a play button, Launch the same frame lifting off with an arrow. Drawn
 * inline (no image file), gold strokes on the dark band. The labels are real
 * text.
 */

const GROUND = 176;
const XS = [110, 300, 490];

function Plan({ x }: { x: number }) {
  const w = 46;
  const h = 58;
  const top = GROUND - h;
  return (
    <g>
      <rect x={x - w / 2} y={top} width={w} height={h} rx="6" />
      {[14, 26, 38].map((dy, i) => (
        <path key={dy} d={`M${x - 13} ${top + dy}H${x + (i === 2 ? 3 : 13)}`} />
      ))}
    </g>
  );
}

function Frame({ x, w, h, lift = 0 }: { x: number; w: number; h: number; lift?: number }) {
  const top = GROUND - h - lift;
  const cy = top + h / 2;
  return (
    <g>
      <rect x={x - w / 2} y={top} width={w} height={h} rx="10" />
      <path d={`M${x - 7} ${cy - 10}L${x + 11} ${cy}L${x - 7} ${cy + 10}Z`} />
    </g>
  );
}

export default function LaunchIllustration({ seasons }: { seasons: string[] }) {
  return (
    <svg
      className="d-harvest-art"
      viewBox="0 0 600 228"
      role="img"
      aria-label="Three stages: a plan, a video being built, and a channel launching"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* The path from idea to launch, dotted, under the three stages. */}
      <path d="M150 150C200 130 240 130 248 140M352 140C380 120 410 112 426 118" strokeWidth="2" strokeDasharray="0.1 9" />
      {/* The ground. */}
      <path d={`M24 ${GROUND}H576`} opacity="0.45" />
      <Plan x={XS[0]} />
      <Frame x={XS[1]} w={96} h={60} />
      <Frame x={XS[2]} w={120} h={74} lift={26} />
      {/* Lift-off: the trail under the launched frame and the arrow above it. */}
      <path d={`M${XS[2] - 30} ${GROUND - 4}v-14M${XS[2]} ${GROUND}v-20M${XS[2] + 30} ${GROUND - 4}v-14`} opacity="0.6" />
      <path d={`M${XS[2] + 72} ${GROUND - 90}l22 -22M${XS[2] + 80} ${GROUND - 112}h14v14`} />
      {XS.map((x, i) =>
        seasons[i] ? (
          <text key={x} x={x} y={210} textAnchor="middle" stroke="none" fill="currentColor">
            {seasons[i]}
          </text>
        ) : null
      )}
    </svg>
  );
}
