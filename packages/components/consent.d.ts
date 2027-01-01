export type ConsentAnswer = "yes" | "no" | "off";
export declare function consentMarkup(options?: {
  mode?: "counts" | "recording";
  preview?: boolean;
}): string;
export declare function bindConsent(
  root: HTMLElement,
  answer: (value: ConsentAnswer) => void,
): () => void;
