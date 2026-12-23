import { liveEnabled } from "@/lib/mode";
import { createClient } from "@/lib/claude";
import { SYSTEM_PROMPT, buildUserPrompt } from "@/lib/prompts";
import { checkAccess, createAccessCookie, readAccessCookie } from "@/lib/accessCode";
import { allowRequest, clientIp } from "@/lib/rateLimit";

export const maxDuration = 120;

const FIELD_LIMITS = {
  company: 200,
  role: 200,
  contact: 200,
  context: 4000,
  resume: 8000,
} as const;

type FieldName = keyof typeof FIELD_LIMITS;
type Fields = Partial<Record<FieldName, string>>;

/** Each field must be a string (or absent) within its cap. Returns the offending field name. */
function validateFields(body: Record<string, unknown>): { fields: Fields } | { invalid: FieldName } {
  const fields: Fields = {};
  for (const name of Object.keys(FIELD_LIMITS) as FieldName[]) {
    const value = body[name];
    if (value === undefined || value === null) continue;
    if (typeof value !== "string" || value.length > FIELD_LIMITS[name]) {
      return { invalid: name };
    }
    fields[name] = value;
  }
  return { fields };
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return Response.json({ error: "content-type must be application/json" }, { status: 415 });
  }

  if (!liveEnabled()) {
    return Response.json({ error: "Live mode is disabled" }, { status: 503 });
  }
  const origin = request.headers.get("origin");
  const allowed = process.env.MERIDIAN_ORIGIN || new URL(request.url).origin;
  if (origin && origin !== allowed) {
    return Response.json({ error: "origin not allowed" }, { status: 403 });
  }
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return Response.json({ error: "invalid JSON body" }, { status: 400 });
  }
  const accessCode = body.accessCode;

  // Access gate first, so a stranger never reaches the model.
  const access = checkAccess({
    code: accessCode,
    cookieValue: readAccessCookie(request.headers.get("cookie")),
  });
  if (access.status === "unconfigured") {
    return Response.json({ error: "access not configured" }, { status: 503 });
  }
  if (access.status === "denied") {
    return Response.json({ error: "access code required" }, { status: 401 });
  }
  const responseHeaders: Record<string, string> = {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  };
  if (access.cookie) responseHeaders["Set-Cookie"] = createAccessCookie(access.cookie);

  const validated = validateFields(body);
  if ("invalid" in validated) {
    return Response.json(
      { error: `invalid field: ${validated.invalid}`, field: validated.invalid },
      { status: 400 }
    );
  }
  const { company, role, contact, context, resume } = validated.fields;

  if (!company || !company.trim()) {
    return Response.json({ error: "Company name is required", field: "company" }, { status: 400 });
  }

  const encoder = new TextEncoder();

  if (!allowRequest(clientIp(request))) {
    return Response.json({ error: "too many requests, try again later" }, { status: 429 });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("research: ANTHROPIC_API_KEY is not configured");
    return Response.json({ error: "generation unavailable" }, { status: 503 });
  }

  const userPrompt = buildUserPrompt({
    company: company.trim(),
    role: role?.trim(),
    contact: contact?.trim(),
    context: context?.trim(),
    resume: resume?.trim(),
  });

  const stream = createClient().messages.stream({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    tools: [
      {
        type: "web_search_20250305",
        name: "web_search",
        max_uses: 5,
      },
    ],
    messages: [{ role: "user", content: userPrompt }],
  });

  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            const chunk = `data: ${JSON.stringify({ text: event.delta.text })}\n\n`;
            controller.enqueue(encoder.encode(chunk));
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: "generation failed" })}\n\n`)
        );
        controller.close();
      }
    },
  });

  return new Response(readable, { headers: responseHeaders });
}
