import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, CalendarDays, Check, ClipboardList, Clock, Copy, Download, Lock, MessageSquare, Pencil, Plus, RefreshCw,
  LockOpen, Sparkles, Trash2, UserRound, Users, X,
} from "lucide-react";
import TopNav from "@/components/TopNav";
import { Button } from "@/components/ui/button";
import { api, mediaUrl } from "@/api/client";
import { useAuth } from "@/context/Auth";
import {
  ConfirmButton, Empty, ErrorNote, LEVELS, ScorePill, Spinner, StatusBadge, Tabs, endOfDayIso, field, formatDate,
  formatSeconds, toDateInput,
} from "@/components/classroom/ui";

/* Instructor area — everything comes from the database.
   An instructor can have several classes (each with a name, a level and its own join code).
   Students are shown by email only. */

/* ---------------- class form (create / edit) ---------------- */
function ClassForm({ initial, onSave, onCancel, submitLabel }) {
  const [name, setName] = useState(initial?.name || "");
  const [level, setLevel] = useState(initial?.level || "B1");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave({ name: name.trim(), level });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-3xl border border-primary/30 bg-card p-6 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <label>
          <span className="mb-1 block text-sm font-medium text-foreground">Class name</span>
          <input
            className={field}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. IT-2104 English, Monday group"
            maxLength={100}
            autoFocus
          />
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium text-foreground">Level</span>
          <select className={field} value={level} onChange={(e) => setLevel(e.target.value)}>
            {LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>
      <div className="mt-4 flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={saving || !name.trim()}>
          <Check className="h-4 w-4" /> {submitLabel}
        </Button>
      </div>
    </form>
  );
}

