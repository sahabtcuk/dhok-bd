(function () {
  "use strict";

  const STORAGE_KEY = "dhok_schedule_bookings_v1";

  const MONTHS_BN = [
    "জানুয়ারি",
    "ফেব্রুয়ারি",
    "মার্চ",
    "এপ্রিল",
    "মে",
    "জুন",
    "জুলাই",
    "আগস্ট",
    "সেপ্টেম্বর",
    "অক্টোবর",
    "নভেম্বর",
    "ডিসেম্বর",
  ];

  const MONTHS_EN = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const TIME_SLOTS = [
    { id: "10:00", label: "10:00 AM", hour: 10, minute: 0 },
    { id: "11:00", label: "11:00 AM", hour: 11, minute: 0 },
    { id: "12:00", label: "12:00 PM", hour: 12, minute: 0 },
    { id: "14:00", label: "02:00 PM", hour: 14, minute: 0 },
    { id: "15:00", label: "03:00 PM", hour: 15, minute: 0 },
    { id: "16:00", label: "04:00 PM", hour: 16, minute: 0 },
    { id: "17:00", label: "05:00 PM", hour: 17, minute: 0 },
    { id: "18:00", label: "06:00 PM", hour: 18, minute: 0 },
    { id: "19:00", label: "07:00 PM", hour: 19, minute: 0 },
  ];

  const calMonthLabel = document.getElementById("dhok-cal-month-label");
  const calDaysEl = document.getElementById("dhok-cal-days");
  const prevBtn = document.getElementById("dhok-cal-prev");
  const nextBtn = document.getElementById("dhok-cal-next");
  const todayBtn = document.getElementById("dhok-cal-today");
  const tzLabelEl = document.getElementById("dhok-schedule-tz");

  const selectedDateEl = document.getElementById("dhok-selected-date-text");
  const slotsGridEl = document.getElementById("dhok-slots-grid");
  const bookingForm = document.getElementById("dhok-booking-form");
  const bookingSubmitBtn = document.getElementById("dhok-booking-submit");
  const bookingMsgEl = document.getElementById("dhok-booking-msg");

  const nameInput = document.getElementById("apt_name");
  const phoneInput = document.getElementById("apt_phone");
  const modeSelect = document.getElementById("apt_mode");
  const noteInput = document.getElementById("apt_note");

  const upcomingBox = document.getElementById("dhok-upcoming-box");
  const upcomingList = document.getElementById("dhok-upcoming-list");

  if (!calDaysEl || !bookingForm) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let viewYear = today.getFullYear();
  let viewMonth = today.getMonth();
  let selectedDateKey = toDateKey(today);
  let selectedSlotId = null;
  let bookings = loadBookings();

  // Show visitor's local timezone automatically ("from anywhere")
  if (tzLabelEl) {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      tzLabelEl.textContent = `Timezone: ${tz} • Working Hours: 10:00 AM – 08:00 PM`;
    } catch (_e) {
      tzLabelEl.textContent = "Working Hours: 10:00 AM – 08:00 PM";
    }
  }

  function toDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function formatDisplayDate(key) {
    const dt = parseDateKey(key);
    const day = dt.getDate();
    const monthBn = MONTHS_BN[dt.getMonth()];
    const monthEn = MONTHS_EN[dt.getMonth()];
    const year = dt.getFullYear();
    return `${day} ${monthBn} ${year} (${monthEn} ${day}, ${year})`;
  }

  function loadBookings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_e) {
      return [];
    }
  }

  function saveBookings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    } catch (_e) {}
  }

  function getBookedSlotsForDate(dateKey) {
    return new Set(bookings.filter((b) => b.date === dateKey).map((b) => b.slotId));
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildGoogleCalendarUrl(booking) {
    const slot = TIME_SLOTS.find((s) => s.id === booking.slotId) || TIME_SLOTS[0];
    const [y, m, d] = booking.date.split("-").map(Number);
    const start = new Date(y, m - 1, d, slot.hour, slot.minute);
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    const fmt = (dt) =>
      dt.getFullYear() +
      String(dt.getMonth() + 1).padStart(2, "0") +
      String(dt.getDate()).padStart(2, "0") +
      "T" +
      String(dt.getHours()).padStart(2, "0") +
      String(dt.getMinutes()).padStart(2, "0") +
      "00";

    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: `Appointment — ${booking.name} (${booking.mode})`,
      dates: `${fmt(start)}/${fmt(end)}`,
      details: `Booking ID: ${booking.bookingId}\nPhone: ${booking.phone}\nMode: ${booking.mode}\nNote: ${booking.note || "N/A"}`,
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  function showMessage(type, text) {
    if (!text) {
      bookingMsgEl.className = "dhok-booking-msg";
      bookingMsgEl.textContent = "";
      return;
    }
    bookingMsgEl.className = `dhok-booking-msg ${type === "error" ? "is-error" : "is-success"}`;
    bookingMsgEl.innerHTML = text;
  }

  function renderCalendar() {
    calMonthLabel.textContent = `${MONTHS_BN[viewMonth]} ${viewYear} (${MONTHS_EN[viewMonth]})`;

    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const todayKey = toDateKey(today);

    const cells = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push('<span class="dhok-cal-day is-empty" aria-hidden="true"></span>');
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(viewYear, viewMonth, day);
      const key = toDateKey(cellDate);
      const isPast = cellDate < today;
      const isToday = key === todayKey;
      const isSelected = key === selectedDateKey;
      const hasBookings = bookings.some((b) => b.date === key);

      const classes = ["dhok-cal-day"];
      if (isPast) classes.push("is-past");
      if (isToday) classes.push("is-today");
      if (isSelected) classes.push("is-selected");

      cells.push(`
        <button
          type="button"
          class="${classes.join(" ")}"
          data-date="${key}"
          ${isPast ? "disabled" : ""}
          aria-label="${MONTHS_EN[viewMonth]} ${day}, ${viewYear}"
        >
          <span>${day}</span>
          ${hasBookings ? '<span class="dhok-cal-dot" title="Booked"></span>' : ""}
        </button>
      `);
    }

    calDaysEl.innerHTML = cells.join("");
  }

  function renderSlots() {
    selectedDateEl.textContent = `📅 ${formatDisplayDate(selectedDateKey)}`;
    const bookedSet = getBookedSlotsForDate(selectedDateKey);

    // Disable slots that already passed if viewing today
    const now = new Date();
    const isToday = selectedDateKey === toDateKey(today);

    if (selectedSlotId && bookedSet.has(selectedSlotId)) {
      selectedSlotId = null;
    }

    slotsGridEl.innerHTML = TIME_SLOTS.map((slot) => {
      const isBooked = bookedSet.has(slot.id);
      const isPassedToday = isToday && slot.hour <= now.getHours();
      const disabled = isBooked || isPassedToday;
      const isSelected = selectedSlotId === slot.id && !disabled;

      return `
        <button
          type="button"
          class="dhok-slot-btn ${isSelected ? "is-selected" : ""}"
          data-slot="${slot.id}"
          ${disabled ? "disabled" : ""}
        >
          ${slot.label}${isBooked ? " (Booked)" : ""}
        </button>
      `;
    }).join("");

    updateSubmitLabel();
  }

  function updateSubmitLabel() {
    const slot = TIME_SLOTS.find((s) => s.id === selectedSlotId);
    if (slot) {
      bookingSubmitBtn.textContent = `অ্যাপয়েন্টমেন্ট কনফার্ম করুন (${slot.label})`;
    } else {
      bookingSubmitBtn.textContent = "সময় সিলেক্ট করে কনফার্ম করুন";
    }
  }

  function renderUpcoming() {
    if (!upcomingBox || !upcomingList) return;
    if (bookings.length === 0) {
      upcomingBox.style.display = "none";
      return;
    }

    upcomingBox.style.display = "block";
    const sorted = [...bookings].sort((a, b) =>
      `${a.date} ${a.slotId}`.localeCompare(`${b.date} ${b.slotId}`)
    );

    upcomingList.innerHTML = sorted
      .map(
        (b) => `
        <div class="dhok-upcoming-item">
          <div class="dhok-upcoming-top">
            <strong>${escapeHtml(b.date)} • ${escapeHtml(b.slotLabel)}</strong>
            <span class="dhok-upcoming-id">${escapeHtml(b.bookingId)}</span>
          </div>
          <div>👤 ${escapeHtml(b.name)} (${escapeHtml(b.phone)})</div>
          <div>📍 ${escapeHtml(b.mode)}${b.note ? " — " + escapeHtml(b.note) : ""}</div>
          <div class="dhok-upcoming-actions">
            <a class="dhok-gcal-link" href="${buildGoogleCalendarUrl(b)}" target="_blank" rel="noopener noreferrer">+ Google Calendar</a>
            <button type="button" class="dhok-cancel-apt-btn" data-cancel-id="${escapeHtml(b.bookingId)}">বাতিল করুন</button>
          </div>
        </div>
      `
      )
      .join("");
  }

  // Navigation events
  prevBtn.addEventListener("click", () => {
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    renderCalendar();
  });

  nextBtn.addEventListener("click", () => {
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    renderCalendar();
  });

  todayBtn.addEventListener("click", () => {
    viewYear = today.getFullYear();
    viewMonth = today.getMonth();
    selectedDateKey = toDateKey(today);
    selectedSlotId = null;
    renderCalendar();
    renderSlots();
  });

  // Select date
  calDaysEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".dhok-cal-day[data-date]");
    if (!btn || btn.disabled) return;
    selectedDateKey = btn.getAttribute("data-date");
    selectedSlotId = null;
    showMessage("", "");
    renderCalendar();
    renderSlots();
  });

  // Select time slot
  slotsGridEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".dhok-slot-btn[data-slot]");
    if (!btn || btn.disabled) return;
    selectedSlotId = btn.getAttribute("data-slot");
    showMessage("", "");
    renderSlots();
  });

  // Cancel local booking
  upcomingList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cancel-id]");
    if (!btn) return;
    const id = btn.getAttribute("data-cancel-id");
    bookings = bookings.filter((b) => b.bookingId !== id);
    saveBookings();
    renderCalendar();
    renderSlots();
    renderUpcoming();
  });

  // Submit booking -> POST /api/booking (with graceful fallback on static hosting)
  bookingForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMessage("", "");

    const slot = TIME_SLOTS.find((s) => s.id === selectedSlotId);
    if (!slot) {
      showMessage("error", "অনুগ্রহ করে প্রথমে একটি ফাঁকা সময় (Time Slot) নির্বাচন করুন।");
      return;
    }

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const mode = modeSelect.value;
    const note = noteInput.value.trim();

    if (name.length < 2) {
      showMessage("error", "অনুগ্রহ করে আপনার নাম লিখুন।");
      nameInput.focus();
      return;
    }

    if (phone.replace(/\D/g, "").length < 7) {
      showMessage("error", "অনুগ্রহ করে সঠিক মোবাইল / WhatsApp নাম্বার লিখুন।");
      phoneInput.focus();
      return;
    }

    const payload = {
      date: selectedDateKey,
      slotId: slot.id,
      slotLabel: slot.label,
      name,
      phone,
      mode,
      note,
      timezone: (() => {
        try {
          return Intl.DateTimeFormat().resolvedOptions().timeZone;
        } catch (_e) {
          return "Asia/Dhaka";
        }
      })(),
    };

    bookingSubmitBtn.disabled = true;
    bookingSubmitBtn.textContent = "বুকিং প্রসেস হচ্ছে...";

    let confirmedBooking = null;

    try {
      const resp = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await resp.json().catch(() => null);
      if (resp.ok && data && data.success && data.booking) {
        confirmedBooking = data.booking;
      } else if (resp.status === 400 && data && data.error) {
        showMessage("error", escapeHtml(data.error));
        bookingSubmitBtn.disabled = false;
        updateSubmitLabel();
        return;
      }
    } catch (_err) {
      // Static fallback (e.g., GitHub Pages / local preview)
    }

    if (!confirmedBooking) {
      confirmedBooking = {
        bookingId: "APT-" + Date.now().toString().slice(-6),
        ...payload,
      };
    }

    bookings.push(confirmedBooking);
    saveBookings();

    const gcalUrl = buildGoogleCalendarUrl(confirmedBooking);
    showMessage(
      "success",
      `✅ অ্যাপয়েন্টমেন্ট কনফার্ম হয়েছে! <strong>${escapeHtml(confirmedBooking.bookingId)}</strong> — ${escapeHtml(
        confirmedBooking.date
      )} (${escapeHtml(confirmedBooking.slotLabel)})। <a href="${gcalUrl}" target="_blank" rel="noopener noreferrer" style="color:#166534;text-decoration:underline;">Google Calendar-এ সেভ করুন →</a>`
    );

    bookingForm.reset();
    selectedSlotId = null;
    bookingSubmitBtn.disabled = false;
    renderCalendar();
    renderSlots();
    renderUpcoming();
  });

  // Initial render
  renderCalendar();
  renderSlots();
  renderUpcoming();
})();
