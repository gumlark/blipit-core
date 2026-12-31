import type { VoiceManifest } from "./dist/manifest.js";

export interface PackInfo {
  name: string;
  version: string;
  files: number;
  bytes: number;
}

/** Joins the lists of several packs. Throws if two packs have different takes for one line. */
export function mergeManifests(manifests: readonly VoiceManifest[]): VoiceManifest;

/**
 * Copies the recordings of these packs and their joined list, `manifest.json`, into a folder of the
 * game's site. Files that are there with the same content are left alone, and nothing is deleted.
 */
export function copyVoices(options: {
  /** Folders of the installed packs, such as `node_modules/@gumlark/blipit-voices-baseball`. */
  packs: readonly (string | URL)[];
  to: string | URL;
  /** Goes on even when the folder's present list has lines that no pack has. */
  allowFewer?: boolean;
}): Promise<{
  packs: PackInfo[];
  copied: number;
  /** Recordings in the folder that no pack has. */
  unused: string[];
}>;

/**
 * Splits a folder of recordings with its `manifest.json` into pack folders, ready for `npm pack`:
 * the lines (`<game>`), the lines with a player's name (`<game>-names`) and the additional takes
 * (`<game>-extra`). File names stay the same.
 */
export function makePacks(options: {
  from: string | URL;
  /** An empty or new folder. */
  to: string | URL;
  game: "baseball" | "hockey";
  version: string;
  /** Last names. */
  names: readonly string[];
  /** The license of the recordings, as npm writes it. Packs default to private. */
  license: string;
  /** Prepare the approved GPL baseball recordings for a separate release. */
  releaseBaseball?: boolean;
}): Promise<PackInfo[]>;
