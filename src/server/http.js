import "server-only";
import crypto from "node:crypto";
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

/** The same, for a screen that asks every few seconds: 304 and no body while nothing has changed. */
export function jsonIfNew(request, body) {
  const text = JSON.stringify(body);
  const version = `"${crypto.createHash("sha1").update(text).digest("base64url")}"`;
  const headers = {
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
    ETag: version,
  };
  /* a server in between may mark it as weak, with W/ in front */
  const seen = request.headers.get("if-none-match")?.replace(/^W\//, "");
  return seen === version
    ? new Response(null, { status: 304, headers })
    : new Response(text, { headers });
}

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

/** A picture kept inside a coach's file as a data address. keep lets browsers and networks store it for a day. */
export function picture(source, keep = false) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(source || "");
  if (!match) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(match[2], "base64"), {
    headers: {
      "Content-Type": match[1],
      "Cache-Control": keep ? "public, max-age=86400" : "no-store",
    },
  });
}
