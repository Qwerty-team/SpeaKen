// MOCK DATA for the Instructor and Admin dashboards (design preview only).
// Replace with API calls when the backend endpoints are ready.

export const STUDENTS = [
  { id: 1, name: "Aruzhan Sadykova", email: "aruzhan.s@sdu.edu.kz", level: "B1", sessions: 14, avg: 78, trend: +6, lastActive: "Today" },
  { id: 2, name: "Dias Nurlanov", email: "dias.n@sdu.edu.kz", level: "A2", sessions: 9, avg: 54, trend: -3, lastActive: "Yesterday" },
  { id: 3, name: "Madina Akhmetova", email: "madina.a@sdu.edu.kz", level: "B2", sessions: 21, avg: 86, trend: +4, lastActive: "Today" },
  { id: 4, name: "Timur Bekov", email: "timur.b@sdu.edu.kz", level: "B1", sessions: 5, avg: 61, trend: +9, lastActive: "3 days ago" },
  { id: 5, name: "Aigerim Tulegenova", email: "aigerim.t@sdu.edu.kz", level: "C1", sessions: 18, avg: 91, trend: +2, lastActive: "Today" },
  { id: 6, name: "Nursultan Omarov", email: "nursultan.o@sdu.edu.kz", level: "A2", sessions: 3, avg: 47, trend: -5, lastActive: "1 week ago" },
];

export const ASSIGNMENTS = [
  { id: 1, title: "Introduce Your Software Project", level: "B1", maxMinutes: 2, due: "Dec 18", submitted: 14, total: 22, avg: 72, status: "Active" },
  { id: 2, title: "Describe a Memorable Trip", level: "A2", maxMinutes: 2, due: "Dec 20", submitted: 6, total: 22, avg: 65, status: "Active" },
  { id: 3, title: "Online vs Offline Learning", level: "B2", maxMinutes: 3, due: "Dec 12", submitted: 21, total: 22, avg: 79, status: "Closed" },
  { id: 4, title: "Job Interview: Tell Me About Yourself", level: "B1", maxMinutes: 2, due: "Dec 27", submitted: 0, total: 22, avg: null, status: "Draft" },
];

export const SUBMISSIONS = [
  { id: 1, student: "Nursultan Omarov", assignment: "Describe a Memorable Trip", score: 41, duration: "0:48", submitted: "2h ago", flag: "Very short answer" },
  { id: 2, student: "Dias Nurlanov", assignment: "Introduce Your Software Project", score: 52, duration: "1:35", submitted: "5h ago", flag: "Many grammar errors" },
  { id: 3, student: "Timur Bekov", assignment: "Introduce Your Software Project", score: 58, duration: "1:50", submitted: "Yesterday", flag: "Pronunciation" },
  { id: 4, student: "Aruzhan Sadykova", assignment: "Describe a Memorable Trip", score: 81, duration: "2:00", submitted: "Yesterday", flag: null },
  { id: 5, student: "Madina Akhmetova", assignment: "Introduce Your Software Project", score: 88, duration: "1:58", submitted: "2 days ago", flag: null },
];

export const USERS = [
  { id: 1, name: "Kaussar Kadyrbay", email: "kaussar.k@sdu.edu.kz", role: "SYSTEM_ADMINISTRATOR", status: "Active", joined: "Sep 12, 2026", lastLogin: "Today" },
  { id: 2, name: "Dana Serikova", email: "d.serikova@sdu.edu.kz", role: "INSTRUCTOR", status: "Active", joined: "Sep 15, 2026", lastLogin: "Today" },
  { id: 3, name: "Arman Zhaksylykov", email: "a.zhaksylykov@sdu.edu.kz", role: "INSTRUCTOR", status: "Pending", joined: "Dec 10, 2026", lastLogin: "—" },
  { id: 4, name: "Aruzhan Sadykova", email: "aruzhan.s@sdu.edu.kz", role: "STUDENT", status: "Active", joined: "Sep 20, 2026", lastLogin: "Today" },
  { id: 5, name: "Dias Nurlanov", email: "dias.n@sdu.edu.kz", role: "STUDENT", status: "Active", joined: "Sep 21, 2026", lastLogin: "Yesterday" },
  { id: 6, name: "Nursultan Omarov", email: "nursultan.o@sdu.edu.kz", role: "STUDENT", status: "Blocked", joined: "Oct 2, 2026", lastLogin: "1 week ago" },
  { id: 7, name: "Madina Akhmetova", email: "madina.a@sdu.edu.kz", role: "STUDENT", status: "Active", joined: "Oct 5, 2026", lastLogin: "Today" },
];

export const SERVICES = [
  { name: "API server", detail: "Render · speaken.onrender.com", status: "ok", value: "142 ms" },
  { name: "Database", detail: "PostgreSQL", status: "ok", value: "38 / 100 connections" },
  { name: "Speech recognition", detail: "Azure AI Speech (F0)", status: "warn", value: "3.6 / 5 h used" },
  { name: "AI feedback", detail: "Gemini API", status: "ok", value: "212 requests today" },
  { name: "Email", detail: "Password reset & verification", status: "ok", value: "18 sent today" },
];

export const LOGS = [
  { time: "20:31", level: "error", text: "AZURE ERROR: recognition timed out (session #482)" },
  { time: "19:58", level: "warn", text: "Azure free tier at 72% of monthly limit" },
  { time: "18:12", level: "info", text: "Instructor account requested: a.zhaksylykov@sdu.edu.kz" },
  { time: "16:40", level: "info", text: "Deploy live: Real AI analysis (main @ 45fdae6)" },
  { time: "11:05", level: "error", text: "Upload failed: file too large (112 MB)" },
];

export const WEEKLY_SESSIONS = [
  { day: "Mon", value: 34 }, { day: "Tue", value: 41 }, { day: "Wed", value: 29 }, { day: "Thu", value: 52 },
  { day: "Fri", value: 47 }, { day: "Sat", value: 18 }, { day: "Sun", value: 23 },
];

// Instructor's class and the code students use to join it.
export const CLASS_INFO = {
  id: 1,
  name: "Academic English · IT-21",
  code: "IT21-7KQ",
  instructor: "Dana Serikova",
  students: 22,
  inviteLink: "https://speakken.netlify.app/join/IT21-7KQ",
};

export const PENDING_INVITES = [
  { email: "aliya.m@sdu.edu.kz", sent: "Today" },
  { email: "yerlan.k@sdu.edu.kz", sent: "Yesterday" },
];
