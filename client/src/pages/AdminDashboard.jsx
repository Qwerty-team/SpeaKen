import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, BookOpen, Database, Mail, Mic, Search, ShieldCheck, Sparkles, Users, KeyRound,
} from "lucide-react";
import TopNav from "@/components/TopNav";
import { api } from "@/api/client";
import { useAuth } from "@/context/Auth";
import { ErrorNote, Spinner, Tabs, field, formatDate } from "@/components/classroom/ui";

/* System administrator: real users from the database, role changes, real usage numbers
   and which services are configured on the server. */

const ROLE_LABEL = { STUDENT: "Student", INSTRUCTOR: "Instructor", SYSTEM_ADMINISTRATOR: "Admin" };

function Stat({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-1 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-stone-400">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <div className="font-heading text-2xl font-semibold text-foreground">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-stone-500">{hint}</div>}
    </div>
  );
}

function WeekChart({ days }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold text-foreground">Practice sessions, last 7 days</h3>
      <div className="flex h-40 items-end gap-3">
        {days.map((d) => (
          <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-xs font-medium text-stone-600">{d.count}</span>
            <div className="w-full rounded-t-lg bg-primary/80" style={{ height: `${Math.max(2, (d.count / max) * 120)}px` }} />
            <span className="text-xs text-stone-400">
              {new Date(`${d.day}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short" })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const SERVICES = [
  ["database", "Database", Database, "PostgreSQL connection"],
  ["speech_recognition", "Speech recognition", Mic, "AZURE_SPEECH_KEY + AZURE_SPEECH_REGION"],
  ["ai_feedback", "AI feedback", Sparkles, "GEMINI_API_KEY"],
  ["email", "Email (password reset)", Mail, "RESEND_API_KEY"],
  ["google_login", "Google sign-in", KeyRound, "GOOGLE_CLIENT_ID"],
];

function UsersTab({ me }) {
  const [users, setUsers] = useState(null);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [error, setError] = useState(null);
  const [savedId, setSavedId] = useState(null);

  const load = useCallback(() => {
    api.admin.users().then(setUsers).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const shown = useMemo(() => {
    if (!users) return [];
    const q = query.trim().toLowerCase();
    return users.filter(
      (u) => (roleFilter === "ALL" || u.role === roleFilter) && (!q || u.email.toLowerCase().includes(q) || (u.display_name || "").toLowerCase().includes(q))
    );
  }, [users, query, roleFilter]);

  const setRole = async (u, role) => {
    setError(null);
    try {
      await api.admin.setRole(u.id, role);
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, role } : x)));
      setSavedId(u.id);
      setTimeout(() => setSavedId(null), 1500);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <p className="mb-4 text-sm text-stone-500">
        Everyone registers as a student. To make someone an instructor (or admin), change their role here — it takes effect the next time they open the site.
      </p>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input className={`${field} pl-9`} placeholder="Search by email" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className={field.replace("w-full", "w-44")} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="ALL">All roles</option>
          {Object.entries(ROLE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}s
            </option>
          ))}
        </select>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {!users ? (
        <Spinner />
      ) : (
        <div className="mt-2 overflow-hidden rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Registered</th>
                <th className="px-4 py-3">Last practice</th>
                <th className="px-4 py-3">Role</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((u) => (
                <tr key={u.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium text-foreground">{u.email}</td>
                  <td className="px-4 py-3 text-stone-600">{u.display_name || "—"}</td>
                  <td className="px-4 py-3 text-stone-500">{formatDate(u.created_at)}</td>
                  <td className="px-4 py-3 text-stone-500">{formatDate(u.last_active)}</td>
                  <td className="px-4 py-3">
                    {String(u.id) === String(me?.id) ? (
                      <span className="text-sm text-stone-500">Admin (you)</span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Role of ${u.email}`}
                          className="rounded-lg border border-border bg-background px-2 py-1 text-sm"
                          value={u.role || "STUDENT"}
                          onChange={(e) => setRole(u, e.target.value)}
                        >
                          {Object.entries(ROLE_LABEL).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                        {savedId === u.id && <span className="text-xs font-medium text-emerald-700">Saved</span>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                    No users match.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SystemTab({ stats }) {
  return (
    <div className="space-y-6">
      <WeekChart days={stats.sessions_week} />
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
        <h3 className="mb-1 text-sm font-semibold text-foreground">Services</h3>
        <p className="mb-4 text-sm text-stone-500">
          Shows whether each key is set in the server environment (Render → Environment). Key values are never shown.
        </p>
        <div className="divide-y divide-border">
          {SERVICES.map(([key, label, Icon, env]) => {
            const ok = !!stats.services[key];
            return (
              <div key={key} className="flex items-center gap-3 py-3">
                <Icon className="h-4 w-4 text-stone-500" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-foreground">{label}</div>
                  <div className="font-mono text-xs text-stone-400">{env}</div>
                </div>
                <span className={`inline-flex items-center gap-1.5 text-sm ${ok ? "text-emerald-700" : "text-rose-700"}`}>
                  <span className={`h-2 w-2 rounded-full ${ok ? "bg-emerald-500" : "bg-rose-500"}`} />
                  {ok ? "Configured" : "Not configured"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState("users");
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.admin.stats().then(setStats).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="min-h-screen">
      <TopNav />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6">
          <p className="text-sm text-stone-500">System administrator</p>
          <h1 className="font-heading text-3xl font-semibold text-foreground">
            <ShieldCheck className="mr-2 inline h-7 w-7 text-primary" />
            Administration
          </h1>
        </div>

        <ErrorNote>{error}</ErrorNote>
        {stats && (
          <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat icon={Users} label="Users" value={stats.users.total} hint={`${stats.users.students} students · ${stats.users.instructors} instructors`} />
            <Stat icon={Activity} label="Sessions today" value={stats.sessions_today} />
            <Stat icon={Mic} label="Speaking this month" value={`${stats.speaking_minutes_month} min`} />
            <Stat icon={BookOpen} label="Classes" value={stats.classes} hint={`${stats.assignments} assignments · ${stats.submissions} submissions`} />
          </div>
        )}

        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            ["users", "Users & roles"],
            ["system", "Usage & services"],
          ]}
        />
        {tab === "users" ? <UsersTab me={user} /> : stats ? <SystemTab stats={stats} /> : <Spinner />}
      </main>
    </div>
  );
}
