import { DayPicker } from "./styles.js";
export function ScheduleDays({
  days,
  currentDay,
  selected,
  active = true,
  onChange,
}: {
  days: readonly { day: number; label: string }[];
  currentDay: number;
  selected: number | "all";
  active?: boolean;
  onChange: (day: number | "all") => void;
}) {
  return (
    <DayPicker aria-label="Schedule days">
      {active && (
        <div>
          {["Yesterday", "Today", "Tomorrow"].map((label, i) => {
            const day = currentDay + i - 1;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={selected === day}
                disabled={!days.some((d) => d.day === day)}
                onClick={() => onChange(day)}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
      <select
        aria-label="Schedule day"
        value={selected}
        onChange={(e) => onChange(e.target.value === "all" ? "all" : Number(e.target.value))}
      >
        <option value="all">Full schedule</option>
        {days.map(({ day, label }) => (
          <option key={day} value={day}>
            {label}
          </option>
        ))}
      </select>
    </DayPicker>
  );
}
