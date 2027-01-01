// rrweb snapshots can include stylesheet rules, synthetic attributes and custom
// event payloads outside maskAttributeFn. Keep only structural and interaction data.
// Unknown plugins, compressed chunks and unsupported event types fail closed.
const tags = new Set(
  "html head body main section nav header footer aside article div span p h1 h2 h3 h4 h5 h6 a button input label select option textarea form table thead tbody tr td th ul ol li strong small em b i br img svg path g circle rect".split(
    " ",
  ),
);
const keys = new Set(
  "type id rootId parentId nextId previousId childNodes node texts attributes removes adds positions source x y timeOffset width height initialOffset left top isSVG isShadow isShadowHost isChecked isAttachIframe isBlocked".split(
    " ",
  ),
);
function structure(input: unknown): unknown {
  if (
    (typeof input === "number" && Number.isFinite(input)) ||
    typeof input === "boolean" ||
    input === null
  )
    return input;
  if (Array.isArray(input)) return input.map(structure);
  if (!input || typeof input !== "object") throw Error("opaque replay field");
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    if (key === "tagName") result.tagName = tags.has(value) ? value : "div";
    else if (key === "attributes" && !Array.isArray(value)) result.attributes = {};
    else if (key === "text" || key === "textContent") result[key] = "***";
    else if (keys.has(key)) result[key] = structure(value);
  }
  return result;
}
export function hockeySnapshots(input: unknown) {
  if (!Array.isArray(input)) return [];
  try {
    return input.flatMap(({ type, timestamp, data }) => {
      if (!Number.isSafeInteger(timestamp) || !Number.isSafeInteger(type)) return [];
      if (type === 4)
        return [
          {
            type,
            timestamp,
            data: {
              href: "https://benchboss.blipit.net/",
              width: Number(data.width) || 0,
              height: Number(data.height) || 0,
            },
          },
        ];
      if (type === 2 && data?.node?.type !== 0) return [];
      if (type === 3 && ![0, 1, 2, 3, 4, 5, 6].includes(data?.source)) return [];
      if (![0, 1, 2, 3].includes(type)) return [];
      return [{ type, timestamp, data: structure(data) }];
    });
  } catch {
    return [];
  }
}
