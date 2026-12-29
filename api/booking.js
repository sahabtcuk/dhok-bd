function generateBookingId() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `APT-${y}${m}${d}-${rand}`;
}

async function notifyBooking(booking) {
  const tasks = [];

  if (process.env.ORDER_WEBHOOK_URL) {
    tasks.push(
      fetch(process.env.ORDER_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "appointment_booking", ...booking }),
      }).catch((err) => console.error("Booking webhook failed:", err.message))
    );
  }

  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
    const text = [
      `📅 *নতুন অ্যাপয়েন্টমেন্ট বুকিং*`,
      `🆔 Booking ID: \`${booking.bookingId}\``,
      ``,
      `🗓 তারিখ: ${booking.date}`,
      `⏰ সময়: ${booking.slotLabel}`,
      `🌍 টাইমজোন: ${booking.timezone}`,
      `👤 নাম: ${booking.name}`,
      `📞 ফোন/WhatsApp: ${booking.phone}`,
      `📍 মাধ্যম: ${booking.mode}`,
      booking.note ? `📝 নোট: ${booking.note}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    tasks.push(
      fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: process.env.TELEGRAM_CHAT_ID,
          text,
          parse_mode: "Markdown",
        }),
      }).catch((err) => console.error("Booking Telegram alert failed:", err.message))
    );
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}

module.exports = async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const date = String(body.date || "").trim();
    const slotId = String(body.slotId || "").trim();
    const slotLabel = String(body.slotLabel || slotId).trim();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const mode = String(body.mode || "Online / Phone Call").trim();
    const note = String(body.note || "").trim().slice(0, 500);
    const timezone = String(body.timezone || "Asia/Dhaka").trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !slotId) {
      return res.status(400).json({ success: false, error: "সঠিক তারিখ এবং সময় নির্বাচন করুন।" });
    }
    if (name.length < 2) {
      return res.status(400).json({ success: false, error: "অনুগ্রহ করে আপনার নাম লিখুন।" });
    }
    if (phone.replace(/\D/g, "").length < 7) {
      return res.status(400).json({ success: false, error: "সঠিক মোবাইল নাম্বার লিখুন।" });
    }

    const booking = {
      bookingId: generateBookingId(),
      createdAt: new Date().toISOString(),
      date,
      slotId,
      slotLabel,
      name,
      phone,
      mode,
      note,
      timezone,
    };

    console.log("NEW_DHOK_BOOKING:", JSON.stringify(booking));
    await notifyBooking(booking);

    return res.status(200).json({ success: true, bookingId: booking.bookingId, booking });
  } catch (err) {
    console.error("Booking API error:", err);
    return res.status(500).json({ success: false, error: "বুকিং সাবমিট করতে সমস্যা হয়েছে।" });
  }
};
