import { useId, useRef, useEffect, useSyncExternalStore, type ReactNode } from "react";
export type Section = { id: number; name: string };
export type Seat = { section: number; row: number; place: number };
type SeatProps = {
  seat: Seat;
  onChoose: (seat: Seat) => void;
  sections: readonly Section[];
  favorites: readonly { seat: Seat; label: string }[];
  steps: { places: number; rows: number };
  rowNumber: number;
  rowText?: string;
  seatText?: string;
  hint?: ReactNode;
  children?: ReactNode;
};
export function SeatPicker({
  seat: choice,
  onChoose,
  sections,
  favorites,
  steps,
  rowNumber,
  rowText,
  seatText,
  hint,
  children,
}: SeatProps) {
  const place = Math.round(choice.place * steps.places);
  const pick = (patch: Partial<Seat>) => onChoose({ ...choice, ...patch });
  return (
    <div className="blipit-seats" data-testid="seat-picker">
      <div role="group" aria-label="Good seats">
        {favorites.map(({ label, seat }) => (
          <button
            type="button"
            key={label}
            aria-pressed={
              seat.section === choice.section &&
              seat.row === choice.row &&
              seat.place === choice.place
            }
            onClick={() => onChoose(seat)}
          >
            {label}
          </button>
        ))}
      </div>
      {hint}
      <select
        aria-label="Section"
        value={choice.section}
        onChange={(e) => pick({ section: Number(e.target.value) })}
      >
        {sections.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <label>
        Row {rowNumber}
        <input
          type="range"
          min={0}
          max={steps.rows}
          value={Math.round(choice.row * steps.rows)}
          aria-label="Row, front to back"
          aria-valuetext={rowText ?? "Row " + rowNumber}
          onChange={(e) => pick({ row: Number(e.target.value) / Math.max(1, steps.rows) })}
        />
      </label>
      <label>
        Seat {place + 1}
        <input
          type="range"
          min={0}
          max={steps.places}
          value={place}
          aria-label="Seat along the row"
          aria-valuetext={seatText ?? "Seat " + (place + 1)}
          onChange={(e) => pick({ place: Number(e.target.value) / Math.max(1, steps.places) })}
        />
      </label>
      {children}
    </div>
  );
}

type View = { subscribe: (listener: () => void) => () => void; binoculars: () => boolean };
export function Binoculars({ view, children }: { view: View; children?: ReactNode }) {
  const raised = useSyncExternalStore(view.subscribe, view.binoculars, () => false);
  return raised
    ? (children ?? (
        <div aria-hidden="true" data-testid="binoculars" className="blipit-binoculars" />
      ))
    : null;
}

type Row = { id: string; label: string; note?: string; icon?: ReactNode };
export type MenuItem = Row &
  (
    | { kind: "action"; pressed?: boolean; onPress: (() => void) | null }
    | {
        kind: "choice";
        value: string;
        options: readonly { label: string; value: string }[];
        onChange: (value: string) => void;
      }
    | { kind: "toggle"; checked: boolean; onChange: (enabled: boolean) => void }
  );
export function MorePanel({ items, onClose }: { items: readonly MenuItem[]; onClose: () => void }) {
  const prefix = useId();
  return (
    <ul className="blipit-more" data-testid="broadcast-more">
      {items.map((item) => {
        const note = item.note ? prefix + item.id : undefined;
        const title = (
          <>
            {item.icon}
            <span>
              {item.label}
              {item.note && <small id={note}>{item.note}</small>}
            </span>
          </>
        );
        return (
          <li key={item.id}>
            {item.kind === "action" ? (
              <button
                type="button"
                disabled={!item.onPress}
                aria-pressed={item.pressed}
                onClick={() => {
                  onClose();
                  item.onPress?.();
                }}
              >
                {title}
              </button>
            ) : (
              <label>
                {title}
                {item.kind === "choice" ? (
                  <select
                    aria-label={item.label}
                    aria-describedby={note}
                    value={item.value}
                    onChange={(e) => item.onChange(e.target.value)}
                  >
                    {item.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => item.onChange(e.target.checked)}
                  />
                )}
              </label>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export type Channel = {
  sliderLabel?: string;
  id: string;
  label: string;
  level: number;
  muted: boolean;
};
export function AudioMixer({
  channels,
  onChange,
}: {
  channels: readonly Channel[];
  onChange: (channel: Channel) => void;
}) {
  return (
    <fieldset className="blipit-mixer">
      <legend>Audio</legend>
      {channels.map((channel) => (
        <div key={channel.id}>
          <label>
            {channel.label}
            <input
              type="range"
              min={0}
              max={100}
              aria-label={channel.sliderLabel}
              aria-valuetext={channel.level + "%"}
              value={channel.level}
              onChange={(e) =>
                onChange({ ...channel, level: Number(e.target.value), muted: false })
              }
            />
          </label>
          <button
            type="button"
            aria-label={"Mute " + channel.label}
            aria-pressed={channel.muted}
            onClick={() => onChange({ ...channel, muted: !channel.muted })}
          >
            {channel.muted ? "Unmute" : "Mute"}
          </button>
        </div>
      ))}
    </fieldset>
  );
}

export function BroadcastPanel({
  closeLabel = "Close",
  role = "region",
  label,
  title,
  onClose,
  children,
}: {
  title: string;
  closeLabel?: string;
  role?: "region" | "dialog";
  label?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const opener = document.activeElement;
    close.current?.focus();
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);
  return (
    <section
      className="blipit-panel"
      role={role}
      aria-label={label}
      aria-labelledby={label ? undefined : id}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.defaultPrevented) {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <header>
        <h2 id={id}>{title}</h2>
        <button type="button" ref={close} onClick={onClose} aria-label={closeLabel}>
          Close
        </button>
      </header>
      {children}
    </section>
  );
}