/* ---------------- new assignment ---------------- */
function NewAssignmentForm({ cls, onCreated, onCancel }) {
  const [form, setForm] = useState({
    title: "",
    prompt_text: "",
    max_minutes: 2,
    due_date: "",
    evaluation_scale: "100-point",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const created = await api.classroom.createAssignment(cls.id, {
        ...form,
        max_minutes: Number(form.max_minutes),
        due_date: endOfDayIso(form.due_date),
        level: cls.level,
      });
      onCreated(created);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mb-6 rounded-3xl border border-primary/30 bg-card p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-heading text-lg font-semibold text-foreground">
          New speaking assignment · {cls.name}
        </h2>
        <button type="button" onClick={onCancel} className="rounded-full p-1.5 text-stone-500 hover:bg-muted">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="md:col-span-3">
          <span className="mb-1 block text-sm font-medium text-foreground">Topic (title)</span>
          <input className={field} value={form.title} onChange={set("title")} maxLength={200} placeholder="e.g. My hometown" />
        </label>
        <label className="md:col-span-3">
          <span className="mb-1 block text-sm font-medium text-foreground">Task for students</span>
          <textarea
            className={`${field} min-h-[110px]`}
            value={form.prompt_text}
            onChange={set("prompt_text")}
            placeholder="What should students talk about? Students read this during the study phase, then record a video presentation."
          />
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium text-foreground">Speaking time</span>
          <select className={field} value={form.max_minutes} onChange={set("max_minutes")}>
            {[1, 2, 3, 4, 5].map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium text-foreground">Due date (optional)</span>
          <input type="date" className={field} value={form.due_date} onChange={set("due_date")} />
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium text-foreground">Evaluation</span>
          <select className={field} value={form.evaluation_scale} onChange={set("evaluation_scale")}>
            <option value="100-point">100-point</option>
            <option value="ielts">IELTS band</option>
          </select>
        </label>
      </div>
      <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>
      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving || !form.title.trim() || !form.prompt_text.trim()}>
          <Check className="h-4 w-4" /> Give to class
        </Button>
      </div>
    </form>
  );
}

/* ---------------- one submission: video + AI result + teacher review ---------------- */
function SubmissionReview({ submissionId, onBack, onSaved }) {
  const [sub, setSub] = useState(null);
  const [score, setScore] = useState("");
  const [comment, setComment] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.classroom
      .submission(submissionId)
      .then((s) => {
        setSub(s);
        setScore(s.teacher_score ?? "");
        setComment(s.teacher_comment || "");
      })
      .catch((e) => setError(e.message));
  }, [submissionId]);

  if (error && !sub) return <ErrorNote>{error}</ErrorNote>;
  if (!sub) return <Spinner />;

  const ielts = sub.evaluation_scale === "ielts";
  const parts = ielts
    ? [["Fluency", sub.scores.fluency], ["Vocabulary", sub.scores.vocabulary], ["Grammar", sub.scores.grammar], ["Pronunciation", sub.scores.pronunciation]]
    : [["Content", sub.scores.content], ["Fluency", sub.scores.fluency], ["Vocabulary", sub.scores.vocabulary], ["Grammar", sub.scores.grammar]];
  const partMax = ielts ? 9 : 25;

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const updated = await api.classroom.review(sub.id, { teacher_score: score === "" ? null : Number(score), teacher_comment: comment });
      setSub(updated);
      setSaved(true);
      onSaved?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <button onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-stone-400">
              {sub.class_name} · {sub.title}
            </p>
            <h2 className="font-heading text-xl font-semibold text-foreground">{sub.email}</h2>
            <p className="mt-1 text-sm text-stone-500">
              Submitted {formatDate(sub.submitted_at, true)} {sub.late && <StatusBadge status="late" />} · spoke {formatSeconds(sub.speaking_seconds)}
              {sub.words_per_minute ? ` · ${sub.words_per_minute} words per minute` : ""}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wider text-stone-400">AI score</div>
            <ScorePill score={sub.ai_score} scale={sub.evaluation_scale} />
          </div>
        </div>

        {sub.recording_url ? (
          <video
            src={mediaUrl(sub.recording_url)}
            controls
            playsInline
            className="mb-5 aspect-video w-full rounded-2xl bg-black object-contain"
          />
        ) : (
          <div className="mb-5 rounded-2xl bg-muted p-4 text-sm text-stone-500">No recording was saved for this submission.</div>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Sparkles className="h-4 w-4 text-primary" /> AI evaluation
            </h3>
            <div className="space-y-2 text-sm">
              {parts.map(([k, v]) => (
                <div key={k} className="flex items-center gap-3">
                  <span className="w-28 text-stone-500">{k}</span>
                  <div className="h-2 flex-1 rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, ((v || 0) / partMax) * 100)}%` }} />
                  </div>
                  <span className="w-12 text-right font-medium text-foreground">
                    {v == null ? "—" : ielts ? Number(v).toFixed(1) : Math.round(v)}/{partMax}
                  </span>
                </div>
              ))}
            </div>
            {sub.feedback_summary && <p className="mt-3 text-sm leading-relaxed text-stone-600">{sub.feedback_summary}</p>}
            <h3 className="mb-1 mt-4 text-sm font-semibold text-foreground">Transcript</h3>
            <p className="max-h-48 overflow-y-auto rounded-xl bg-muted px-3 py-2 text-sm italic text-stone-600">
              {sub.transcript || "No speech was recognised."}
            </p>
          </div>

          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <MessageSquare className="h-4 w-4 text-primary" /> Your review
            </h3>
            <label className="mb-3 block">
              <span className="mb-1 block text-sm text-stone-500">
                Your score (0–{ielts ? 9 : 100}). Leave empty to keep the AI score.
              </span>
              <input
                type="number"
                min={0}
                max={ielts ? 9 : 100}
                step={ielts ? 0.5 : 1}
                className={`${field} w-32`}
                value={score}
                onChange={(e) => {
                  setScore(e.target.value);
                  setSaved(false);
                }}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-stone-500">Comment for the student</span>
              <textarea
                className={`${field} min-h-[120px]`}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  setSaved(false);
                }}
                placeholder="What went well, what to work on next time"
              />
            </label>
            <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>
            <div className="mt-3 flex items-center gap-3">
              <Button onClick={save} disabled={saving}>
                <Check className="h-4 w-4" /> {sub.reviewed_at ? "Update review" : "Save review"}
              </Button>
              {saved && <span className="text-sm font-medium text-emerald-700">Saved — the student can see it now.</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- one assignment: content, who submitted, close / reopen ---------------- */
function AssignmentDetail({ assignmentId, onBack, onOpenSubmission, onChanged }) {
  const [a, setA] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({});

  const load = useCallback(() => {
    api.classroom.assignment(assignmentId).then(setA).catch((e) => setError(e.message));
  }, [assignmentId]);
  useEffect(load, [load]);

  if (error && !a) return <ErrorNote>{error}</ErrorNote>;
  if (!a) return <Spinner />;

  const update = async (data) => {
    setError(null);
    try {
      await api.classroom.updateAssignment(a.id, data);
      setEditing(false);
      load();
      onChanged?.();
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async () => {
    try {
      await api.classroom.deleteAssignment(a.id);
      onChanged?.();
      onBack();
    } catch (e) {
      setError(e.message);
    }
  };

  const notSubmitted = a.roster.filter((r) => !r.submission_id).length;

  return (
    <div>
      <button onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All assignments
      </button>

      <div className="mb-6 rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2">
              <StatusBadge status={a.closed ? "closed" : "open"} />
              <span className="text-xs font-medium uppercase tracking-wider text-stone-400">
                {a.class_name} · {a.level || "any level"}
              </span>
            </div>
            {editing ? (
              <input className={`${field} text-lg font-semibold`} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            ) : (
              <h2 className="font-heading text-2xl font-semibold text-foreground">{a.title}</h2>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {!editing && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setDraft({ title: a.title, prompt_text: a.prompt_text, due_date: toDateInput(a.due_date) });
                  setEditing(true);
                }}
              >
                <Pencil className="h-4 w-4" /> Edit
              </Button>
            )}
            {a.closed ? (
              <Button size="sm" variant="outline" onClick={() => update({ closed: false })}>
                <LockOpen className="h-4 w-4" /> Reopen
              </Button>
            ) : (
              <Button size="sm" onClick={() => update({ closed: true })}>
                <Lock className="h-4 w-4" /> Close assignment
              </Button>
            )}
          </div>
        </div>

        {editing ? (
          <div className="mt-4 space-y-3">
            <textarea
              className={`${field} min-h-[110px]`}
              value={draft.prompt_text}
              onChange={(e) => setDraft({ ...draft, prompt_text: e.target.value })}
            />
            <label className="block w-56">
              <span className="mb-1 block text-sm font-medium text-foreground">Due date</span>
              <input type="date" className={field} value={draft.due_date} onChange={(e) => setDraft({ ...draft, due_date: e.target.value })} />
            </label>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => update({ ...draft, due_date: endOfDayIso(draft.due_date) })}>
                <Check className="h-4 w-4" /> Save
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-stone-600">{a.prompt_text}</p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-500">
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" /> Due {formatDate(a.due_date, true)}</span>
              <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" /> {a.max_minutes} min speaking</span>
              <span>Scale: {a.evaluation_scale === "ielts" ? "IELTS band" : "100-point"}</span>
              <span>Created {formatDate(a.created_at)}</span>
            </div>
          </>
        )}
        {a.closed && (
          <p className="mt-4 rounded-xl bg-muted px-4 py-2 text-sm text-stone-600">
            Closed {formatDate(a.closed_at, true)} — students can no longer submit. Students who did not submit no longer see it.
          </p>
        )}
        <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-lg font-semibold text-foreground">
          Submitted {a.submitted} of {a.total}
          {notSubmitted > 0 && <span className="ml-2 text-sm font-normal text-stone-500">· {notSubmitted} not yet</span>}
        </h3>
      </div>
      {a.roster.length === 0 ? (
        <Empty icon={Users} title="No students in this class yet">Share the class code so students can join.</Empty>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">AI</th>
                <th className="px-4 py-3">Yours</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {a.roster.map((r) => (
                <tr key={r.student_id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium text-foreground">{r.email}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3 text-stone-500">{r.submitted_at ? formatDate(r.submitted_at, true) : "—"}</td>
                  <td className="px-4 py-3"><ScorePill score={r.ai_score} scale={a.evaluation_scale} /></td>
                  <td className="px-4 py-3"><ScorePill score={r.teacher_score} scale={a.evaluation_scale} /></td>
                  <td className="px-4 py-3 text-right">
                    {r.submission_id && (
                      <Button size="sm" variant={r.status === "reviewed" ? "outline" : "default"} onClick={() => onOpenSubmission(r.submission_id)}>
                        {r.status === "reviewed" ? "View" : "Review"}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-8 flex justify-end">
        <ConfirmButton onConfirm={remove} confirmText="Delete with all submissions?">
          <Trash2 className="h-4 w-4" /> Delete assignment
        </ConfirmButton>
      </div>
    </div>
  );
}

/* ---------------- tabs of one class ---------------- */
function AssignmentsTab({ cls, onOpen, onChanged }) {
  const [list, setList] = useState(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    api.classroom.assignments(cls.id).then(setList).catch((e) => setError(e.message));
  }, [cls.id]);
  useEffect(load, [load]);

  return (
    <div>
      {creating ? (
        <NewAssignmentForm
          cls={cls}
          onCancel={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            load();
            onChanged();
          }}
        />
      ) : (
        <div className="mb-4 flex justify-end">
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> New assignment
          </Button>
        </div>
      )}
      <ErrorNote>{error}</ErrorNote>
      {!list ? (
        <Spinner />
      ) : list.length === 0 ? (
        <Empty icon={ClipboardList} title="No assignments yet">
          Create the first one — students do it like a normal practice: study the topic, record a video, get AI feedback.
        </Empty>
      ) : (
        <div className="space-y-3">
          {list.map((a) => (
            <button
              key={a.id}
              onClick={() => onOpen(a.id)}
              className="flex w-full flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-4 text-left transition hover:border-primary/40"
            >
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <StatusBadge status={a.closed ? "closed" : "open"} />
                  {a.to_review > 0 && <span className="text-xs font-semibold text-rose-700">{a.to_review} to review</span>}
                </div>
                <div className="truncate font-semibold text-foreground">{a.title}</div>
                <div className="text-sm text-stone-500">
                  Due {formatDate(a.due_date)} · {a.max_minutes} min · {a.evaluation_scale === "ielts" ? "IELTS" : "100-point"}
                </div>
              </div>
              <div className="w-40">
                <div className="mb-1 text-right text-sm text-stone-500">
                  {a.submitted}/{a.total} submitted
                </div>
                <div className="h-2 rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${a.total ? (a.submitted / a.total) * 100 : 0}%` }} />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function StudentsTab({ cls, onChanged }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(() => {
    api.classroom.students(cls.id).then(setList).catch((e) => setError(e.message));
  }, [cls.id]);
  useEffect(load, [load]);

  const remove = async (id) => {
    try {
      await api.classroom.removeStudent(cls.id, id);
      load();
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <ErrorNote>{error}</ErrorNote>
      {!list ? (
        <Spinner />
      ) : list.length === 0 ? (
        <Empty icon={Users} title="No students yet">
          Give students the class code <b className="font-mono text-foreground">{cls.join_code}</b>. They enter it in Profile → Join a class.
        </Empty>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Assignments done</th>
                <th className="px-4 py-3">Practice sessions</th>
                <th className="px-4 py-3">Avg score</th>
                <th className="px-4 py-3">Last active</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium text-foreground">{s.email}</td>
                  <td className="px-4 py-3 text-stone-500">{formatDate(s.joined_at)}</td>
                  <td className="px-4 py-3 text-stone-600">{s.submitted}</td>
                  <td className="px-4 py-3 text-stone-600">{s.sessions}</td>
                  <td className="px-4 py-3"><ScorePill score={s.avg_score} /></td>
                  <td className="px-4 py-3 text-stone-500">{formatDate(s.last_active)}</td>
                  <td className="px-4 py-3 text-right">
                    <ConfirmButton onConfirm={() => remove(s.id)} confirmText="Remove?">
                      <X className="h-4 w-4" /> Remove
                    </ConfirmButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ReviewTab({ cls, queue, onOpen }) {
  const items = queue.filter((q) => q.class_id === cls.id);
  if (items.length === 0) {
    return <Empty icon={Check} title="Nothing to review">New submissions from this class will appear here.</Empty>;
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-500">Lowest AI scores first — they likely need your attention most.</p>
      {items.map((q) => (
        <div key={q.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-4">
          <ScorePill score={q.ai_score} scale={q.evaluation_scale} />
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-foreground">{q.email}</div>
            <div className="text-sm text-stone-500">
              {q.title} · {formatDate(q.submitted_at, true)} {q.late && <StatusBadge status="late" />}
            </div>
          </div>
          <Button size="sm" onClick={() => onOpen(q.id)}>
            Review
          </Button>
        </div>
      ))}
    </div>
  );
}

/* ---------------- class header: name, level, join code ---------------- */
function ClassHeader({ cls, onUpdated, onDeleted }) {
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  const copy = () => {
    navigator.clipboard?.writeText(cls.join_code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  if (editing) {
    return (
      <div className="mb-6">
        <ClassForm
          initial={cls}
          submitLabel="Save"
          onCancel={() => setEditing(false)}
          onSave={async (data) => {
            await api.classroom.updateClass(cls.id, data);
            setEditing(false);
            onUpdated();
          }}
        />
      </div>
    );
  }

  return (
    <div className="mb-6 rounded-3xl border border-border bg-card p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-heading text-2xl font-semibold text-foreground">{cls.name}</h2>
            {cls.level && <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">{cls.level}</span>}
            <button onClick={() => setEditing(true)} title="Rename / change level" className="rounded-full p-1.5 text-stone-400 hover:bg-muted hover:text-foreground">
              <Pencil className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-sm text-stone-500">
            {cls.student_count} students · {cls.open_assignments} open assignments
          </p>
        </div>
        <div className="rounded-2xl bg-muted px-4 py-3">
          <div className="text-xs font-medium uppercase tracking-wider text-stone-500">Class code for students</div>
          <div className="mt-1 flex items-center gap-2">
            <span className="font-mono text-2xl font-bold tracking-[0.2em] text-foreground">{cls.join_code}</span>
            <button onClick={copy} title="Copy" className="rounded-lg p-1.5 text-stone-500 hover:bg-background">
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            </button>
            <button
              title="Make a new code (the old one stops working)"
              onClick={() => api.classroom.newCode(cls.id).then(onUpdated).catch((e) => setError(e.message))}
              className="rounded-lg p-1.5 text-stone-500 hover:bg-background"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-1 text-xs text-stone-500">Students enter it in Profile → Join a class</div>
        </div>
      </div>
      <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>
      <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
        <Button
          size="sm"
          variant="outline"
          onClick={() => api.classroom.exportClass(cls.id, cls.name).catch((e) => setError(e.message))}
        >
          <Download className="h-4 w-4" /> Export results (CSV)
        </Button>
        <ConfirmButton
          onConfirm={() => api.classroom.deleteClass(cls.id).then(onDeleted).catch((e) => setError(e.message))}
          confirmText="Delete class, its assignments and submissions?"
        >
          <Trash2 className="h-4 w-4" /> Delete class
        </ConfirmButton>
      </div>
    </div>
  );
}

/* ---------------- page ---------------- */
export default function InstructorDashboard() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [classes, setClasses] = useState(null);
  const [queue, setQueue] = useState([]);
  const [creatingClass, setCreatingClass] = useState(false);
  const [error, setError] = useState(null);

  const classId = params.get("class");
  const tab = params.get("tab") || "assignments";
  const assignmentId = params.get("assignment");
  const submissionId = params.get("submission");

  const go = (next) => {
    const p = { class: classId, tab, assignment: assignmentId, submission: submissionId, ...next };
    setParams(Object.fromEntries(Object.entries(p).filter(([, v]) => v)));
  };

  const loadClasses = useCallback(async () => {
    try {
      const [list, q] = await Promise.all([api.classroom.classes(), api.classroom.reviewQueue()]);
      setClasses(list);
      setQueue(q);
    } catch (e) {
      setError(e.message);
      setClasses((c) => c || []);
    }
  }, []);
  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const cls = useMemo(() => {
    if (!classes || classes.length === 0) return null;
    return classes.find((c) => c.id === classId) || classes[0];
  }, [classes, classId]);

  const name = user?.display_name?.trim();

  return (
    <div className="min-h-screen">
      <TopNav />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-stone-500">Instructor</p>
            <h1 className="font-heading text-3xl font-semibold text-foreground">{name ? `Hello, ${name}` : "My classes"}</h1>
          </div>
        </div>

        {!name && (
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <UserRound className="h-4 w-4" />
            <span className="flex-1">Add your name so students know who gives them assignments.</span>
            <Link to="/profile" className="font-semibold underline">Set name in Profile</Link>
          </div>
        )}

        <ErrorNote>{error}</ErrorNote>

        {!classes ? (
          <Spinner />
        ) : (
          <>
            {/* class switcher */}
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {classes.map((c) => {
                const active = cls && c.id === cls.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setParams({ class: c.id })}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                      active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-stone-600 hover:border-primary/40"
                    }`}
                  >
                    {c.name}
                    {c.level && <span className={`text-xs ${active ? "opacity-80" : "text-stone-400"}`}>{c.level}</span>}
                    {c.to_review > 0 && (
                      <span className="rounded-full bg-rose-600 px-1.5 text-xs font-bold text-white">{c.to_review}</span>
                    )}
                  </button>
                );
              })}
              <button
                onClick={() => setCreatingClass(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-4 py-2 text-sm font-medium text-stone-500 hover:border-primary/40 hover:text-foreground"
              >
                <Plus className="h-4 w-4" /> New class
              </button>
            </div>

            {(creatingClass || classes.length === 0) && (
              <div className="mb-8">
                {classes.length === 0 && !creatingClass && (
                  <p className="mb-3 text-stone-600">Create your first class. Each class gets its own code that students use to join.</p>
                )}
                <ClassForm
                  submitLabel="Create class"
                  onCancel={classes.length ? () => setCreatingClass(false) : null}
                  onSave={async (data) => {
                    const created = await api.classroom.createClass(data);
                    setCreatingClass(false);
                    await loadClasses();
                    setParams({ class: created.id });
                  }}
                />
              </div>
            )}

            {cls && submissionId ? (
              <SubmissionReview
                submissionId={submissionId}
                onBack={() => go({ submission: null })}
                onSaved={loadClasses}
              />
            ) : cls && assignmentId ? (
              <AssignmentDetail
                assignmentId={assignmentId}
                onBack={() => go({ assignment: null })}
                onOpenSubmission={(id) => go({ assignment: assignmentId, submission: id })}
                onChanged={loadClasses}
              />
            ) : cls ? (
              <>
                <ClassHeader
                  key={cls.id + cls.join_code}
                  cls={cls}
                  onUpdated={loadClasses}
                  onDeleted={() => {
                    setParams({});
                    loadClasses();
                  }}
                />
                <Tabs
                  value={tab}
                  onChange={(t) => go({ tab: t, assignment: null, submission: null })}
                  items={[
                    ["assignments", "Assignments"],
                    ["students", `Students (${cls.student_count})`],
                    ["review", "To review", cls.to_review],
                  ]}
                />
                {tab === "students" ? (
                  <StudentsTab cls={cls} onChanged={loadClasses} />
                ) : tab === "review" ? (
                  <ReviewTab cls={cls} queue={queue} onOpen={(id) => go({ assignment: null, submission: id })} />
                ) : (
                  <AssignmentsTab cls={cls} onOpen={(id) => go({ assignment: id })} onChanged={loadClasses} />
                )}
              </>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}
