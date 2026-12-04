export const createStudentSession = (student) => ({ id: student?.id || null, role: "student", name: student?.name || "Student", registerNumber: student?.registerNumber || "", createdAt: new Date().toISOString() });
export const isStudentSession = (session) => session?.role === "student" && Boolean(session?.id || session?.registerNumber);
export default { createStudentSession, isStudentSession };
