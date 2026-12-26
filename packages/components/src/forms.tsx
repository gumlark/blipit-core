import * as React from "react";
import { styled } from "styled-components";
export {
  ActionButton as PrimaryButton,
  SecondaryButton,
  FieldGroup,
  FieldLabel,
  FieldHint,
  ErrorText,
  FooterActions,
  SeedInput as TextInput,
} from "./Wizard/styles.js";

const FormRow = styled.label`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  align-items: center;
  min-height: 44px;
  flex-wrap: wrap;
  input,
  select {
    accent-color: ${({ theme }) => theme.colors.accentPrimary};
  }
  select {
    font: inherit;
    min-height: 44px;
    max-width: 100%;
    color: inherit;
    background: ${({ theme }) => theme.colors.bgInput};
  }
  :focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.accentBright};
    outline-offset: 2px;
  }
`;
const ButtonGroup = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.xs};
  button {
    font: inherit;
    color: inherit;
    min-height: 44px;
    min-width: 44px;
    border: 1px solid ${({ theme }) => theme.colors.borderForm};
    background: ${({ theme }) => theme.colors.bgInput};
    cursor: pointer;
  }
  button[aria-pressed="true"] {
    border-color: currentColor;
    color: ${({ theme }) => theme.colors.accentBright};
  }
  button:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
`;
const Scroll = styled.div`
  overflow-x: auto;
  max-width: 100%;
`;
export function Pick<T extends string>({
  label,
  value,
  values,
  change,
}: {
  label: string;
  value: T;
  values: readonly T[];
  change: (v: T) => void;
}) {
  return (
    <FormRow>
      {label}
      <select value={value} onChange={(e) => change(e.target.value as T)}>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </FormRow>
  );
}
export function Toggle({
  label,
  value,
  change,
}: {
  label: string;
  value: boolean;
  change: (v: boolean) => void;
}) {
  return (
    <FormRow className="row">
      <input type="checkbox" checked={value} onChange={(e) => change(e.target.checked)} />
      {label}
    </FormRow>
  );
}
export function Segments<T extends string>({
  label,
  values,
  value,
  change,
}: {
  label: string;
  values: readonly T[];
  value: T;
  change: (v: T) => void;
}) {
  return (
    <ButtonGroup role="group" aria-label={label} className="segments">
      {values.map((v) => (
        <button type="button" aria-pressed={value === v} key={v} onClick={() => change(v)}>
          {v}
        </button>
      ))}
    </ButtonGroup>
  );
}
export function Table({
  headers,
  rows,
  label,
}: {
  headers: string[];
  rows: React.ReactNode[][];
  label?: string;
}) {
  return (
    <Scroll
      className="scroll"
      tabIndex={label ? 0 : undefined}
      role={label ? "region" : undefined}
      aria-label={label}
    >
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th scope="col" key={h}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((c, k) => (
                <td key={k}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  );
}
export function Order<T>({
  items,
  label,
  move,
}: {
  items: T[];
  label: (item: T) => string;
  move: (a: number, b: number) => void;
}) {
  const [picked, set] = React.useState(-1);
  return (
    <ButtonGroup className="row">
      {items.map((item, i) => (
        <button
          type="button"
          key={i}
          draggable
          onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const text = e.dataTransfer.getData("text/plain");
            if (/^\d+$/.test(text) && Number(text) < items.length) move(Number(text), i);
            set(-1);
          }}
          aria-pressed={picked === i}
          onClick={() => {
            if (picked === -1) set(i);
            else {
              move(picked, i);
              set(-1);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") e.preventDefault();
            if (e.key === "ArrowRight" && i + 1 < items.length) move(i, i + 1);
            if (e.key === "ArrowLeft" && i) move(i, i - 1);
          }}
        >
          {i + 1}. {label(item)}
        </button>
      ))}
    </ButtonGroup>
  );
}
