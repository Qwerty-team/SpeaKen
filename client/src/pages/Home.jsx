import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ClipboardList, Play } from "lucide-react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { ErrorNote, formatDate } from "@/components/classroom/ui";
import TopNav from "@/components/TopNav";
import PracticeSetup from "@/components/practice/PracticeSetup";
import ResearchPhase from "@/components/practice/ResearchPhase";
import PresentationPhase from "@/components/practice/PresentationPhase";
import EvaluationResults from "@/components/practice/EvaluationResults";

// Netlify stops waiting for the server after ~26 s and answers 504, but the server keeps
// analysing and saves the result into the session. So on a timeout we wait for it.
const isTimeout = (e) => /\((502|503|504)\)|Failed to fetch|NetworkError|Load failed/i.test(e?.message || "");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function analyzeAndWait(payload, sessionId, onWaiting) {
  try {
    return await api.functions.analyzePresentation(payload);
  } catch (e) {
    if (!isTimeout(e) || !sessionId) throw e;
  }
  onWaiting?.();
  const deadline = Date.now() + 3 * 60 * 1000;
  while (Date.now() < deadline) {
    await sleep(8000);
    let s = null;
    try {
      s = await api.sessions.get(sessionId);
    } catch {
      continue; // server busy — try again
    }
    if (s?.transcript && s?.feedback_summary) {
      // Finished: asking again returns the saved analysis immediately.
      return api.functions.analyzePresentation(payload);
    }
  }
  throw new Error("The analysis is taking too long.");
}

const LEVEL_TO_DIFFICULTY = { A1: "beginner", A2: "beginner", B1: "intermediate", B2: "intermediate", C1: "advanced", C2: "advanced" };

