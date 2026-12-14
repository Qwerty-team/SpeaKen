import React, { useMemo, useState } from "react";
import {
  AlertTriangle, ArrowDownUp, CalendarDays, Check, CheckCircle2, ClipboardList, Copy, Download, FileAudio, Link2, Mail,
  MessageSquare, Play, Plus, RefreshCw, Sparkles, Trash2, UserPlus, Users, X,
} from "lucide-react";
import TopNav from "@/components/TopNav";
import { Button } from "@/components/ui/button";
import { ASSIGNMENTS, CLASS_INFO, PENDING_INVITES, STUDENTS, SUBMISSIONS } from "@/data/mockStaff";

/* Instructor dashboard — DESIGN MOCKUP on test data.
   US-12 create assignment · US-13 review submissions · US-14 manual feedback · US-15 export (deferred).
   Add students: class join code, invite link, invite by email. */

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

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

function ScorePill({ score }) {
  if (score == null) return <span className="text-sm text-stone-400">—</span>;
  const tone = score < 60 ? "bg-rose-100 text-rose-800" : score < 75 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800";
  return <span className={`inline-flex min-w-[2.5rem] justify-center rounded-full px-2 py-0.5 text-sm font-semibold ${tone}`}>{score}</span>;
}

function StatusBadge({ status }) {
  const tone = {
    Active: "bg-primary text-primary-foreground",
    Draft: "border border-border text-stone-500",
    Closed: "bg-muted text-stone-500",
  }[status];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{status}</span>;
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

/* ---------- US-12: create assignment ---------- */
function NewAssignmentPanel({ onClose }) {
  const field = "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";
  return (
    <div className="mb-8 rounded-3xl border border-primary/30 bg-card p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-heading text-lg font-semibold text-foreground">New speaking assignment</h2>
        <button onClick={onClose} className="rounded-full p-1.5 text-stone-500 hover:bg-muted"><X className="h-4 w-4" /></button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="md:col-span-2">
          <span className="mb-1 block text-sm font-medium text-foreground">Title</span>
          <input className={field} defaultValue="Job Interview: Tell Me About Yourself" />
        </label>
        <label className="md:col-span-2">
          <span className="mb-1 block text-sm font-medium text-foreground">Prompt for students</span>
          <textarea className={`${field} min-h-[90px]`} defaultValue="Imagine you are at a job interview for an internship. Introduce yourself, describe your strongest skill with an example, and explain why you want this position." />
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium text-foreground">Level</span>
          <select className={field} defaultValue="B1">{["A1", "A2", "B1", "B2", "C1", "C2"].map((l) => <option key={l}>{l}</option>)}</select>
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium text-foreground">Max speaking time</span>
          <select className={field} defaultValue="2">{[1, 2, 3, 5].map((m) => <option key={m} value={m}>{m} min</option>)}</select>
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium text-foreground">Due date</span>
          <input type="date" className={field} defaultValue="2026-12-27" />
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium text-foreground">Evaluation</span>
          <select className={field} defaultValue="100-point"><option>100-point</option><option>IELTS</option></select>
        </label>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Save as draft</Button>
        <Button onClick={onClose}><CheckCircle2 className="h-4 w-4" /> Publish to class</Button>
      </div>
    </div>
  );
}

/* ---------- US-13 + US-14: review one submission ---------- */
function ReviewPanel({ submission, onClose }) {
  return (
    <div className="mb-8 rounded-3xl border border-primary/30 bg-card p-6 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-stone-400">{submission.assignment}</p>
          <h2 className="font-heading text-lg font-semibold text-foreground">{submission.student}</h2>
        </div>
        <button onClick={onClose} className="rounded-full p-1.5 text-stone-500 hover:bg-muted"><X className="h-4 w-4" /></button>
      </div>

      <div className="mb-5 flex items-center gap-3 rounded-2xl bg-muted p-3">
        <button className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground"><Play className="h-4 w-4" /></button>
        <div className="h-1.5 flex-1 rounded-full bg-background"><div className="h-full w-1/3 rounded-full bg-primary" /></div>
        <span className="text-sm text-stone-500">0:16 / {submission.duration}</span>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-foreground"><Sparkles className="h-4 w-4 text-primary" /> AI evaluation</h3>
          <div className="space-y-2 text-sm">
            {[["Content", 9], ["Fluency", 12], ["Vocabulary", 11], ["Grammar", 9]].map(([k, v]) => (
              <div key={k} className="flex items-center gap-3">
                <span className="w-24 text-stone-500">{k}</span>
                <div className="h-2 flex-1 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${pct(v, 25)}%` }} /></div>
                <span className="w-10 text-right font-medium text-foreground">{v}/25</span>
              </div>
            ))}
          </div>
          <p className="mt-3 rounded-xl bg-muted px-3 py-2 text-sm italic text-stone-600">
            “Last summer I go to Turkey with my family and we was very happy…”
          </p>
        </div>

        <div>
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-foreground"><MessageSquare className="h-4 w-4 text-primary" /> Your feedback</h3>
          <label className="mb-3 block">
            <span className="mb-1 block text-xs text-stone-500">Final score (overrides AI score {submission.score})</span>
            <input type="number" defaultValue={submission.score + 6} className="w-28 rounded-xl border border-border bg-background px-3 py-2 text-sm" />
          </label>
          <textarea
            className="min-h-[110px] w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            defaultValue="Good story and clear structure! Watch the past tense: “I went”, “we were”. Try to speak for the full 2 minutes next time."
          />
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="outline">Accept AI score</Button>
            <Button>Save & notify student</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- add students: join code + invite by email ---------- */
function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard blocked — the text is still visible to copy by hand */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <Button variant="outline" onClick={copy}>
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : label}
    </Button>
  );
}

