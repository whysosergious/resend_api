const allowedOrigins = new Set([
  "https://YOUR_GITHUB_USERNAME.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
]);

function setCorsHeaders(res, origin) {
  const allowedOrigin = allowedOrigins.has(origin) ? origin : "";

  if (allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Api-Key");
  res.setHeader("Vary", "Origin");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
}

export default async function handler(req, res) {
  const origin = req.headers.origin || "";

  // CORS preflight
  if (req.method === "OPTIONS") {
    setCorsHeaders(res, origin);
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    setCorsHeaders(res, origin);
    return res.status(405).json({ error: "Use POST." });
  }

  // Secret check
  if (req.headers["x-api-key"] !== process.env.ENDPOINT_SECRET) {
    setCorsHeaders(res, origin);
    return res.status(401).json({ error: "Unauthorized." });
  }

  const { name, to_email, email, message } = req.body || {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof message !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !message.trim()
  ) {
    setCorsHeaders(res, origin);
    return res.status(400).json({ error: "Provide name, email, and message." });
  }

  if (name.length > 100 || email.length > 254 || message.length > 5000) {
    setCorsHeaders(res, origin);
    return res.status(400).json({ error: "One or more fields are too long." });
  }

  const toAddresses = [to_email.trim()];

  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Website contact <onboarding@resend.dev>", // or your verified domain
        to: toAddresses,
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
      setCorsHeaders(res, origin);
      return res
        .status(502)
        .json({ error: "Email provider rejected the request." });
    }

    setCorsHeaders(res, origin);
    return res.status(200).json({
      ok: true,
      id: result.id,
    });
  } catch (error) {
    console.error("Unexpected send error:", error);
    setCorsHeaders(res, origin);
    return res.status(500).json({ error: "Unable to send email." });
  }
}
