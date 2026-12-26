import { forwardRef } from "react";
import { Progress } from "./styles.js";
export type StepProps = {
  steps: readonly string[];
  position: number;
  disabled?: boolean;
  /** Allow arbitrary jumps in an editor. Wizards can restrict navigation with onBack. */
  onSelect?: (index: number) => void;
  onBack?: (index: number) => void;
  label?: string;
};
export const Steps = forwardRef<HTMLOListElement, StepProps>(function Steps(
  { steps, position, disabled, onBack, onSelect, label = "League setup" },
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
      {steps.map((step, index) => {
        const select = onSelect ?? (index < position ? onBack : undefined);
        return (
          <li key={step} aria-current={index === position ? "step" : undefined}>
            {select ? (
              <button type="button" disabled={disabled} onClick={() => select(index)}>
                {step}
              </button>
            ) : (
              step
            )}
          </li>
        );
      })}
    </Progress>
  );
});