function AddStudentsPanel({ onClose }) {
  const [emails, setEmails] = useState("");
  const [invites, setInvites] = useState(PENDING_INVITES);

  const send = () => {
    const list = emails.split(/[\s,;]+/).map((e) => e.trim()).filter((e) => /.+@.+\..+/.test(e));
    if (!list.length) return;
    setInvites((prev) => [...list.map((email) => ({ email, sent: "Just now" })), ...prev]);
    setEmails("");
  };

  return (
    <div className="mb-8 rounded-3xl border border-primary/30 bg-card p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="font-heading text-lg font-semibold text-foreground">Add students</h2>
          <p className="text-sm text-stone-500">{CLASS_INFO.name}</p>
        </div>
        <button onClick={onClose} className="rounded-full p-1.5 text-stone-500 hover:bg-muted"><X className="h-4 w-4" /></button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-1 text-sm font-semibold text-foreground">Share the class code</h3>
          <p className="mb-3 text-sm text-stone-500">Students enter it in Profile → Join a class.</p>
          <div className="mb-3 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 py-5 text-center">
            <span className="font-mono text-3xl font-bold tracking-[0.3em] text-foreground">{CLASS_INFO.code}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={CLASS_INFO.code} label="Copy code" />
            <CopyButton text={CLASS_INFO.inviteLink} label="Copy invite link" />
            <Button variant="ghost" title="Old code stops working"><RefreshCw className="h-4 w-4" /> New code</Button>
          </div>
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-stone-500">
            <Link2 className="h-3.5 w-3.5" /> {CLASS_INFO.inviteLink}
          </p>
        </div>

        <div>
          <h3 className="mb-1 text-sm font-semibold text-foreground">Invite by email</h3>
          <p className="mb-3 text-sm text-stone-500">Paste emails separated by commas or new lines.</p>
          <textarea
            value={emails}
            onChange={(e) => setEmails(e.target.value)}
            placeholder={"aliya.m@sdu.edu.kz\nyerlan.k@sdu.edu.kz"}
            className="min-h-[96px] w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <div className="mt-2 flex justify-end">
            <Button onClick={send}><Mail className="h-4 w-4" /> Send invites</Button>
          </div>
          {invites.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-stone-400">Waiting to join</p>
              <ul className="divide-y divide-border rounded-xl border border-border">
                {invites.map((i) => (
                  <li key={i.email} className="flex items-center justify-between px-3 py-2 text-sm">
                    <span className="text-foreground">{i.email}</span>
                    <span className="text-xs text-stone-500">{i.sent}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function InstructorDashboard() {
  const [tab, setTab] = useState("overview");
  const [creating, setCreating] = useState(false);
  const [adding, setAdding] = useState(false);
  const [students, setStudents] = useState(STUDENTS);
  const [reviewing, setReviewing] = useState(null);
  const [lowFirst, setLowFirst] = useState(true);

  const queue = useMemo(
    () => [...SUBMISSIONS].sort((a, b) => (lowFirst ? a.score - b.score : 0)),
    [lowFirst]
  );
  const needsReview = SUBMISSIONS.filter((s) => s.score < 60).length;
  const classAvg = Math.round(STUDENTS.reduce((s, x) => s + x.avg, 0) / STUDENTS.length);

  return (
    <div className="min-h-screen">
      <TopNav />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 text-sm font-medium text-primary"><ClipboardList className="h-4 w-4" /> Instructor</p>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">Good evening, Dana</h1>
            <p className="mt-1 text-muted-foreground">{CLASS_INFO.name} · {CLASS_INFO.students - (STUDENTS.length - students.length)} students · code <span className="font-mono font-semibold text-foreground">{CLASS_INFO.code}</span></p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setAdding(true)}><UserPlus className="h-4 w-4" /> Add students</Button>
            <Button variant="outline" disabled title="Planned after the student Beta (US-15)"><Download className="h-4 w-4" /> Export CSV</Button>
            <Button onClick={() => { setCreating(true); setTab("overview"); }}><Plus className="h-4 w-4" /> New assignment</Button>
          </div>
        </div>

        <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat icon={Users} label="Students" value="22" hint="6 active today" />
          <Stat icon={CalendarDays} label="Active assignments" value="2" hint="next due Dec 18" />
          <Stat icon={AlertTriangle} label="Need review" value={needsReview} hint="AI score below 60" />
          <Stat icon={Sparkles} label="Class average" value={classAvg} hint="+3 this week" />
        </div>

        {adding && <AddStudentsPanel onClose={() => setAdding(false)} />}
        {creating && <NewAssignmentPanel onClose={() => setCreating(false)} />}
        {reviewing && <ReviewPanel submission={reviewing} onClose={() => setReviewing(null)} />}

        <Tabs value={tab} onChange={setTab} items={[["overview", "Overview"], ["students", "Students"]]} />

        {tab === "overview" ? (
          <div className="grid gap-6 lg:grid-cols-5">
            <section className="lg:col-span-3">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-heading text-lg font-semibold text-foreground">Review queue</h2>
                <button onClick={() => setLowFirst((v) => !v)} className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-foreground">
                  <ArrowDownUp className="h-4 w-4" /> {lowFirst ? "Lowest score first" : "Newest first"}
                </button>
              </div>
              <div className="divide-y divide-border rounded-2xl border border-border bg-card">
                {queue.map((s) => (
                  <button key={s.id} onClick={() => setReviewing(s)} className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-muted/60">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><FileAudio className="h-5 w-5" /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{s.student}</p>
                      <p className="truncate text-sm text-stone-500">{s.assignment} · {s.duration} · {s.submitted}</p>
                      {s.flag && <p className="mt-0.5 text-xs font-medium text-rose-700">⚑ {s.flag}</p>}
                    </div>
                    <ScorePill score={s.score} />
                  </button>
                ))}
              </div>
            </section>

            <section className="lg:col-span-2">
              <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">Assignments</h2>
              <div className="space-y-3">
                {ASSIGNMENTS.map((a) => (
                  <div key={a.id} className="rounded-2xl border border-border bg-card p-4">
                    <div className="mb-1 flex items-start justify-between gap-2">
                      <p className="font-medium leading-snug text-foreground">{a.title}</p>
                      <StatusBadge status={a.status} />
                    </div>
                    <p className="mb-3 text-xs text-stone-500">{a.level} · {a.maxMinutes} min · due {a.due}</p>
                    <div className="flex items-center gap-3">
                      <div className="h-2 flex-1 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${pct(a.submitted, a.total)}%` }} /></div>
                      <span className="text-xs text-stone-500">{a.submitted}/{a.total}</span>
                      <ScorePill score={a.avg} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-4 py-3">Student</th><th className="px-4 py-3">Level</th><th className="px-4 py-3">Sessions</th>
                  <th className="px-4 py-3">Avg score</th><th className="px-4 py-3">Trend</th><th className="px-4 py-3">Last active</th><th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-muted/40">
                    <td className="px-4 py-3"><p className="font-medium text-foreground">{s.name}</p><p className="text-xs text-stone-500">{s.email}</p></td>
                    <td className="px-4 py-3 font-medium">{s.level}</td>
                    <td className="px-4 py-3">{s.sessions}</td>
                    <td className="px-4 py-3"><ScorePill score={s.avg} /></td>
                    <td className={`px-4 py-3 font-medium ${s.trend >= 0 ? "text-emerald-700" : "text-rose-700"}`}>{s.trend >= 0 ? "▲" : "▼"} {Math.abs(s.trend)}</td>
                    <td className="px-4 py-3 text-stone-500">{s.lastActive}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setStudents((list) => list.filter((x) => x.id !== s.id))}
                        title="Remove from class"
                        className="rounded-full p-1.5 text-stone-400 transition hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
