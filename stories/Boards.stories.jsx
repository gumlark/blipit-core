import { useEffect, useRef } from "react";
import {
  drawHouseSign,
  drawSponsor,
  HOUSE_SIGNS,
  HOUSE_SHAPE,
  HOUSE_LABELS,
  SPONSORS,
} from "@gumlark/blipit-components/boards";
import { Example } from "./Example";
export default { title: "Design/Boards" };
function Board({ sign, sponsor }) {
  const ref = useRef(null);
  const height = 160,
    width = Math.round(height * (sign ? HOUSE_SHAPE[sign] : 5));
  const label = sign ? HOUSE_LABELS[sign] : sponsor.name + " · " + sponsor.line;
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    if (sign) drawHouseSign(g, sign, [0, 0, width, height]);
    else drawSponsor(g, sponsor, [0, 0, width, height]);
  }, [sponsor, sign, width]);
  return (
    <figure style={{ margin: 0, minWidth: 0 }}>
      <canvas
        ref={ref}
        role="img"
        aria-label={label}
        width={width}
        height={height}
        style={{ width: "100%", display: "block" }}
      />
      <figcaption style={{ overflowWrap: "anywhere", marginTop: 6 }}>{label}</figcaption>
    </figure>
  );
}
export const Catalog = {
  render: () => (
    <Example
      from="components/boards"
      name="Boards"
      title="Stadium and arena signs"
      description="The same local artwork fits a ballpark or an ice rink. Use the muted variants behind live play."
      code={
        'import { drawHouseSign, HOUSE_SHAPE } from "@gumlark/blipit-components/boards";\nconst h = 160;\ndrawHouseSign(ctx, "gumlark", [0, 0, h * HOUSE_SHAPE.gumlark, h]);'
      }
      note="Fit physical boards to their intended aspect and keep the ball or puck visible. Each game owns the camera, lighting and board placement."
    >
      <h2>Studio signs</h2>
      <div className="grid">
        {HOUSE_SIGNS.map((sign) => (
          <Board key={sign} sign={sign} />
        ))}
      </div>
      <h2>Fictional sponsors</h2>
      <div className="grid">
        {SPONSORS.map((s) => (
          <Board key={s.name} sponsor={s} />
        ))}
      </div>
    </Example>
  ),
};
