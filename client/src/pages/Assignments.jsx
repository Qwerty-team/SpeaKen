import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, BookOpen, CalendarDays, ChevronRight, ClipboardList, Clock, GraduationCap, Hourglass, MessageSquare,
  Mic, Play, Sparkles, Video,
} from "lucide-react";
import TopNav from "@/components/TopNav";
import { Button } from "@/components/ui/button";
import { api, mediaUrl } from "@/api/client";
import { Empty, ErrorNote, ScorePill, Spinner, StatusBadge, Tabs, formatDate } from "@/components/classroom/ui";

/* Student assignments — from the database.
   An assignment is done exactly like normal practice: study the topic → record a video presentation →
   AI evaluation. The finished session is then handed in to the instructor. */

function statusKey(a) {
  if (a.status === "todo" && a.overdue) return "overdue";
  return a.status;
}

function AssignmentCard({ a }) {
  return (
    <Link
      to={`/assignments/${a.id}`}
      className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 transition hover:border-primary/40"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
        <ClipboardList className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex items-center gap-2">
          <StatusBadge status={statusKey(a)} />
          <span className="truncate text-xs text-stone-400">
            {a.class_name} · {a.teacher}
          </span>
        </div>
        <div className="truncate font-semibold text-foreground">{a.title}</div>
        <div className="text-sm text-stone-500">
          {a.status === "todo"
            ? `Due ${formatDate(a.due_date, true)} · ${a.max_minutes} min speaking`
            : `Submitted ${formatDate(a.submitted_at, true)}`}
        </div>
      </div>
      {a.status === "graded" && <ScorePill score={a.teacher_score ?? a.ai_score} scale={a.evaluation_scale} />}
      <ChevronRight className="h-5 w-5 text-stone-400" />
    </Link>
  );
}

function AssignmentList() {
  const [list, setList] = useState(null);
  const [hasClass, setHasClass] = useState(true);
  const [tab, setTab] = useState("todo");
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api.classroom.myAssignments(), api.classroom.myClasses()])
      .then(([items, classes]) => {
        setList(items);
        setHasClass(classes.length > 0);
      })
      .catch((e) => {
        setError(e.message);
        setList([]);
      });
  }, []);

  const groups = useMemo(() => {
    const g = { todo: [], submitted: [], graded: [] };
    (list || []).forEach((a) => g[a.status]?.push(a));
    return g;
  }, [list]);

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <h1 className="mb-1 font-heading text-3xl font-semibold text-foreground">Assignments</h1>
      <p className="mb-6 text-stone-500">Tasks from your instructor. Each one works like a normal practice session.</p>
      <ErrorNote>{error}</ErrorNote>

      {!list ? (
        <Spinner />
      ) : !hasClass ? (
        <Empty icon={GraduationCap} title="You are not in a class yet">
          Ask your instructor for the class code and enter it in{" "}
          <Link to="/profile" className="font-semibold text-primary underline">
            Profile → My classes
          </Link>
          .
        </Empty>
      ) : (
        <>
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              ["todo", "To do", groups.todo.length],
              ["submitted", "Waiting for review"],
              ["graded", "Graded"],
            ]}
          />
          {groups[tab].length === 0 ? (
            <Empty icon={ClipboardList} title={tab === "todo" ? "Nothing to do — well done!" : "Nothing here yet"} />
          ) : (
            <div className="space-y-3">
              {groups[tab].map((a) => (
                <AssignmentCard key={a.id} a={a} />
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}

function Step({ icon: Icon, title, text }) {
  return (
    <div className="flex gap-3 rounded-2xl bg-muted p-4">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
      <div>
        <div className="text-sm font-semibold text-foreground">{title}</div>
        <div className="text-sm text-stone-500">{text}</div>
      </div>
    </div>
  );
}

function AssignmentDetail({ id }) {
  const navigate = useNavigate();
  const [a, setA] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.classroom.myAssignment(id).then(setA).catch((e) => setError(e.message));
  }, [id]);

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <Link to="/assignments" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All assignments
      </Link>
      <ErrorNote>{error}</ErrorNote>
      {!a && !error && <Spinner />}
      {a && (
        <>
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <div className="mb-2 flex items-center gap-2">
              <StatusBadge status={statusKey(a)} />
              <span className="text-xs font-medium uppercase tracking-wider text-stone-400">
                {a.class_name} · {a.teacher}
              </span>
            </div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">{a.title}</h1>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-stone-600">{a.prompt_text}</p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-500">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4" /> Due {formatDate(a.due_date, true)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" /> {a.max_minutes} min speaking
              </span>
              <span>Scale: {a.evaluation_scale === "ielts" ? "IELTS band" : "100-point"}</span>
            </div>
          </div>

          {a.status === "todo" && (
            <div className="mt-6">
              <div className="grid gap-3 sm:grid-cols-3">
                <Step icon={BookOpen} title="1. Study" text="Read the task and prepare your ideas." />
                <Step icon={Video} title="2. Present" text={`Record a video, up to ${a.max_minutes} min.`} />
                <Step icon={Sparkles} title="3. Get feedback" text="AI scores it and it goes to your teacher." />
              </div>
              {a.closed ? (
                <p className="mt-5 rounded-xl bg-muted px-4 py-3 text-sm text-stone-600">This assignment is closed.</p>
              ) : (
                <Button size="lg" className="mt-5 w-full" onClick={() => navigate(`/?assignment=${a.id}`)}>
                  <Play className="h-4 w-4" /> Start assignment
                </Button>
              )}
            </div>
          )}

          {a.status !== "todo" && (
            <div className="mt-6 space-y-4">
              {a.status === "graded" ? (
                <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-6">
                  <h2 className="mb-3 flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
                    <MessageSquare className="h-5 w-5 text-emerald-700" /> Teacher's review
                  </h2>
                  <div className="flex flex-wrap items-center gap-6">
                    <div>
                      <div className="text-xs uppercase tracking-wider text-stone-500">Teacher's score</div>
                      <ScorePill score={a.teacher_score ?? a.ai_score} scale={a.evaluation_scale} />
                    </div>
                    <div>
                      <div className="text-xs uppercase tracking-wider text-stone-500">AI score</div>
                      <ScorePill score={a.ai_score} scale={a.evaluation_scale} />
                    </div>
                  </div>
                  {a.teacher_comment && <p className="mt-4 whitespace-pre-line text-stone-700">{a.teacher_comment}</p>}
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  <Hourglass className="h-4 w-4" /> Submitted {formatDate(a.submitted_at, true)}. Waiting for your teacher's review.
                  <span className="ml-auto flex items-center gap-2">
                    AI score <ScorePill score={a.ai_score} scale={a.evaluation_scale} />
                  </span>
                </div>
              )}
              {a.recording_url && (
                <div className="rounded-3xl border border-border bg-card p-4">
                  <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <Mic className="h-4 w-4" /> Your presentation
                  </div>
                  <video src={mediaUrl(a.recording_url)} controls playsInline className="aspect-video w-full rounded-2xl bg-black object-contain" />
                </div>
              )}
              {a.feedback_summary && (
                <div className="rounded-2xl border border-border bg-card p-5 text-sm text-stone-600">
                  <div className="mb-1 font-semibold text-foreground">AI summary</div>
                  {a.feedback_summary}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default function Assignments() {
  const { id } = useParams();
  return (
    <div className="min-h-screen">
      <TopNav />
      {id ? <AssignmentDetail id={id} /> : <AssignmentList />}
    </div>
  );
}
