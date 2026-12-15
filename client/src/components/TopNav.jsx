import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Mic, BookOpen, ClipboardCheck, ClipboardList, History as HistoryIcon, Settings as SettingsIcon, ShieldCheck, User as UserIcon,
} from "lucide-react";
import StreakCounter from "@/components/practice/StreakCounter";
import { useAuth } from "@/context/Auth";
import { ROLES, homeFor, roleOf } from "@/lib/roles";
import { api } from "@/api/client";

const pill =
  "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition hover:border-primary/40";
const iconPill =
  "inline-flex items-center justify-center rounded-full border p-2 transition hover:border-primary/40";

function navClass(base, active) {
  return `${base} ${
    active ? "border-primary bg-primary text-primary-foreground hover:border-primary" : "border-border bg-card text-stone-600"
  }`;
}

// Each role sees only its own sections. Profile and Settings are for everyone.
const LINKS = {
  [ROLES.STUDENT]: [
    { to: "/", label: "Practice", icon: Mic },
    { to: "/assignments", label: "Assignments", icon: ClipboardCheck, badge: "assignments" },
    { to: "/vocabulary", label: "Vocabulary", icon: BookOpen },
    { to: "/history", label: "Progress", icon: HistoryIcon },
  ],
  [ROLES.INSTRUCTOR]: [{ to: "/instructor", label: "Class", icon: ClipboardList }],
  [ROLES.ADMIN]: [{ to: "/admin", label: "Admin", icon: ShieldCheck }],
};

export default function TopNav() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const role = roleOf(user);
  const home = homeFor(user);
  const links = LINKS[role] || LINKS[ROLES.STUDENT];
  const isActive = (path) => (path === "/" ? pathname === "/" : pathname.startsWith(path));

  // Number on the Assignments button: assignments the student still has to do.
  const [todoCount, setTodoCount] = useState(0);
  useEffect(() => {
    if (role !== ROLES.STUDENT || !user) return undefined;
    const load = () =>
      api.classroom
        .myAssignments()
        .then((list) => setTodoCount(list.filter((a) => a.status === "todo").length))
        .catch(() => setTodoCount(0));
    load();
    window.addEventListener("speaken:progress-changed", load);
    return () => window.removeEventListener("speaken:progress-changed", load);
  }, [role, user, pathname]);

  return (
    <header className="sticky top-0 z-10 border-b border-border/70 bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <Link to={home.path} className="flex items-center gap-2" title={`Go to ${home.label}`}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Mic className="h-4 w-4" />
            </div>
            <span className="font-heading text-lg font-semibold tracking-tight text-foreground">SpeaKen</span>
          </Link>
          {role === ROLES.STUDENT && <StreakCounter />}
        </div>

        <nav className="flex items-center gap-2">
          {links.map(({ to, label, icon: Icon, badge }) => (
            <Link key={to} to={to} className={navClass(pill, isActive(to))}>
              <Icon className="h-4 w-4" /> {label}
              {badge === "assignments" && todoCount > 0 && (
                <span className="ml-0.5 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-rose-600 px-1.5 text-xs font-bold text-white">
                  {todoCount}
                </span>
              )}
            </Link>
          ))}
          <Link to="/profile" title="Profile" className={navClass(iconPill, isActive("/profile"))}>
            <UserIcon className="h-4 w-4" />
          </Link>
          <Link to="/settings" title="Settings" className={navClass(iconPill, isActive("/settings"))}>
            <SettingsIcon className="h-4 w-4" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
