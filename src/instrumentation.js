/** Runs once when the server starts: reminders, retries and visit counts work in the background. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getRuntime } = await import("@/server/runtime");
  getRuntime().startJobs();
}
