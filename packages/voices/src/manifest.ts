/** Walt Brannigan calls the play, Jim Calder adds color. */
export type Speaker = "play_by_play" | "color";
export const SPEAKERS: readonly Speaker[] = ["play_by_play", "color"];

/**
 * The list of a folder of recordings. A line on air is one or more recorded sentences, so a game
 * offers only words that somebody has really said.
 */
export interface VoiceManifest {
  /** Missing in lists made before this package. */
  format?: 1;
  /** The broadcasts these announcers work on, such as "television" and "radio". */
  styles: string[];
  /** Speaker to the words, as `keyOf` writes them, to the file's name without ".mp3". */
  clips: Record<Speaker, Record<string, string>>;
  /** More takes of exactly the same words, keyed like clips. */
  alternates?: Partial<Record<Speaker, Record<string, string[]>>>;
  /** Files of which one game needs only a few, such as players' names. They are saved last. */
  names?: string[];
}

/** Keep the starter independent of new names and alternate takes. */
export function starterOf({ styles, clips, names }: VoiceManifest): VoiceManifest {
  const rare = new Set(names);
  const common = (calls: Record<string, string>) =>
    Object.fromEntries(Object.entries(calls).filter(([, stem]) => !rare.has(stem)));
  return {
    styles,
    clips: { play_by_play: common(clips.play_by_play), color: common(clips.color) },
  };
}

/** Also keeps a list from pointing outside its folder. */
export const isStem = (value: unknown): value is string =>
  typeof value === "string" && /^[a-zA-Z0-9_-]+$/.test(value);

export const isManifest = (value: unknown): value is VoiceManifest => {
  const list = value as VoiceManifest | null;
  return (
    // A list of a later format may mean something else. Without it, the game goes on in text.
    (list?.format === undefined || list.format === 1) &&
    Array.isArray(list?.styles) &&
    !!list.clips?.play_by_play &&
    !!list.clips.color
  );
};
