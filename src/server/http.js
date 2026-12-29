import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { isExpected } from "@/lib/domain/errors";
import { ServiceError } from "./integrations";

export class HttpError extends Error {
  status;

  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const json = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

function failure(error) {
  if (error instanceof HttpError) return json({ error: error.message }, error.status);
  if (isExpected(error)) return json({ error: error.message }, 400);
  if (error instanceof ServiceError) {
    console.error(error.message);
    return json({ error: `${error.service} isn’t answering right now. Please try again.` }, 502);
  }
  console.error(error);
  return json({ error: "Something went wrong. Please try again." }, 500);
}

/** Wraps a route handler so every refusal and crash becomes a clear JSON answer. */
export function route(handler) {
  return async (request, context) => {
    try {
      return await handler(request, await context.params);
    } catch (error) {
      unstable_rethrow(error);
      return failure(error);
    }
  };
}

/** The request body as text, refusing anything over the limit before it fills memory. */
export async function readText(request, limit) {
  if (!request.body) return "";
  const chunks = [];
  let size = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new HttpError(413, "That’s too big to send");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/** Insisting on JSON also stops other sites from posting forms here with the coach's cookie. */
export async function readJson(request) {
  if (!/^application\/json/.test(request.headers.get("content-type") || ""))
    throw new HttpError(415, "Send JSON");
  let value = null;
  const text = await readText(request, 6_000_000);
  try {
    value = JSON.parse(text);
  } catch {
    /* answered below */
  }
  if (!value || typeof value !== "object") throw new HttpError(400, "Send JSON");
  return value;
}

/** A picture kept inside a coach's file as a data address. */
export function picture(source) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(source || "");
  if (!match) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(match[2], "base64"), {
    headers: { "Content-Type": match[1], "Cache-Control": "no-store" },
  });
}
