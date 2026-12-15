import React from "react";

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const field =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

export function formatDate(value, withTime = false) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

// <input type="date"> value -> end of that day in the user's time zone.
export function endOfDayIso(dateStr) {
  if (!dateStr) return null;
  return new Date(`${dateStr}T23:59:59`).toISOString();
}

export function toDateInput(value) {
  if (!value) return "";
  const d = new Date(value);
  return d.toLocaleDateString("en-CA");
}

export function formatSeconds(s) {
  if (s == null) return "—";
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.round(s % 60)).padStart(2, "0")}`;
}

export function ScorePill({ score, scale = "100-point" }) {
  if (score == null) return <span className="text-sm text-stone-400">—</span>;
  const max = scale === "ielts" ? 9 : 100;
  const pct = (score / max) * 100;
  const tone =
    pct < 60 ? "bg-rose-100 text-rose-800" : pct < 75 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800";
  return (
    <span className={`inline-flex min-w-[2.5rem] justify-center rounded-full px-2 py-0.5 text-sm font-semibold ${tone}`}>
      {scale === "ielts" ? Number(score).toFixed(1) : Math.round(score)}
    </span>
  );
}

const STATUS = {
  submitted: ["Submitted", "bg-primary/15 text-primary"],
  late: ["Late", "bg-amber-100 text-amber-800"],
  reviewed: ["Reviewed", "bg-emerald-100 text-emerald-800"],
  not_submitted: ["Not submitted", "border border-border text-stone-500"],
  missing: ["Missing", "bg-rose-100 text-rose-800"],
  open: ["Open", "bg-primary text-primary-foreground"],
  closed: ["Closed", "bg-muted text-stone-500"],
  todo: ["To do", "bg-primary text-primary-foreground"],
  graded: ["Graded", "bg-emerald-100 text-emerald-800"],
  overdue: ["Overdue", "bg-rose-100 text-rose-800"],
};

export function StatusBadge({ status }) {
  const [label, tone] = STATUS[status] || [status, "bg-muted text-stone-500"];
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{label}</span>;
}

export function Tabs({ value, onChange, items }) {
  return (
    <div className="mb-6 inline-flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
      {items.map(([key, label, count]) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            value === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {label}
          {count > 0 && (
            <span
              className={`ml-1.5 rounded-full px-1.5 text-xs ${
                value === key ? "bg-primary-foreground/20" : "bg-rose-600 text-white"
              }`}
            >
              {count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
      {Icon && <Icon className="mx-auto mb-3 h-8 w-8 text-stone-400" />}
      <p className="font-medium text-foreground">{title}</p>
      {children && <div className="mt-1 text-sm text-stone-500">{children}</div>}
    </div>
  );
}

export function ErrorNote({ children }) {
  if (!children) return null;
  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{children}</div>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center py-16">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
    </div>
  );
}

// Button that asks for a second click before doing something destructive.
export function ConfirmButton({ onConfirm, children, confirmText = "Click again to confirm", className = "" }) {
  const [armed, setArmed] = React.useState(false);
  React.useEffect(() => {
    if (!armed) return undefined;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}
      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
        armed ? "bg-rose-600 text-white" : "text-rose-700 hover:bg-rose-50"
      } ${className}`}
    >
      {armed ? confirmText : children}
    </button>
  );
}
