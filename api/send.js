const ALLOW_ALL_ORIGINS = false;
const allowedOrigins = new Set([
  "https://YOUR_GITHUB_USERNAME.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
]);

function corsHeaders(origin) {
  const allowedOrigin = allowedOrigins.has(origin) ? origin : "";

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Api-Key",
    "Content-Type": "application/json; charset=utf-8",
    Vary: "Origin",
  };
}

export default async function handler(req, res) {
  const origin = req.headers.origin || "";
  const headers = corsHeaders(origin);

  // Required for browser CORS preflight requests.
  if (req.method === "OPTIONS") {
    return res.status(204).setHeader(headers).end();
  }

  if (req.method !== "POST") {
    return res.status(405).setHeader(headers).json({ error: "Use POST." });
  }

  // Do not rely on CORS as authentication.
  if (req.headers["x-api-key"] !== process.env.ENDPOINT_SECRET) {
    return res.status(401).setHeader(headers).json({ error: "Unauthorized." });
  }

  const { name, email, message } = req.body || {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof message !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !message.trim()
  ) {
    return res
      .status(400)
      .setHeader(headers)
      .json({ error: "Provide name, email, and message." });
  }

  // Basic size cap to reduce abuse.
  if (name.length > 100 || email.length > 254 || message.length > 5000) {
    return res
      .status(400)
      .setHeader(headers)
      .json({ error: "One or more fields are too long." });
  }

  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Website contact <onboarding@resend.dev>",
        to: email.trim(),
        reply_to: email.trim(),
        subject: `Website message from ${name.trim()}`,
        text: [
          `Name: ${name.trim()}`,
          `Email: ${email.trim()}`,
          "",
          message.trim(),
        ].join("\n"),
      }),
    });

    const result = await resendResponse.json();

    if (!resendResponse.ok) {
      console.error("Resend error:", result);
      return res
        .status(502)
        .setHeader(headers)
        .json({ error: "Email provider rejected the request." });
    }

    return res.status(200).setHeader(headers).json({
      ok: true,
      id: result.id,
    });
  } catch (error) {
    console.error("Unexpected send error:", error);

    return res
      .status(500)
      .setHeader(headers)
      .json({ error: "Unable to send email." });
  }
}
