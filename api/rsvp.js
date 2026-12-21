const RECIPIENT = "maccidokhadija02@gmail.com";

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
      if (new URL(origin).host !== host) return sendJson(res, 403, { error: "Request origin not allowed." });
    } catch {
      return sendJson(res, 403, { error: "Invalid request origin." });
    }
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (cleanString(body.website, 200)) return sendJson(res, 200, { success: true });

  const guestName = cleanString(body.guestName, 120);
  const attendance = cleanString(body.attendance, 40);
  const shortMessage = cleanString(body.shortMessage, 500);

  if (!guestName || guestName.length < 2) {
    return sendJson(res, 400, { error: "Please enter your name." });
  }
  if (!["Joyfully accepts", "Regretfully declines"].includes(attendance)) {
    return sendJson(res, 400, { error: "Please select your attendance response." });
  }

  if (shortMessage.length < 3) {
    return sendJson(res, 400, { error: "Please write a short message." });
  }

  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!apiKey || !senderEmail) {
    console.error("RSVP email configuration missing: BREVO_API_KEY or BREVO_SENDER_EMAIL.");
    return sendJson(res, 503, { error: "RSVP email is temporarily unavailable. Please try again later." });
  }

  const textContent = [
    "A new wedding RSVP has been received.",
    "",
    `Guest name: ${guestName}`,
    `Attendance: ${attendance}`,
    "",
    "Guest message:",
    shortMessage,
    "",
    "Jamil & Khadija | Kamil By Qadr"
  ].join("\\n");

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        sender: { name: "Kamil By Qadr", email: senderEmail },
        to: [{ email: RECIPIENT, name: "Jamil & Khadija" }],
        subject: `Wedding RSVP - ${guestName}`,
        textContent
      }),
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      const providerError = await response.text();
      console.error("Brevo rejected RSVP email:", response.status, providerError.slice(0, 500));
      return sendJson(res, 502, { error: "We could not deliver your RSVP right now. Please try again." });
    }

    return sendJson(res, 200, {
      success: true,
      message: "Your RSVP has been sent successfully. Thank you!"
    });
  } catch (error) {
    console.error("Brevo RSVP delivery failed:", error);
    return sendJson(res, 502, { error: "Email delivery failed. Please try again in a moment." });
  }
};
