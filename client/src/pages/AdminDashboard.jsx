import React, { useMemo, useState } from "react";
import {
  Activity, Ban, CheckCircle2, Database, KeyRound, Mail, Mic, Search, Server, ShieldCheck, Sparkles, UserPlus, Users,
} from "lucide-react";
import TopNav from "@/components/TopNav";
import { Button } from "@/components/ui/button";
import { LOGS, SERVICES, USERS, WEEKLY_SESSIONS } from "@/data/mockStaff";

/* Admin dashboard — DESIGN MOCKUP on test data.
   System administrator: user management, roles, service health, logs, AI configuration status. */

const ROLE_LABEL = { STUDENT: "Student", INSTRUCTOR: "Instructor", SYSTEM_ADMINISTRATOR: "Admin" };
const SERVICE_ICON = { "API server": Server, Database, "Speech recognition": Mic, "AI feedback": Sparkles, Email: Mail };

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

function RoleBadge({ role }) {
  const tone = {
    SYSTEM_ADMINISTRATOR: "bg-primary text-primary-foreground",
    INSTRUCTOR: "bg-accent text-accent-foreground",
    STUDENT: "border border-border text-stone-600",
  }[role];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{ROLE_LABEL[role]}</span>;
}

function StatusDot({ status }) {
  const tone = { Active: "bg-emerald-500", Pending: "bg-amber-500", Blocked: "bg-rose-500" }[status];
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-stone-600">
      <span className={`h-2 w-2 rounded-full ${tone}`} /> {status}
    </span>
  );
}

function Tabs({ value, onChange, items }) {
  return (
    <div className="mb-6 inline-flex gap-1 rounded-xl border border-border bg-card p-1">
      {items.map(([key, label]) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            value === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function UsersTab() {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("ALL");
  const rows = useMemo(
    () =>
      USERS.filter(
        (u) =>
          (role === "ALL" || u.role === role) &&
          (u.name + u.email).toLowerCase().includes(query.toLowerCase())
      ),
    [query, role]
  );

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 md:max-w-sm">
          <Search className="h-4 w-4 text-stone-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or email" className="w-full bg-transparent text-sm outline-none" />
        </div>
        <div className="flex gap-2">
          <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-xl border border-border bg-card px-3 py-2 text-sm">
            <option value="ALL">All roles</option>
            <option value="STUDENT">Students</option>
            <option value="INSTRUCTOR">Instructors</option>
            <option value="SYSTEM_ADMINISTRATOR">Admins</option>
          </select>
          <Button><UserPlus className="h-4 w-4" /> Invite instructor</Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-xs uppercase tracking-wider text-stone-500">
            <tr>
              <th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Joined</th><th className="px-4 py-3">Last login</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((u) => (
              <tr key={u.id} className="hover:bg-muted/40">
                <td className="px-4 py-3"><p className="font-medium text-foreground">{u.name}</p><p className="text-xs text-stone-500">{u.email}</p></td>
                <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                <td className="px-4 py-3"><StatusDot status={u.status} /></td>
                <td className="px-4 py-3 text-stone-500">{u.joined}</td>
                <td className="px-4 py-3 text-stone-500">{u.lastLogin}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    {u.status === "Pending" && (
                      <button className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground"><CheckCircle2 className="h-3.5 w-3.5" /> Approve</button>
                    )}
                    {u.role !== "SYSTEM_ADMINISTRATOR" && (
                      <button className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-stone-600 hover:border-rose-300 hover:text-rose-700">
                        <Ban className="h-3.5 w-3.5" /> {u.status === "Blocked" ? "Unblock" : "Block"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function SystemTab() {
  const max = Math.max(...WEEKLY_SESSIONS.map((d) => d.value));
  const logTone = { error: "text-rose-700", warn: "text-amber-700", info: "text-stone-500" };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section>
        <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">Services</h2>
        <div className="divide-y divide-border rounded-2xl border border-border bg-card">
          {SERVICES.map((s) => {
            const Icon = SERVICE_ICON[s.name] || Server;
            return (
              <div key={s.name} className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">{s.name}</p>
                  <p className="truncate text-xs text-stone-500">{s.detail}</p>
                </div>
                <div className="text-right">
                  <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${s.status === "ok" ? "text-emerald-700" : "text-amber-700"}`}>
                    <span className={`h-2 w-2 rounded-full ${s.status === "ok" ? "bg-emerald-500" : "bg-amber-500"}`} />
                    {s.status === "ok" ? "Operational" : "Near limit"}
                  </span>
                  <p className="text-xs text-stone-500">{s.value}</p>
                </div>
              </div>
            );
          })}
        </div>

        <h2 className="mb-3 mt-6 font-heading text-lg font-semibold text-foreground">AI configuration</h2>
        <div className="space-y-2 rounded-2xl border border-border bg-card p-4 text-sm">
          {[["AZURE_SPEECH_KEY", "Set"], ["AZURE_SPEECH_REGION", "westeurope"], ["GEMINI_API_KEY", "Set"]].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-mono text-xs text-stone-600"><KeyRound className="h-3.5 w-3.5" /> {k}</span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> {v}</span>
            </div>
          ))}
          <p className="pt-2 text-xs text-stone-500">Keys are stored on the server (Render → Environment) and are never shown in the browser.</p>
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">Practice sessions this week</h2>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex gap-3">
            {WEEKLY_SESSIONS.map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex h-36 w-full flex-col items-center justify-end gap-1">
                  <span className="text-xs font-medium text-foreground">{d.value}</span>
                  <div className="w-full max-w-[36px] rounded-t-[4px] bg-primary" style={{ height: `${(d.value / max) * 85}%` }} />
                </div>
                <span className="text-xs text-stone-500">{d.day}</span>
              </div>
            ))}
          </div>
        </div>

        <h2 className="mb-3 mt-6 font-heading text-lg font-semibold text-foreground">Recent log</h2>
        <div className="divide-y divide-border rounded-2xl border border-border bg-card font-mono text-xs">
          {LOGS.map((l, i) => (
            <div key={i} className="flex gap-3 px-4 py-2.5">
              <span className="text-stone-400">{l.time}</span>
              <span className={`w-12 shrink-0 font-semibold uppercase ${logTone[l.level]}`}>{l.level}</span>
              <span className="text-stone-600">{l.text}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState("users");

  return (
    <div className="min-h-screen">
      <TopNav />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-8">
          <p className="mb-2 inline-flex items-center gap-2 text-sm font-medium text-primary"><ShieldCheck className="h-4 w-4" /> Administrator</p>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">System overview</h1>
          <p className="mt-1 text-muted-foreground">Manage users and roles, and keep an eye on the services SpeaKen depends on.</p>
        </div>

        <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat icon={Users} label="Users" value="248" hint="212 students · 33 instructors · 3 admins" />
          <Stat icon={UserPlus} label="Pending" value="1" hint="instructor request" />
          <Stat icon={Activity} label="Sessions today" value="52" hint="+11% vs last week" />
          <Stat icon={Mic} label="Speech minutes" value="216" hint="of 300 free this month" />
        </div>

        <Tabs value={tab} onChange={setTab} items={[["users", "Users & roles"], ["system", "System"]]} />
        {tab === "users" ? <UsersTab /> : <SystemTab />}
      </main>
    </div>
  );
}
