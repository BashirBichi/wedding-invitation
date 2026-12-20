const RECIPIENT = "maccidokhadija02@gmail.com";
const MAX_MESSAGE_LENGTH = 1000;

function sendJson(res, status, payload) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function cleanString(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  const origin = req.headers.origin;
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return sendJson(res, 403, { error: "Request origin not allowed." });
      }
    } catch {
      return sendJson(res, 403, { error: "Invalid request origin." });
    }
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  // Quietly accept honeypot submissions without sending email.
  if (cleanString(body.website, 200)) {
    return sendJson(res, 200, { success: true });
  }

  const guestName = cleanString(body.guestName, 120);
  const guestEmail = cleanString(body.guestEmail, 254);
  const attendance = cleanString(body.attendance, 40);
  const guestMessage = cleanString(body.guestMessage, MAX_MESSAGE_LENGTH);
  const guestCount = Number(body.guestCount);

  if (!guestName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) {
    return sendJson(res, 400, { error: "Enter a valid name and email address." });
  }
  if (!["Joyfully accepts", "Regretfully declines"].includes(attendance)) {
    return sendJson(res, 400, { error: "Select an attendance response." });
  }
  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 20) {
    return sendJson(res, 400, { error: "Guest count must be between 1 and 20." });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RSVP_FROM_EMAIL;
  if (!apiKey || !from) {
    console.error("RSVP email is not configured: RESEND_API_KEY or RSVP_FROM_EMAIL is missing.");
    return sendJson(res, 503, { error: "RSVP email is temporarily unavailable. Please try again later." });
  }

  const text = [
    "New wedding RSVP for Jamil & Khadija",
    "",
    `Name: ${guestName}`,
    `Email: ${guestEmail}`,
    `Attendance: ${attendance}`,
    `Number of guests: ${guestCount}`,
    "",
    "Message:",
    guestMessage || "No additional message."
  ].join("\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from,
        to: [RECIPIENT],
        reply_to: guestEmail,
        subject: `Wedding RSVP - ${guestName}`,
        text
      }),
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      const providerError = await response.text();
      console.error("Resend rejected RSVP email:", response.status, providerError.slice(0, 500));
      return sendJson(res, 502, { error: "We could not deliver your RSVP right now. Please try again." });
    }

    return sendJson(res, 200, { success: true, message: "Your RSVP has been sent successfully. Thank you!" });
  } catch (error) {
    console.error("RSVP email delivery failed:", error);
    return sendJson(res, 502, { error: "Email delivery failed. Please try again in a moment." });
  }
};
