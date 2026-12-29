/**
 * Stands in for the server in tests. List what it should answer, by method and address:
 *
 *   const server = fakeServer({ "POST /ana/api/book": ({ time }) => ({ booked: time }) });
 *   server.sent("POST /ana/api/book") // everything the component sent there
 */
import { vi } from "vitest";

export const refuse = (status, error) => new Response(JSON.stringify({ error }), { status });

export function fakeServer(answers) {
  const calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (address, { method = "GET", body, headers } = {}) => {
      const name = `${method} ${String(address).split("?")[0]}`;
      const sent = typeof body === "string" ? JSON.parse(body) : body;
      calls.push({ name, address: String(address), sent, headers });
      if (!answers[name]) throw new Error(`The test's server has no answer for ${name}`);
      const answer = await answers[name](sent);
      return answer instanceof Response ? answer : Response.json(answer);
    }),
  );
  return {
    calls,
    sent: (name) => calls.filter((call) => call.name === name).map((call) => call.sent),
  };
}
