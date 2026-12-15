import React, { useCallback, useEffect, useState } from "react";
import { GraduationCap, LogOut, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/api/client";
import { ConfirmButton, ErrorNote } from "@/components/classroom/ui";

/* Student profile block: classes the student is in, and joining a class with the instructor's code. */

export default function JoinClass() {
  const [classes, setClasses] = useState(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [joinedName, setJoinedName] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    api.classroom
      .myClasses()
      .then(setClasses)
      .catch(() => setClasses([]));
  }, []);
  useEffect(load, [load]);

  const join = async (e) => {
    e.preventDefault();
    setError("");
    setJoinedName("");
    if (!code.trim()) {
      setError("Enter the code your instructor gave you.");
      return;
    }
    setLoading(true);
    try {
      const cls = await api.classroom.join(code.trim());
      setJoinedName(cls.name);
      setCode("");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const leave = async (id) => {
    try {
      await api.classroom.leave(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="mb-1 flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
        <GraduationCap className="h-5 w-5 text-primary" /> My classes
      </h2>
      <p className="mb-5 text-sm text-stone-500">
        Join your instructor's class to get assignments. Ask them for the class code.
      </p>

      {classes && classes.length > 0 && (
        <div className="mb-5 space-y-2">
          {classes.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-muted px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-foreground">
                  {c.name}
                  {c.level && <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">{c.level}</span>}
                </div>
                <div className="text-sm text-stone-500">
                  Instructor: {c.instructor} · {c.student_count} students
                </div>
              </div>
              <ConfirmButton onConfirm={() => leave(c.id)} confirmText="Leave this class?">
                <LogOut className="h-4 w-4" /> Leave
              </ConfirmButton>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={join} className="flex flex-wrap gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Class code, e.g. K7Q2MX"
          aria-label="Class code"
          maxLength={12}
          className="min-w-[200px] flex-1 rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm tracking-widest outline-none focus:border-primary"
        />
        <Button type="submit" disabled={loading}>
          <Plus className="h-4 w-4" /> Join class
        </Button>
      </form>
      <div className="mt-3">
        <ErrorNote>{error}</ErrorNote>
        {joinedName && (
          <p className="text-sm font-medium text-emerald-700">You joined “{joinedName}”. Your assignments are in the Assignments tab.</p>
        )}
      </div>
    </section>
  );
}
