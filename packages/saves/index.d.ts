export const extension: ".blipit";
export const maxFileBytes: number;
export type SaveKind = "progress" | "save" | "team" | "league" | "player" | "roster";
export interface ExpectedFile {
  game: string;
  kind: SaveKind;
  schemaVersion: number;
}
export interface FileStamp extends ExpectedFile {
  created: string;
}
export class SaveFileError extends Error {
  readonly code: "game" | "kind" | "version" | "format" | "size" | "damaged" | "codec";
  constructor(code: SaveFileError["code"], message: string);
}
export function encodeFile(
  input: ExpectedFile & { data: object },
): Promise<Uint8Array<ArrayBuffer>>;
export function inspectFile(input: Uint8Array | ArrayBuffer): Promise<FileStamp>;
export function decodeFile(
  input: Uint8Array | ArrayBuffer,
  expected: ExpectedFile,
): Promise<FileStamp & { data: unknown }>;
