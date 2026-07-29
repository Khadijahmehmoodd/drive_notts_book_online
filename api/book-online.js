// Vercel Serverless Function
// File location: /api/contact-form.js

export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed",
    });
  }

  try {
    console.log("Content-Type:", req.headers["content-type"]);
    console.log("Body:", req.body);

    const {
      name,
      email,

      // Supports both Framer field names
      phone,
      number,

      // Supports both dropdown names
      options,
      Location,

      address,
      town,
      city,
      postcode,
      message,

      // Preferred Lesson Days
      monday,
      tuesday,
      wednesday,
      thursday,
      friday,
      saturday,
      sunday,

      // Preferred Time
      morning,
      afternoon,
      evening,

    } = req.body || {};

    const finalPhone = phone || number;
    const finalOptions = options || Location;

    // Build selected lesson days
    const lessonDays = [];

    if (monday) lessonDays.push("Monday");
    if (tuesday) lessonDays.push("Tuesday");
    if (wednesday) lessonDays.push("Wednesday");
    if (thursday) lessonDays.push("Thursday");
    if (friday) lessonDays.push("Friday");
    if (saturday) lessonDays.push("Saturday");
    if (sunday) lessonDays.push("Sunday");

    // Build selected lesson times
    const lessonTimes = [];

    if (morning) lessonTimes.push("Morning");
    if (afternoon) lessonTimes.push("Afternoon");
    if (evening) lessonTimes.push("Evening");

    const preferredLessonDays =
      lessonDays.length > 0
        ? lessonDays.join(", ")
        : "Not specified";

    const preferredTimes =
      lessonTimes.length > 0
        ? lessonTimes.join(", ")
        : "Not specified";

    console.log("Phone:", finalPhone);
    console.log("Lesson Type:", finalOptions);
    console.log("Preferred Lesson Days:", preferredLessonDays);
    console.log("Preferred Times:", preferredTimes);

    // Validation
    if (
      !name ||
      !email ||
      !finalPhone ||
      !finalOptions ||
      !address ||
      !postcode ||
      !message
    ) {
      return res.status(400).json({
        error:
          "Missing required fields: name, email, phone, lesson type, address, town, city, postcode, message",
      });
    }

    // Prevent default dropdown value
    if (
      finalOptions === "select" ||
      finalOptions === "Enter Lesson Type"
    ) {
      return res.status(400).json({
        error: "Please select a lesson type.",
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        error: "Invalid email address",
      });
    }

    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "Drive Notts <noreply@drivenotts.co.uk>",
        to: ["info@drivenotts.co.uk"],
        reply_to: email,
        subject: `New Booking Form Submission - ${name}`,

        html: `
        <div style="font-family:Arial,Helvetica,sans-serif;max-width:1000px;margin:auto;color:#333;line-height:1.6;">

          <h2 style="color:#1F4A7C;">
           New Booking Form Submission
          </h2>

          <table style="width:100%;border-collapse:collapse;">

            <tr>
              <td style="padding:8px 0;width:180px;"><strong>Name</strong></td>
              <td>${escapeHtml(name)}</td>
            </tr>

            <tr>
              <td style="padding:8px 0;"><strong>Email</strong></td>
              <td>${escapeHtml(email)}</td>
            </tr>

            <tr>
              <td style="padding:8px 0;"><strong>Phone Number</strong></td>
              <td>${escapeHtml(finalPhone)}</td>
            </tr>

            <tr>
              <td style="padding:8px 0;"><strong>Lesson Type</strong></td>
              <td>${escapeHtml(finalOptions)}</td>
            </tr>

            <tr>
              <td style="padding:8px 0;"><strong>Preferred Lesson Days</strong></td>
              <td>${escapeHtml(preferredLessonDays)}</td>
            </tr>

            <tr>
              <td style="padding:8px 0;"><strong>Preferred Time</strong></td>
              <td>${escapeHtml(preferredTimes)}</td>
            </tr>

            <tr>
              <td style="padding:8px 0;"><strong>Address</strong></td>
              <td>${escapeHtml(address)}</td>
            </tr>
             <tr>
              <td style="padding:8px 0;"><strong>Town</strong></td>
              <td>${escapeHtml(town)}</td>
            </tr>
              <tr>
              <td style="padding:8px 0;"><strong>City</strong></td>
              <td>${escapeHtml(city)}</td>
            </tr>

            <tr>
              <td style="padding:8px 0;"><strong>Postcode</strong></td>
              <td>${escapeHtml(postcode)}</td>
            </tr>

            <tr>
              <td style="padding:8px 0;vertical-align:top;">
                <strong>Message</strong>
              </td>
              <td style="padding:8px 0;">
                ${escapeHtml(message).replace(/\n/g, "<br>")}
              </td>
            </tr>

          </table>

          <hr style="margin:30px 0;border:none;border-top:1px solid #ddd;">

          <div style="display:flex;align-items:center;">

            <a
              href="https://www.drivenotts.co.uk"
              target="_blank"
              style="text-decoration:none;"
            >
              <img
              src="https://drive-notts-book-online.vercel.app/driveNotts.svg"
              alt="Drive Notts"
              width="70"
              style="display:block;margin-right:12px;"
            />
            </a>

            <span style="font-size:12px;color:#777;">
             This booking enquiry was submitted through the
              <a
                href="https://www.drivenotts.co.uk"
                target="_blank"
                style="color:#777;text-decoration:none;"
              >
                www.drivenotts.co.uk
              </a>
            </span>

          </div>

        </div>
        `,
      }),
    });

    const data = await resendResponse.json();

    if (!resendResponse.ok) {
      console.error("Resend Error:", data);

      return res.status(502).json({
        error: "Failed to send email",
        details: data,
      });
    }

    return res.status(200).json({
      success: true,
      id: data.id,
    });

  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Internal server error",
      details: err.message,
    });
  }
}

// Prevent HTML injection
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}