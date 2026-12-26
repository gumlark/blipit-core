import { useState } from "react";
import {
  AdvancedSeed,
  Steps,
  WizardActions,
  WizardPage,
  WizardStyles,
} from "@gumlark/blipit-components/game";
import { Example } from "./Example";

export default { title: "Leagues/Setup" };

const steps = ["Teams", "Review"];
const seeds = ["Harbor", "Summit", "Grove"];

export const RoutedWizard = {
  render: function Demo() {
    const [step, go] = useState(0);
    const [seed, change] = useState(seeds[0]);
    const [result, finish] = useState("");
    const invalid = !seed.trim();
    const reviewing = step === 1;
    return (
      <Example
        name="WizardPage"
        title="League setup page"
        description="Open Advanced to change the season seed. Review the setup, then use Back or select the Teams step."
        code={
          'import { WizardPage, WizardActions, Steps, AdvancedSeed } from "@gumlark/blipit-components/game";\n<WizardPage title="New League" stepKey={step} onClose={leave}\n  steps={<Steps steps={labels} position={step} onBack={go} />}\n  actions={<WizardActions onBack={back} onNext={next} nextDisabled={!valid} />}>\n  <AdvancedSeed value={seed} onChange={setSeed} onRandomize={reroll} />\n</WizardPage>'
        }
        note="Use a distinct key for each step. Keep validation, route changes and draft persistence in the game. Test at 320px with doubled text and a keyboard."
      >
        {result ? (
          <>
            <p role="status">{result}</p>
            <button
              type="button"
              className="action"
              onClick={() => {
                go(0);
                finish("");
              }}
            >
              Reopen setup
            </button>
          </>
        ) : (
          <WizardPage
            title="New League"
            stepKey={step}
            counter={step + 1 + " of " + steps.length}
            onClose={() => finish("Setup closed.")}
            steps={<Steps steps={steps} position={step} onBack={go} />}
            actions={
              <WizardActions
                backDisabled={!reviewing}
                onBack={() => go(0)}
                nextDisabled={invalid}
                onNext={() =>
                  reviewing ? finish("Sample league created with seed " + seed + ".") : go(1)
                }
                nextLabel={reviewing ? "Create League" : "Next →"}
              />
            }
          >
            <WizardStyles.StepTitle>{steps[step]}</WizardStyles.StepTitle>
            {reviewing ? (
              <p>Eight generated clubs · Seed {seed}</p>
            ) : (
              <>
                <p>Generate eight clubs for a new season.</p>
                <AdvancedSeed
                  value={seed}
                  onChange={change}
                  onRandomize={() => change(seeds[(seeds.indexOf(seed) + 1) % seeds.length])}
                  randomizeLabel="Re-roll master seed"
                  invalid={invalid}
                  describedBy={invalid ? "seed-error" : undefined}
                  hint="Use the same seed, clubs and settings to repeat a season."
                />
                {invalid && (
                  <p id="seed-error" role="alert">
                    Enter a master seed or choose Re-roll.
                  </p>
                )}
              </>
            )}
          </WizardPage>
        )}
      </Example>
    );
  },
};
