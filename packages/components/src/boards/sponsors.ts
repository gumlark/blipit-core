import type { Rect } from "./house.js";
/** Original, fictional sponsors for the wall and backstop boards. */
export interface Sponsor {
  name: string;
  line: string;
  ink: string;
  paper: string;
  font: string;
  /** Easy on the eye behind a pitch: neither pale nor full of white letters. */
  calm?: boolean;
}

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "Inter, 'Helvetica Neue', Arial, sans-serif";

export const SPONSORS: readonly Sponsor[] = [
  { name: "Pinwheel Coffee", line: "ROASTED DOWN THE STREET", ink: "#f4ead6", paper: "#3b2417", font: SERIF, calm: true },
  { name: "TALLOW & REED", line: "HARDWARE SINCE 1911", ink: "#1c2a44", paper: "#e9dfc6", font: SERIF },
  { name: "Bluebarrow", line: "HONEST ROOT BEER", ink: "#ffffff", paper: "#1d5a8f", font: SANS },
  { name: "OXBOW TIRE", line: "ROLL HOME SAFE", ink: "#f8d038", paper: "#1a1a1c", font: SANS, calm: true },
  { name: "Teasel Dairy", line: "ICE CREAM BY THE SCOOP", ink: "#8a2f1c", paper: "#f6d77a", font: SERIF },
  { name: "KESTREL AIR", line: "THREE FLIGHTS A DAY", ink: "#ffffff", paper: "#a12a33", font: SANS },
  { name: "Lumen County Credit Union", line: "NEIGHBORS FIRST", ink: "#ffffff", paper: "#1f6b4a", font: SANS },
  { name: "Whistlestop Hot Dogs", line: "MUSTARD ENCOURAGED", ink: "#fff3cf", paper: "#b5391f", font: SERIF, calm: true },
  { name: "HALF MOON LUMBER", line: "MEASURE TWICE", ink: "#f3efe4", paper: "#294334", font: SANS },
  { name: "Goldfinch Insurance", line: "JUST IN CASE", ink: "#20325a", paper: "#ffffff", font: SERIF },
  { name: "Quarry Street Books", line: "OPEN LATE", ink: "#f0e6d0", paper: "#45325e", font: SERIF, calm: true },
  { name: "BRIGHTWATER PLUMBING", line: "WE ANSWER THE PHONE", ink: "#ffffff", paper: "#20798b", font: SANS },
]; // prettier-ignore

export const drawSponsor = (g: CanvasRenderingContext2D, s: Sponsor, [x, y, w, h]: Rect): void => {
  if (!(w > 0 && h > 0)) return;
  g.save();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = s.paper;
  g.fillRect(x, y, w, h);
  g.strokeStyle = s.ink;
  g.globalAlpha = 0.55;
  g.lineWidth = h * 0.018;
  g.strokeRect(x + h * 0.07, y + h * 0.07, w - h * 0.14, h * 0.86);
  g.globalAlpha = 1;
  g.fillStyle = s.ink;
  let size = h * 0.44;
  g.font = `700 ${size}px ${s.font}`;
  const wide = g.measureText(s.name).width;
  if (wide > w * 0.86) size *= (w * 0.86) / wide;
  g.font = `700 ${size}px ${s.font}`;
  g.fillText(s.name, x + w / 2, y + h * 0.43);
  g.font = `600 ${h * 0.13}px ${SANS}`;
  g.fillText(s.line.split("").join("\u200a"), x + w / 2, y + h * 0.77, w * 0.9);
  g.restore();
};
