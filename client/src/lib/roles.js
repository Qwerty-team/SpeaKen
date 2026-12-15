// Roles come from the server (users.role). A user without a role is treated as a student.
export const ROLES = {
  STUDENT: "STUDENT",
  INSTRUCTOR: "INSTRUCTOR",
  ADMIN: "SYSTEM_ADMINISTRATOR",
};

export function roleOf(user) {
  return user?.role || ROLES.STUDENT;
}

export function isStudent(user) {
  return roleOf(user) === ROLES.STUDENT;
}

// Where each role lands after login and where "Back" / the logo lead.
const HOME = {
  [ROLES.STUDENT]: { path: "/", label: "practice" },
  [ROLES.INSTRUCTOR]: { path: "/instructor", label: "class" },
  [ROLES.ADMIN]: { path: "/admin", label: "admin" },
};

export function homeFor(user) {
  return HOME[roleOf(user)] || HOME[ROLES.STUDENT];
}
