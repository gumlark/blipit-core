import { afterEach, describe, expect, it, vi } from "vitest";
import {
  drawHouseSign,
  drawSponsor,
  HOUSE_SHAPE,
  HOUSE_SIGNS,
  HOUSE_LABELS,
  SPONSORS,
  type HouseSign,
} from "@gumlark/blipit-components/boards";
/** A canvas that draws nothing and passes on the calls a test is about. */
const context = (heard: Record<string, (...args: never[]) => unknown>) =>
  new Proxy({} as CanvasRenderingContext2D, {
    get: (_, name) => {
      if (name in heard) return heard[name as string];
      if (name === "measureText") return (text: string) => ({ width: text.length * 60 });
      if (name === "createLinearGradient") return () => ({ addColorStop: () => {} });
      return () => {};
    },
    set: () => true,
  });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Legends board artwork", () => {
  it("say what they should", () => {
    vi.stubGlobal("Path2D", class {});
    const said: string[] = [];
    const g = context({ fillText: (text: string) => said.push(text) });
    for (const sign of HOUSE_SIGNS) drawHouseSign(g, sign, [0, 0, 1024, 204]);
    expect(said.join(" ")).toContain("YOUR AD COULD BE HERE hello@gumlark.com");
    expect(said.filter((text) => text === "VERTICO")).toHaveLength(2);
  });
  it("has its words in the middle", () => {
    vi.stubGlobal("Path2D", class {});
    const height = 200;
    const middleOf = (sign: HouseSign): number => {
      const [moves, scales, words]: number[][] = [[], [], []];
      const g = context({
        translate: (x: number) => moves!.push(x),
        scale: (x: number) => scales!.push(x),
        fillText: (_text: string, x: number) => words!.push(x),
      });
      drawHouseSign(g, sign, [0, 0, height * HOUSE_SHAPE[sign], height]);
      // The first of each places the whole sign. The wordmark is then drawn from its left end, 26
      // being the size of its trademark sign; the lark's logo from its middle.
      if (sign === "verticopolisPlate") return moves![1]! + (scales![1]! * (720 + 26 * 1.15)) / 2;
      return sign === "gumlarkPlate" ? moves![1]! : words![0]!;
    };
    for (const sign of ["verticopolisPlate", "gumlarkPlate", "yourAdPlate"] as const)
      expect(middleOf(sign) / (height * HOUSE_SHAPE[sign])).toBeCloseTo(0.5, 2);
  });

  it("keeps all sponsor copy, including Teasel Dairy, and isolates graphics state", () => {
    const said: string[] = [];
    const save = vi.fn(),
      restore = vi.fn();
    const ctx = context({ save, restore, fillText: (text: string) => said.push(text) });
    expect(SPONSORS).toHaveLength(12);
    expect(new Set(SPONSORS.map((s) => s.name)).size).toBe(12);
    for (const s of SPONSORS) drawSponsor(ctx, s, [2, 3, 480, 100]);
    expect(said).toContain("Teasel Dairy");
    expect(said.join(" ")).not.toMatch(/marigold/i);
    expect(said).toEqual(SPONSORS.flatMap((s) => [s.name, s.line.split("").join("\u200a")]));
    expect(save).toHaveBeenCalledTimes(SPONSORS.length);
    expect(restore).toHaveBeenCalledTimes(SPONSORS.length);
  });
  it("has a readable label and physical aspect for every house placement", () => {
    expect(HOUSE_SIGNS).toHaveLength(7);
    const save = vi.fn(),
      restore = vi.fn();
    const ctx = context({ save, restore });
    vi.stubGlobal("Path2D", class {});
    for (const id of HOUSE_SIGNS) {
      expect(HOUSE_LABELS[id]).toBeTruthy();
      expect(HOUSE_SHAPE[id]).toBeGreaterThan(1);
      drawHouseSign(ctx, id, [9, 16, 480, 100]);
      expect(save.mock.calls.length).toBe(restore.mock.calls.length);
    }
  });
});
