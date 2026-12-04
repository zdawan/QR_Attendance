export const createFacultySession = (faculty) => ({ id: faculty?.id || null, role: "faculty", name: faculty?.name || "Faculty", email: faculty?.email || "", createdAt: new Date().toISOString() });
export const isFacultySession = (session) => session?.role === "faculty" && Boolean(session?.id || session?.email);
export default { createFacultySession, isFacultySession };
