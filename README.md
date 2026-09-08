# Vercel + Resend Email Endpoint

Minimal serverless endpoint that sends emails via Resend. Used from static sites (e.g. GitHub Pages) without exposing your Resend API key.

## Structure

```text
api/
  send.js          # Vercel Function: POST /api/send
vercel.json        # optional function config
.gitignore
README.md
```

## Environment Variables (Vercel)

Set these in **Vercel Project → Settings → Environment Variables**:

- `RESEND_API_KEY` – your Resend API key (`re_...`)
- `ENDPOINT_SECRET` – a random secret string used as `X-Api-Key` from the client

Both should be set for **Production** (and **Preview** if desired).

## Usage

Endpoint:

```text
POST https://YOUR_PROJECT.vercel.app/api/send
```

Headers:

```http
Content-Type: application/json
X-Api-Key: YOUR_ENDPOINT_SECRET
```

Body:

```json
{
  "name": "Your Name",
  "email": "you@example.com",
  "message": "Your message"
}
```

Response:

```json
{ "ok": true, "id": "resend_email_id" }
```

## Example (browser)

```js
async function sendEmail({ name, email, message }) {
  const res = await fetch("https://YOUR_PROJECT.vercel.app/api/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": "YOUR_ENDPOINT_SECRET",
    },
    body: JSON.stringify({ name, email, message }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to send email");
  return data;
}
```

## Notes

- `from` address must be a verified domain in Resend, or use `onboarding@resend.dev` for testing.
- `to` is hard‑coded in the function; `reply_to` comes from `email` in the request.
- For production use, consider adding CAPTCHA and/or rate limiting.