// Shown instead of the practice setup when the student opens an assignment.
function AssignmentIntro({ assignment, onStart, loading }) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Link to={`/assignments/${assignment.id}`} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to assignment
      </Link>
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-wider text-accent-foreground">
          <ClipboardList className="h-3.5 w-3.5" /> Assignment · {assignment.class_name}
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold text-foreground sm:text-3xl">{assignment.title}</h1>
        <p className="mt-1 text-sm text-stone-500">
          From {assignment.teacher} · due {formatDate(assignment.due_date, true)} · {assignment.max_minutes} min speaking
        </p>
        <p className="mt-4 whitespace-pre-line leading-relaxed text-stone-600">{assignment.prompt_text}</p>
        <p className="mt-5 rounded-xl bg-muted px-4 py-3 text-sm text-stone-600">
          Same as normal practice: first a study phase, then your camera turns on and you present. When the AI evaluation is
          ready, the result and the video are handed in to your teacher automatically.
        </p>
        <Button size="lg" className="mt-5 w-full" onClick={onStart} disabled={loading}>
          <Play className="h-4 w-4" /> {loading ? "Preparing…" : "Start study phase"}
        </Button>
      </div>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const assignmentId = searchParams.get("assignment");
  const [assignment, setAssignment] = useState(null);
  const [submitState, setSubmitState] = useState(null); // null | "sending" | "done" | error message
  const [stage, setStage] = useState("setup"); // setup | research | presentation | results
  const [session, setSession] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [notice, setNotice] = useState(null);
  const [takeKey, setTakeKey] = useState(0); // bump to restart the camera for a new recording
  const [error, setError] = useState(null);

  // Load the assignment (if the student came from the Assignments page).
  useEffect(() => {
    setAssignment(null);
    setSubmitState(null);
    setSession(null);
    setEvaluation(null);
    setStage("setup");
    if (!assignmentId) return;
    api.classroom
      .myAssignment(assignmentId)
      .then((a) => {
        if (a.status !== "todo") navigate(`/assignments/${a.id}`, { replace: true });
        else setAssignment(a);
      })
      .catch((e) => setError(e.message));
  }, [assignmentId, navigate]);

  // Assignment: the teacher's task becomes the topic of a normal practice session.
  const handleStartAssignment = async () => {
    setGenerating(true);
    setError(null);
    try {
      const created = await api.sessions.create({
        language: "English",
        category: "Assignment",
        difficulty: LEVEL_TO_DIFFICULTY[assignment.level] || "intermediate",
        topic: assignment.title,
        topic_guidance: assignment.prompt_text,
        status: "research",
        research_duration_seconds: 900,
        speaking_time_limit: assignment.max_minutes,
        evaluation_scale: assignment.evaluation_scale,
      });
      setSession({
        ...created,
        _reading_text: assignment.prompt_text,
        _key_facts: [],
        _vocabulary: [],
        _description: `Assignment from ${assignment.teacher} · ${assignment.class_name}`,
      });
      setStage("research");
    } catch (e) {
      setError(e.message || "Could not start the assignment. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const submitToTeacher = async (sessionId) => {
    setSubmitState("sending");
    try {
      await api.classroom.submit(assignment.id, sessionId);
      setSubmitState("done");
      window.dispatchEvent(new Event("speaken:progress-changed")); // assignments badge
    } catch (e) {
      setSubmitState(e.message || "Could not hand in the assignment.");
    }
  };

  const handleGenerate = async (language, category, speakingTimeLimit, difficulty, evaluationScale) => {
    setGenerating(true);
    setError(null);
    try {
      const data = await api.functions.generateTopic({ language, category, difficulty });
      if (data.error) throw new Error(data.error);

      const created = await api.sessions.create({
        language,
        category,
        difficulty,
        topic: data.topic,
        topic_guidance: data.reading_text || "",
        status: "research",
        research_duration_seconds: 900,
        speaking_time_limit: speakingTimeLimit,
        evaluation_scale: evaluationScale,
      });

      setSession({
        ...created,
        _reading_text: data.reading_text || "",
        _key_facts: data.key_facts || [],
        _vocabulary: data.vocabulary || [],
        _description: data.description || "",
      });
      setStage("research");
    } catch (e) {
      setError(e.message || "Failed to generate topic. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const handleStartPresentation = async () => {
    if (!session) return;
    setStage("presentation");
    try {
      await api.sessions.update(session.id, { status: "presentation" });
    } catch {
      // non-fatal
    }
  };

  const handleNewTopic = () => {
    if (session?.id) {
      api.sessions.update(session.id, { status: "abandoned" }).catch(() => {});
    }
    setSession(null);
    setError(null);
    setStage("setup");
  };

  const handleComplete = async (audioBlob, durationSeconds) => {
    setAnalyzing(true);
    setError(null);
    setNotice(null);
    try {
      const upload = await api.uploadFile(audioBlob);
      const file_url = upload.file_url;

      const evalData = await analyzeAndWait(
        {
          audio_url: file_url,
          session_id: session.id,
          language: session.language,
          topic: session.topic,
          difficulty: session.difficulty,
          speaking_duration_seconds: durationSeconds,
          evaluation_scale: session.evaluation_scale,
        },
        session.id,
        () => setNotice("The analysis is taking a bit longer than usual. Please wait, it is still working — don't close the page.")
      );
      if (evalData.error) throw new Error(evalData.error);

      setEvaluation(evalData);

      // The server may answer with the session where this recording was already saved.
      const sessionId = evalData.session_id || session.id;
      if (String(sessionId) !== String(session.id)) setSession((s) => ({ ...s, id: sessionId }));

      await api.sessions.update(sessionId, {
        status: "completed",
        recording_url: file_url,
        transcript: evalData.transcript,
        speaking_duration_seconds: durationSeconds,
        overall_score: evalData.overall_score ?? null,
        overall_band: evalData.overall_band ?? null,
        content_score: evalData.content_score ?? null,
        fluency_score: evalData.fluency_score,
        grammar_score: evalData.grammar_score,
        vocabulary_score: evalData.vocabulary_score,
        pronunciation_score: evalData.pronunciation_score ?? null,
        feedback_summary: evalData.feedback_summary,
        strengths: evalData.strengths,
        improvements: evalData.improvements,
        filler_words_notes: evalData.filler_words_notes,
        words_per_minute: evalData.words_per_minute ?? null,
      });

      setStage("results");
      window.dispatchEvent(new Event("speaken:progress-changed")); // streak in the top bar
      if (assignment) submitToTeacher(sessionId);
    } catch (e) {
      const msg = e.message || "";
      setError(
        /no speech/i.test(msg)
          ? "We couldn't hear any speech in the recording. Check that your microphone is on and not muted, then press “Record again”."
          : `${msg || "Analysis failed."} You can record again or analyze the same video again.`
      );
    } finally {
      setAnalyzing(false);
      setNotice(null);
    }
  };

  const handleNewSession = () => {
    if (assignment) {
      navigate(`/assignments/${assignment.id}`);
      return;
    }
    setSession(null);
    setEvaluation(null);
    setError(null);
    setStage("setup");
  };

  return (
    <div className="min-h-screen">
      <TopNav />

      {notice && (
        <div className="mx-auto mt-4 max-w-2xl px-6">
          <div className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-stone-600">{notice}</div>
        </div>
      )}
      {error && (
        <div className="mx-auto mt-4 max-w-2xl px-6">
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        </div>
      )}

      {stage === "setup" && assignmentId && assignment && (
        <AssignmentIntro assignment={assignment} onStart={handleStartAssignment} loading={generating} />
      )}
      {stage === "setup" && !assignmentId && <PracticeSetup onGenerate={handleGenerate} loading={generating} />}
      {stage === "research" && (
        <ResearchPhase
          session={session}
          onStart={handleStartPresentation}
          onNewTopic={handleNewTopic}
          newTopicLabel={assignment ? "Back to task" : undefined}
        />
      )}
      {stage === "presentation" && (
        <PresentationPhase
          key={takeKey}
          session={session}
          onComplete={handleComplete}
          analyzing={analyzing}
          onRetake={() => {
            setError(null);
            setTakeKey((k) => k + 1);
          }}
        />
      )}
      {stage === "results" && assignment && (
        <div className="mx-auto mt-6 max-w-2xl px-6">
          {submitState === "done" ? (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> Handed in to {assignment.teacher}. You'll see their review in Assignments.
            </div>
          ) : submitState === "sending" || submitState === null ? (
            <div className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-stone-500">Handing in to your teacher…</div>
          ) : (
            <div className="space-y-2">
              <ErrorNote>{submitState}</ErrorNote>
              <Button variant="outline" onClick={() => submitToTeacher(session.id)}>Try again</Button>
            </div>
          )}
        </div>
      )}
      {stage === "results" && (
        <EvaluationResults
          evaluation={evaluation}
          session={session}
          onNewSession={handleNewSession}
          newSessionLabel={assignment ? "Back to assignments" : undefined}
        />
      )}
    </div>
  );
}
