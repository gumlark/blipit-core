import {
  type Key,
  type ReactNode,
  type Ref,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import Icon from "../Icon/index.js";
import { ModalCloseButton } from "../ModalShell/styles.js";
import { ActionButton, FieldHint, FieldLabel, SecondaryButton, SeedInput } from "./styles.js";
import {
  Actions,
  Body,
  Card,
  Disclosure,
  Footer,
  Header,
  Heading,
  Page,
  Scroller,
  SeedFields,
} from "./pageStyles.js";

export type WizardPageProps = {
  title: ReactNode;
  /** Use the step identity, even when conditional steps change its position. */
  stepKey: Key;
  counter?: ReactNode;
  onClose: () => void;
  closeLabel?: string;
  blocked?: boolean;
  steps?: ReactNode;
  children: ReactNode;
  className?: string;
  testId?: string;
  headingRef?: Ref<HTMLHeadingElement>;
} & ({ actions?: ReactNode; footer?: never } | { actions?: never; footer?: ReactNode });

/** A page inside the game's existing shell. Routing, validation and dialogs stay with the host. */
export function WizardPage({
  title,
  stepKey,
  counter,
  onClose,
  closeLabel = "Close",
  blocked = false,
  steps,
  children,
  actions,
  footer,
  className,
  testId,
  headingRef,
}: WizardPageProps) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  useImperativeHandle(headingRef, () => heading.current!, []);
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
    heading.current?.focus({ preventScroll: true });
  }, [stepKey]);
  const bottom = footer ?? actions;
  return (
    <Page
      className={className}
      data-testid={testId}
      aria-labelledby={id}
      onKeyDown={(event) => {
        if (
          event.key !== "Escape" ||
          event.defaultPrevented ||
          event.nativeEvent.isComposing ||
          event.ctrlKey ||
          event.altKey ||
          event.metaKey ||
          event.repeat
        )
          return;
        const target = event.target;
        if (
          !(target instanceof Element) ||
          !event.currentTarget.contains(target) ||
          target.closest(
            'dialog,[role="dialog"],[role="alertdialog"],select,[aria-expanded="true"]',
          )
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        if (!blocked) onClose();
      }}
    >
      <Card>
        <Scroller ref={scroll} tabIndex={blocked ? 0 : undefined}>
          <Header>
            <Heading ref={heading} id={id} tabIndex={-1}>
              {title}
              {counter != null && <> · {counter}</>}
            </Heading>
            <ModalCloseButton
              type="button"
              aria-label={closeLabel}
              disabled={blocked}
              onClick={onClose}
            >
              <Icon name="close" />
            </ModalCloseButton>
          </Header>
          <Body>
            {steps}
            {children}
          </Body>
        </Scroller>
        {bottom != null && <Footer>{bottom}</Footer>}
      </Card>
    </Page>
  );
}

export type WizardActionsProps = {
  onBack?: () => void;
  onNext: () => void;
  backDisabled?: boolean;
  nextDisabled?: boolean;
  busy?: boolean;
  backLabel?: ReactNode;
  nextLabel?: ReactNode;
  backTestId?: string;
  nextTestId?: string;
};

/** Busy actions retain focus while a request or a confirmation dialog is pending. */
export function WizardActions({
  onBack,
  onNext,
  busy = false,
  backDisabled = false,
  nextDisabled = false,
  backLabel = "← Back",
  nextLabel = "Next →",
  backTestId,
  nextTestId,
}: WizardActionsProps) {
  return (
    <Actions>
      <SecondaryButton
        type="button"
        disabled={!onBack || backDisabled}
        aria-disabled={busy || undefined}
        onClick={busy ? undefined : onBack}
        data-testid={backTestId}
      >
        {backLabel}
      </SecondaryButton>
      <ActionButton
        type="button"
        disabled={nextDisabled && !busy}
        aria-disabled={busy || undefined}
        onClick={busy ? undefined : onNext}
        data-testid={nextTestId}
      >
        {nextLabel}
      </ActionButton>
    </Actions>
  );
}

export type AdvancedProps = {
  children: ReactNode;
  summary?: ReactNode;
  defaultOpen?: boolean;
  invalid?: boolean;
  detailsRef?: Ref<HTMLDetailsElement>;
};

/** Keep native disclosure state during edits. A validation failure reveals the hidden fields. */
export function Advanced({
  children,
  summary = "Advanced",
  defaultOpen = false,
  invalid = false,
  detailsRef,
}: AdvancedProps) {
  const details = useRef<HTMLDetailsElement>(null);
  useImperativeHandle(detailsRef, () => details.current!, []);
  useLayoutEffect(() => {
    if (invalid && details.current) details.current.open = true;
  }, [invalid]);
  return (
    <Disclosure ref={details} open={defaultOpen || undefined}>
      <summary>{summary}</summary>
      {children}
    </Disclosure>
  );
}

export type AdvancedSeedProps = Omit<AdvancedProps, "children"> & {
  value: string;
  onChange?: (value: string) => void;
  onRandomize?: () => void;
  label?: string;
  hint?: ReactNode;
  randomizeLabel?: string;
  readOnly?: boolean;
  disabled?: boolean;
  inputId?: string;
  inputRef?: Ref<HTMLInputElement>;
  inputTestId?: string;
  randomizeTestId?: string;
  describedBy?: string;
  children?: ReactNode;
};

export function AdvancedSeed({
  value,
  onChange,
  onRandomize,
  label = "Master seed",
  hint,
  randomizeLabel,
  readOnly = !onChange,
  disabled,
  inputId,
  inputRef,
  inputTestId,
  randomizeTestId,
  describedBy,
  children,
  invalid,
  ...advanced
}: AdvancedSeedProps) {
  const id = useId();
  const name = inputId ?? id;
  const hintId = id + "-hint";
  const description = [hint && hintId, describedBy].filter(Boolean).join(" ");
  return (
    <Advanced {...advanced} invalid={invalid}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <SeedFields>
        <SeedInput
          id={name}
          value={value}
          ref={inputRef}
          readOnly={readOnly}
          disabled={disabled}
          onChange={(e) => onChange?.(e.currentTarget.value)}
          aria-invalid={invalid}
          aria-describedby={description || undefined}
          data-testid={inputTestId}
        />
        {onRandomize && (
          <SecondaryButton
            type="button"
            aria-label={randomizeLabel}
            data-testid={randomizeTestId}
            onClick={onRandomize}
            disabled={disabled}
          >
            Re-roll
          </SecondaryButton>
        )}
      </SeedFields>
      {hint && <FieldHint id={hintId}>{hint}</FieldHint>}
      {children}
    </Advanced>
  );
}

export type ManagedTeamSelectProps = {
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  testId?: string;
  label?: string;
  placeholder?: string;
  hint?: ReactNode;
  required?: boolean;
};

/** The host supplies the available teams and any watch-only option. Empty means undecided. */
export function ManagedTeamSelect({
  options,
  value,
  onChange,
  disabled,
  testId,
  label = "Managed team",
  placeholder = "Choose a team or just watch",
  hint,
  required,
}: ManagedTeamSelectProps) {
  const id = useId();
  const hintId = id + "-hint";
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <SeedInput
        as="select"
        id={id}
        data-testid={testId}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        disabled={disabled}
        required={required}
        aria-describedby={hint ? hintId : undefined}
        style={{
          boxSizing: "border-box",
          width: "100%",
          minHeight: 44,
          fontSize: "max(16px, 1rem)",
        }}
      >
        <option disabled value="">
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </SeedInput>
      {hint && <FieldHint id={hintId}>{hint}</FieldHint>}
    </div>
  );
}
