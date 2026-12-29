/** Only application constants may appear on the wire. Never copy a selector or element. */
export interface Diagnostics {
  /** Exact, static data-testid values on controls. */
  controls: readonly string[];
  /** Exact, static DOM ids for screen regions. */
  components: readonly string[];
}

const names = (list: readonly string[]) =>
  new Set(list.filter((value) => /^[a-z][a-z0-9_-]{0,63}$/.test(value)));

export function approvedSignals(policy?: Diagnostics) {
  const controls = names(policy?.controls ?? []);
  const components = names(policy?.components ?? []);

  function control(elements: unknown): string | undefined {
    if (!Array.isArray(elements)) return;
    for (const element of elements) {
      const value = element?.["attr__data-testid"];
      if (typeof value === "string" && controls.has(value)) return value;
    }
  }

  function component(selector: unknown): string | undefined {
    if (typeof selector !== "string") return;
    // web-vitals builds a short path from the closest ID to the target.
    const root = selector.split(">", 1)[0].trim();
    if (root.startsWith("#") && components.has(root.slice(1))) return root.slice(1);
  }

  function vitals(properties: Record<string, unknown>) {
    const values: Record<string, unknown> = {};
    for (const metric of ["FCP", "LCP", "CLS", "INP"]) {
      const key = `$web_vitals_${metric}_value`;
      const value = properties[key];
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) continue;
      values[key] = value;
      if (!components.size || metric === "FCP") continue;
      const field =
        metric === "INP" ? "interactionTarget" : metric === "CLS" ? "largestShiftTarget" : "target";
      const details = properties[`$web_vitals_${metric}_event`] as
        | { attribution?: Record<string, unknown> }
        | undefined;
      const name = component(details?.attribution?.[field]);
      if (name) values[`${metric.toLowerCase()}_component`] = name;
    }
    return Object.keys(values).length ? values : null;
  }

  return { clicks: controls.size > 0, attribution: components.size > 0, control, vitals };
}
