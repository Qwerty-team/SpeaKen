import React, { useState } from "react";
import { CheckCircle2, GraduationCap, LogOut, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CLASS_INFO } from "@/data/mockStaff";

/* Student profile block: join an instructor's class with a code.
   MOCK: accepts only the demo code from mockStaff.js. Later: POST /api/classes/join { code }. */

export default function JoinClass({ initialClass = null }) {
  const [joined, setJoined] = useState(initialClass);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const join = async (e) => {
    e.preventDefault();
    setError("");
    const value = code.trim().toUpperCase();
    if (!value) {
      setError("Enter the code your instructor gave you.");
      return;
    }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 300)); // pretend to call the server
    setLoading(false);
    if (value === CLASS_INFO.code) {
      setJoined(CLASS_INFO);
      setCode("");
    } else {
      setError("No class found with this code. Check it with your instructor.");
    }
  };

  return (
    <section>
      <h2 className="mb-4 font-heading text-xl font-semibold text-foreground">My class</h2>

      {joined ? (
        <div className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm sm:flex-row sm:items-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> You're in this class
            </p>
            <p className="font-heading text-lg font-semibold text-foreground">{joined.name}</p>
            <p className="text-sm text-stone-500">
              Instructor: {joined.instructor} · <Users className="inline h-3.5 w-3.5" /> {joined.students} students
            </p>
          </div>
          <Button variant="outline" onClick={() => setJoined(null)}>
            <LogOut className="h-4 w-4" /> Leave class
          </Button>
        </div>
      ) : (
        <form onSubmit={join} className="rounded-3xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-4 flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="font-semibold text-foreground">Join a class</p>
              <p className="text-sm text-stone-500">
                Enter the code from your instructor to get their assignments and feedback.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. IT21-7KQ"
              aria-label="Class code"
              className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 font-mono text-sm uppercase tracking-widest outline-none focus:border-primary"
            />
            <Button type="submit" disabled={loading}>{loading ? "Joining…" : "Join class"}</Button>
          </div>
          {error && <p className="mt-2 text-sm text-rose-700">{error}</p>}
        </form>
      )}
    </section>
  );
}
