export interface Sport {
  readonly id: string;
  readonly name: string;
  readonly sport: string;
  readonly url: string;
}
export const sports: readonly Sport[];
export const portal: string;
export type TransferPair = { from: string; to: string };
export function transferPair(origin: string): TransferPair | null;
export type TransferStep = "ready" | "progress" | "confirmed" | "cancel";
export function transferMessage(
  type: TransferStep,
  payload?: string,
): {
  protocol: string;
  type: TransferStep;
  payload?: string;
};
export function matchesTransfer(
  event: MessageEvent,
  peer: Window | null,
  expectedOrigin: string,
  type: TransferStep,
): boolean;
export const maxBackupBytes: number;
export function encodeBackup(game: string, data: object): Promise<string>;
export function decodeBackup(
  file: string,
  game: string,
): Promise<{ created: string; data: unknown }>;
