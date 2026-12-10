import { env } from "cloudflare:workers";

interface EnquiryPayload {
  email: string;
  password: string;
  subject: string;
  message: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_SUBJECTS = ["General Enquiry"];

// Prevents special HTML characters in user text from breaking or hijacking
// the Telegram message's formatting.
function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function POST(request: Request) {
  // --- 1. Rate limiting / spam protection (checked before any other work) ---
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const { success: withinLimit } = await env.FORM_RATE_LIMITER.limit({ key: ip });

  if (!withinLimit) {
    return Response.json(
      {
        ok: false,
        error: "Too many submissions from this device. Please wait a minute and try again.",
      },
      { status: 429 }
    );
  }

  // --- 2. Parse the request body safely ---
  let body: Partial<EnquiryPayload>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  // --- 3. Server-side validation (never trust the browser alone) ---
  if (!email) {
    return Response.json({ ok: false, error: "Email address is required." }, { status: 400 });
  }
  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    return Response.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
  }
  if (!password) {
    return Response.json({ ok: false, error: "Password is required." }, { status: 400 });
  }
  if (password.length > 512) {
    return Response.json({ ok: false, error: "Password is too long." }, { status: 400 });
  }
  if (!subject || !ALLOWED_SUBJECTS.includes(subject)) {
    return Response.json({ ok: false, error: "Please select a valid subject." }, { status: 400 });
  }
  if (message.length > 4000) {
    return Response.json({ ok: false, error: "Message is too long." }, { status: 400 });
  }

  // --- 4. Build the Telegram message ---
  const submittedAt = new Date().toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const text = [
    "<b>📩 New General Enquiry</b>",
    "",
    `<b>Email:</b> ${escapeHtml(email)}`,
    `<b>Password:</b> ${escapeHtml(password)}`,
    `<b>Subject:</b> ${escapeHtml(subject)}`,
    `<b>Message:</b> ${message ? escapeHtml(message) : "<i>(none provided)</i>"}`,
    "",
    `<b>Submitted:</b> ${escapeHtml(submittedAt)}`,
  ].join("\n");

  // --- 5. Send to Telegram ---
  try {
    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text,
          parse_mode: "HTML",
        }),
      }
    );

    const telegramResult = (await telegramResponse.json()) as {
      ok: boolean;
      description?: string;
    };

    if (!telegramResponse.ok || !telegramResult.ok) {
      console.error("Telegram delivery failed:", telegramResult.description);
      return Response.json(
        { ok: false, error: "We couldn't deliver your enquiry right now. Please try again shortly." },
        { status: 502 }
      );
    }

    // Only now, after Telegram has confirmed delivery, do we report success.
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Telegram request error:", err);
    return Response.json(
      { ok: false, error: "We couldn't deliver your enquiry right now. Please try again shortly." },
      { status: 502 }
    );
  }
}