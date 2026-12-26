import { forwardRef } from "react";
import { Progress } from "./styles.js";
export type StepProps = {
  steps: readonly string[];
  position: number;
  disabled?: boolean;
  onBack?: (index: number) => void;
  label?: string;
};
export const Steps = forwardRef<HTMLOListElement, StepProps>(function Steps(
  { steps, position, disabled, onBack, label = "League setup" },
  ref,
) {
  return (
    <Progress
      ref={ref}
      tabIndex={-1}
      aria-label={
        label + ", step " + (position + 1) + " of " + steps.length + ", " + steps[position]
      }
    >
      {steps.map((step, index) => (
        <li key={step} aria-current={index === position ? "step" : undefined}>
          {index < position && onBack ? (
            <button type="button" disabled={disabled} onClick={() => onBack(index)}>
              {step}
            </button>
          ) : (
            step
          )}
        </li>
      ))}
    </Progress>
  );
});
