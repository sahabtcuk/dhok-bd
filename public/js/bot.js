(function () {
  "use strict";

  const SpeechRecognitionAPI =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const speechSynth = "speechSynthesis" in window ? window.speechSynthesis : null;

  let isOpen = false;
  let voiceReplyEnabled = true;
  let currentLang = "bn-BD"; // "bn-BD" | "en-US"
  let isListening = false;
  let inCallMode = false;
  let recognition = null;
  let greetedInChat = false;

  // Mount DOM cleanly
  const root = document.createElement("div");
  root.className = "dhok-bot-root";
  root.innerHTML = `
    <div id="dhok-bot-greeting" class="dhok-bot-greeting" role="status">
      <button type="button" id="dhok-bot-greeting-close" class="dhok-bot-greeting-close" aria-label="Close">×</button>
      👋 <strong>আসসালামু আলাইকুম!</strong> আমি আপনার স্মার্ট শপ অ্যাসিস্ট্যান্ট। শাকসবজি, ঢোক বা অর্ডার নিয়ে চ্যাট বা ভয়েসে কথা বলুন!
    </div>

    <div id="dhok-bot-panel" class="dhok-bot-panel" aria-hidden="true">
      <div class="dhok-bot-header">
        <div class="dhok-bot-identity">
          <div class="dhok-bot-avatar">🤖</div>
          <div>
            <div class="dhok-bot-name">ঢোক স্মার্ট অ্যাসিস্ট্যান্ট</div>
            <div class="dhok-bot-status"><span class="dhok-bot-dot"></span> অনলাইন • চ্যাট ও ভয়েস</div>
          </div>
        </div>
        <div class="dhok-bot-head-actions">
          <button type="button" id="dhok-bot-voice-toggle" class="dhok-bot-icon-btn is-active" title="অডিও উত্তর চালু/বন্ধ">🔊</button>
          <button type="button" id="dhok-bot-close" class="dhok-bot-icon-btn" aria-label="Close chat">✕</button>
        </div>
      </div>

      <div class="dhok-bot-subbar">
        <div class="dhok-bot-lang-switch" role="group" aria-label="Language">
          <button type="button" class="dhok-bot-lang-btn is-active" data-lang="bn-BD">বাংলা</button>
          <button type="button" class="dhok-bot-lang-btn" data-lang="en-US">English</button>
        </div>
        <button type="button" id="dhok-bot-start-call" class="dhok-bot-call-pill">📞 অডিও কল মোড</button>
      </div>

      <div id="dhok-bot-messages" class="dhok-bot-messages"></div>

      <div class="dhok-bot-chips">
        <button type="button" class="dhok-bot-chip" data-q="শাকসবজির দাম কত?">🥬 শাকসবজির দাম</button>
        <button type="button" class="dhok-bot-chip" data-q="ঢোকের দাম ও প্যাক কত?">🥤 ঢোকের দাম</button>
        <button type="button" class="dhok-bot-chip" data-q="ডেলিভারি চার্জ কত?">🚚 ডেলিভারি চার্জ</button>
        <button type="button" class="dhok-bot-chip" data-q="কীভাবে অর্ডার করব?">🛒 অর্ডার নিয়ম</button>
        <button type="button" class="dhok-bot-chip" data-q="অ্যাপয়েন্টমেন্ট বা শিডিউল বুক করব কীভাবে?">📅 শিডিউল বুকিং</button>
        <button type="button" class="dhok-bot-chip" data-q="ঢোকের উপকারিতা ও খাওয়ার নিয়ম কী?">🌿 উপকারিতা</button>
      </div>

      <form id="dhok-bot-composer" class="dhok-bot-composer">
        <button type="button" id="dhok-bot-mic" class="dhok-bot-mic-btn" title="কথা বলে প্রশ্ন করুন">🎤</button>
        <input
          type="text"
          id="dhok-bot-input"
          class="dhok-bot-input"
          placeholder="এখানে লিখুন বা 🎤 চেপে কথা বলুন..."
          autocomplete="off"
        />
        <button type="submit" class="dhok-bot-send-btn" aria-label="Send">➤</button>
      </form>

      <!-- Audio Call Mode Overlay -->
      <div id="dhok-voice-call-overlay" class="dhok-voice-call-overlay">
        <div class="dhok-call-top">
          <span id="dhok-call-badge" class="dhok-call-badge">● অডিও কল কানেক্টেড</span>
          <h4 class="dhok-call-title">ঢোক ভয়েস অ্যাসিস্ট্যান্ট</h4>
        </div>

        <div id="dhok-call-orb-wrap" class="dhok-call-orb-wrap">
          <span class="dhok-call-ring"></span>
          <span class="dhok-call-ring"></span>
          <div class="dhok-call-orb">🎙️</div>
        </div>

        <div id="dhok-call-transcript" class="dhok-call-transcript">
          আসসালামু আলাইকুম! নিচের "কথা বলুন" বাটনে চাপ দিয়ে আপনার প্রশ্ন বলুন।
        </div>

        <div class="dhok-call-controls">
          <button type="button" id="dhok-call-talk-btn" class="dhok-call-talk-btn">🎤 কথা বলুন</button>
          <button type="button" id="dhok-call-end-btn" class="dhok-call-end-btn">কল কাটুন</button>
        </div>
      </div>
    </div>

    <button type="button" id="dhok-bot-launcher" class="dhok-bot-launcher" aria-label="Open Assistant">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2C6.48 2 2 6.03 2 11c0 2.61 1.24 4.96 3.22 6.6-.13 1.28-.67 2.58-1.45 3.55a.5.5 0 0 0 .44.82c1.82-.19 3.63-.88 4.86-1.78.93.26 1.92.41 2.93.41 5.52 0 10-4.03 10-9S17.52 2 12 2zm-3.5 9.75a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm3.5 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm3.5 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z"/>
      </svg>
      <span id="dhok-bot-badge" class="dhok-bot-badge">1</span>
    </button>
  `;
  document.body.appendChild(root);

  const greetingEl = document.getElementById("dhok-bot-greeting");
  const greetingCloseBtn = document.getElementById("dhok-bot-greeting-close");
  const launcherBtn = document.getElementById("dhok-bot-launcher");
  const badgeEl = document.getElementById("dhok-bot-badge");
  const panelEl = document.getElementById("dhok-bot-panel");
  const closeBtn = document.getElementById("dhok-bot-close");
  const voiceToggleBtn = document.getElementById("dhok-bot-voice-toggle");
  const startCallBtn = document.getElementById("dhok-bot-start-call");
  const messagesEl = document.getElementById("dhok-bot-messages");
  const composerEl = document.getElementById("dhok-bot-composer");
  const inputEl = document.getElementById("dhok-bot-input");
  const micBtn = document.getElementById("dhok-bot-mic");
  const langBtns = root.querySelectorAll(".dhok-bot-lang-btn");

  const callOverlay = document.getElementById("dhok-voice-call-overlay");
  const callBadge = document.getElementById("dhok-call-badge");
  const callOrbWrap = document.getElementById("dhok-call-orb-wrap");
  const callTranscript = document.getElementById("dhok-call-transcript");
  const callTalkBtn = document.getElementById("dhok-call-talk-btn");
  const callEndBtn = document.getElementById("dhok-call-end-btn");

  function speakText(text) {
    if (!speechSynth || !voiceReplyEnabled) return;
    try {
      speechSynth.cancel();
      const clean = String(text)
        .replace(/[\u{1F300}-\u{1FAFF}•✓✕➤]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (!clean) return;
      const utter = new SpeechSynthesisUtterance(clean);
      const isEnglish = /^[a-zA-Z0-9\s.,!?'"৳\-:/()]+$/.test(clean);
      utter.lang = isEnglish ? "en-US" : currentLang;
      utter.rate = 1.0;

      const voices = speechSynth.getVoices();
      const preferred = voices.find((v) =>
        v.lang.toLowerCase().startsWith(isEnglish ? "en" : "bn")
      );
      if (preferred) utter.voice = preferred;

      utter.onstart = () => {
        if (inCallMode) {
          callOrbWrap.classList.add("is-active");
          callBadge.textContent = "🔊 অ্যাসিস্ট্যান্ট কথা বলছে...";
        }
      };
      utter.onend = () => {
        if (inCallMode && !isListening) {
          callOrbWrap.classList.remove("is-active");
          callBadge.textContent = "● অডিও কল কানেক্টেড";
        }
      };
      speechSynth.speak(utter);
    } catch (_e) {}
  }

  function addMessage(sender, text, actions) {
    const row = document.createElement("div");
    row.className = `dhok-msg-row ${sender === "user" ? "is-user" : "is-bot"}`;

    const bubble = document.createElement("div");
    bubble.className = "dhok-msg-bubble";
    bubble.textContent = text;
    row.appendChild(bubble);

    if (Array.isArray(actions) && actions.length > 0) {
      const actWrap = document.createElement("div");
      actWrap.className = "dhok-msg-actions";
      actions.forEach((act) => {
        const a = document.createElement("button");
        a.type = "button";
        a.className = "dhok-msg-action-btn";
        a.textContent = act.label;
        a.addEventListener("click", () => {
          if (act.href) {
            const target = document.querySelector(act.href);
            if (target) {
              closePanel();
              target.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          } else if (act.prompt) {
            handleUserMessage(act.prompt);
          }
        });
        actWrap.appendChild(a);
      });
      row.appendChild(actWrap);
    }

    messagesEl.appendChild(row);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function getSmartReply(raw) {
    const q = String(raw || "").toLowerCase().trim();
    const isEn = currentLang === "en-US" && /^[a-z0-9\s?!.,'-]+$/i.test(q);

    // 1. Greetings
    if (
      /^(hi|hello|hey|hlw|salam|assalamu|assalam|good morning|good evening|হাই|হ্যালো|হেলো|সালাম|আসসালামু|নমস্কার|কেমন আছেন)/.test(
        q
      )
    ) {
      if (isEn) {
        return {
          text: "Hello! Welcome to Dhok Fresh & Natural Shop 👋\nHow can I help you today? You can ask about fresh vegetables, Dhok packs, delivery charges, or booking an appointment.",
          actions: [
            { label: "🥬 Fresh Vegetables", href: "#fresh-veggies" },
            { label: "🛒 Order Now", href: "#order1" },
            { label: "📅 Book Schedule", href: "#schedule" },
          ],
        };
      }
      return {
        text: "ওয়ালাইকুম আসসালাম! হাই 👋 আমাদের ওয়েবসাইটে স্বাগতম।\nআমি আপনাকে কীভাবে সাহায্য করতে পারি? তাজা শাকসবজি, ঢোক, ডেলিভারি চার্জ বা শিডিউল বুকিং — যেকোনো বিষয়ে প্রশ্ন করতে পারেন!",
        actions: [
          { label: "🥬 শাকসবজি দেখুন", href: "#fresh-veggies" },
          { label: "🛒 অর্ডার ফর্ম", href: "#order1" },
          { label: "📅 শিডিউল বুক করুন", href: "#schedule" },
        ],
      };
    }

    // 2. Vegetables / Shak-Shobji
    if (
      /(শাক|সবজি|লাল শাক|পালং|লাউ|টমেটো|বেগুন|মরিচ|ধনেপাতা|veg|vegetable|shak|shobji|spinach|tomato|eggplant|lau|chili)/.test(
        q
      )
    ) {
      return {
        text:
          "🥬 আমাদের প্রতিদিনের তাজা ও ফরমালিনমুক্ত শাকসবজির দাম:\n" +
          "• লাল শাক (১ আঁটি): ৩০৳\n" +
          "• পালং শাক (১ আঁটি): ৪০৳\n" +
          "• কচি দেশি লাউ (১ পিস): ৬৫৳\n" +
          "• পাকা দেশি টমেটো (১ কেজি): ৭০৳\n" +
          "• তাজা বেগুন (১ কেজি): ৬০৳\n" +
          "• কাঁচা মরিচ ও ধনেপাতা (২৫০ গ্রাম): ৪৫৳\n\nউপরের শাকসবজি সেকশন থেকে এক ক্লিকেই অর্ডার লিস্টে যোগ করতে পারবেন!",
        actions: [
          { label: "🥬 শাকসবজি সেকশনে যান", href: "#fresh-veggies" },
          { label: "🛒 অর্ডার কনফার্ম করুন", href: "#order1" },
        ],
      };
    }

    // 3. Dhok prices & packs
    if (
      /(ঢোক|dhok|দাম|price|pack|প্যাক|combo|কম্বো|family|ফ্যামিলি|500|1500|jar|জার|কত টাকা)/.test(
        q
      )
    ) {
      return {
        text:
          "🥤 Dhok (ঢোক) প্রাকৃতিক রিফ্রেশমেন্ট প্যাকসমূহ:\n" +
          "• ৫০০ গ্রাম (১ জার): ৫৫০৳ (সাশ্রয় ৫০৳)\n" +
          "• ঢোক কম্বো ১৫০০ গ্রাম (৩ জার): ১,৬০০৳ (সাশ্রয় ২০০৳)\n" +
          "• পাওয়ার কম্বো (৫ পিস): ২,৫০০৳ (সাশ্রয় ৫০০৳)\n" +
          "• ফ্যামিলি প্যাক (১০ পিস): ৫,০০০৳ (সাশ্রয় ১,০০০৳)\n\nনিচের অর্ডার ফর্ম থেকে পছন্দের প্যাক সিলেক্ট করে অর্ডার করতে পারবেন।",
        actions: [
          { label: "🛒 এখনই অর্ডার করুন", href: "#order1" },
          { label: "🚚 ডেলিভারি চার্জ", prompt: "ডেলিভারি চার্জ কত?" },
        ],
      };
    }

    // 4. Delivery / Shipping / Payment
    if (
      /(ডেলিভারি|delivery|shipping|চার্জ|charge|ঢাকা|dhaka|ক্যাশ|cash|cod|পেমেন্ট|payment|কুরিয়ার)/.test(
        q
      )
    ) {
      return {
        text:
          "🚚 ডেলিভারি চার্জ ও পেমেন্ট ব্যবস্থা:\n" +
          "• ঢাকা সিটির ভিতরে: ৬০৳\n" +
          "• ঢাকা সিটির বাহিরে: ৯০৳\n" +
          "• ঢাকা জেলার বাহিরে (সারা বাংলাদেশ): ১২০৳\n\n💵 সম্পূর্ণ ক্যাশ অন হোম ডেলিভারি — প্রোডাক্ট হাতে পেয়ে মূল্য পরিশোধ করবেন!",
        actions: [{ label: "🛒 অর্ডার ফর্মে যান", href: "#order1" }],
      };
    }

    // 5. Schedule / Calendar / Appointment
    if (
      /(শিডিউল|schedule|calendar|ক্যালেন্ডার|বুক|book|appointment|অ্যাপয়েন্টমেন্ট|মিটিং|meeting|সময়|time|call|কল)/.test(
        q
      )
    ) {
      return {
        text:
          "📅 আপনি আমাদের ওয়েবসাইটের শিডিউল ক্যালেন্ডার থেকে যেকোনো তারিখ ও সময় (সকাল ১০টা – রাত ৮টা) বেছে নিয়ে WhatsApp/Phone Call, Online Video Meeting বা সরাসরি সাক্ষাতের জন্য অ্যাপয়েন্টমেন্ট বুক করতে পারবেন।",
        actions: [{ label: "📅 ক্যালেন্ডারে যান", href: "#schedule" }],
      };
    }

    // 6. Ingredients & Benefits / How to drink
    if (
      /(উপাদান|উপকার|খাব|খেতে|নিয়ম|ingredient|benefit|use|drink|চামচ|ইসবগুল|চিয়া|তোকমা|গুড়|গ্যাস্ট্রিক|হজম|ওজন)/.test(
        q
      )
    ) {
      return {
        text:
          "🌿 ঢোক-এ আছে ৬টি প্রাকৃতিক উপাদান: ইসবগুল, ইসবগুলের ভুষি, চিয়া সিড, শাহী দানা, তোকমা দানা ও আখের গুড়ের পাউডার।\n\n🥛 খাওয়ার নিয়ম: ১ গ্লাস পানিতে ৩ চামচ ঢোক ভালোভাবে নেড়ে প্রতিদিন পান করুন। এটি হজমে সহায়তা, শরীর সতেজ রাখা ও ওজন নিয়ন্ত্রণে দারুণ উপকারী!",
        actions: [
          { label: "🌿 বিস্তারিত দেখুন", href: "#dhok-inside" },
          { label: "🛒 অর্ডার করুন", href: "#order1" },
        ],
      };
    }

    // 7. How to order
    if (/(অর্ডার|order|কিনব|কিনতে|buy|নিব|নিতে চাই)/.test(q)) {
      return {
        text:
          "🛒 অর্ডার করা একদম সহজ:\n১) পছন্দের শাকসবজি বা ঢোক প্যাক সিলেক্ট করুন\n২) আপনার নাম, মোবাইল নাম্বার ও ঠিকানা লিখুন\n৩) ডেলিভারি এরিয়া বেছে 'অর্ডার কনফার্ম করুন' বাটনে চাপ দিন!\n\nকোনো অগ্রিম টাকা লাগবে না — ক্যাশ অন ডেলিভারি।",
        actions: [
          { label: "🛒 অর্ডার ফর্মে যান", href: "#order1" },
          { label: "🥬 শাকসবজি দেখুন", href: "#fresh-veggies" },
        ],
      };
    }

    // 8. Refund / Contact / Support
    if (/(রিফান্ড|refund|return|সমস্যা|যোগাযোগ|contact|email|ইমেইল|হেল্প|help)/.test(q)) {
      return {
        text:
          "📞 যেকোনো সমস্যা বা সহায়তার জন্য আমাদের ইমেইল করুন: dhockcustomercare@gmail.com\nঅথবা সরাসরি আমাদের শিডিউল ক্যালেন্ডার থেকে একটি কল বুক করতে পারেন।",
        actions: [{ label: "📅 কল শিডিউল করুন", href: "#schedule" }],
      };
    }

    // 9. Thanks / Bye
    if (/(ধন্যবাদ|thanks|thank you|bye|আল্লাহ হাফেজ|ভালো থাকবেন)/.test(q)) {
      return {
        text: "আপনাকেও অসংখ্য ধন্যবাদ! 😊 যেকোনো প্রয়োজনে আমাকে আবার নক করবেন। সুস্থ থাকুন, ভালো থাকুন!",
      };
    }

    // Fallback smart response
    return {
      text:
        "ধন্যবাদ আপনার প্রশ্নের জন্য! 😊 আমি শাকসবজির দাম, ঢোক প্যাক, ডেলিভারি চার্জ, অর্ডার নিয়ম এবং শিডিউল বুকিং বিষয়ে সাহায্য করতে পারি। নিচের যেকোনো বাটনে চাপ দিন অথবা আপনার প্রশ্নটি আরেকটু স্পষ্ট করে বলুন।",
      actions: [
        { label: "🥬 শাকসবজির দাম", prompt: "শাকসবজির দাম কত?" },
        { label: "🥤 ঢোকের দাম", prompt: "ঢোকের দাম ও প্যাক কত?" },
        { label: "🚚 ডেলিভারি চার্জ", prompt: "ডেলিভারি চার্জ কত?" },
        { label: "📅 শিডিউল বুকিং", href: "#schedule" },
      ],
    };
  }

  function handleUserMessage(text) {
    const clean = String(text || "").trim();
    if (!clean) return;
    addMessage("user", clean);

    const reply = getSmartReply(clean);
    setTimeout(() => {
      addMessage("bot", reply.text, reply.actions);
      if (inCallMode) {
        callTranscript.textContent = reply.text;
      }
      speakText(reply.text);
    }, 260);
  }

  function startListening() {
    if (!SpeechRecognitionAPI) {
      const msg =
        "দুঃখিত, আপনার ব্রাউজারে মাইক্রোফোন ভয়েস ইনপুট সাপোর্ট নেই। অনুগ্রহ করে Chrome ব্রাউজার ব্যবহার করুন অথবা নিচে টাইপ করে চ্যাট করুন।";
      if (inCallMode) {
        callTranscript.textContent = msg;
      } else {
        addMessage("bot", msg);
      }
      return;
    }

    if (isListening && recognition) {
      recognition.stop();
      return;
    }

    try {
      if (speechSynth) speechSynth.cancel();
      recognition = new SpeechRecognitionAPI();
      recognition.lang = currentLang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        isListening = true;
        micBtn.classList.add("is-listening");
        if (inCallMode) {
          callOrbWrap.classList.add("is-active");
          callBadge.textContent = "🎙️ শুনছি... কথা বলুন";
          callTalkBtn.classList.add("is-listening");
          callTalkBtn.textContent = "⏹ থামুন";
          callTranscript.textContent = "শুনছি... আপনার প্রশ্ন বলুন";
        }
      };

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          if (inCallMode) {
            callTranscript.textContent = `আপনি বলেছেন: "${transcript}"`;
          }
          handleUserMessage(transcript);
        }
      };

      recognition.onerror = (ev) => {
        const errText =
          ev.error === "not-allowed"
            ? "মাইক্রোফোন পারমিশন দেওয়া হয়নি। ব্রাউজার থেকে Microphone Allow করুন।"
            : "কথা বুঝতে পারিনি, অনুগ্রহ করে আবার চেষ্টা করুন।";
        if (inCallMode) {
          callTranscript.textContent = errText;
        } else {
          addMessage("bot", errText);
        }
      };

      recognition.onend = () => {
        isListening = false;
        micBtn.classList.remove("is-listening");
        if (inCallMode) {
          callOrbWrap.classList.remove("is-active");
          callBadge.textContent = "● অডিও কল কানেক্টেড";
          callTalkBtn.classList.remove("is-listening");
          callTalkBtn.textContent = "🎤 কথা বলুন";
        }
      };

      recognition.start();
    } catch (_e) {
      isListening = false;
      micBtn.classList.remove("is-listening");
    }
  }

  function openPanel() {
    isOpen = true;
    panelEl.classList.add("is-open");
    panelEl.setAttribute("aria-hidden", "false");
    greetingEl.classList.remove("is-visible");
    badgeEl.classList.add("is-hidden");

    if (!greetedInChat) {
      greetedInChat = true;
      const welcome =
        "👋 আসসালামু আলাইকুম! আমি আপনার স্মার্ট শপ অ্যাসিস্ট্যান্ট।\nতাজা শাকসবজি, ঢোক রিফ্রেশমেন্ট, অর্ডার বা শিডিউল নিয়ে যেকোনো প্রশ্ন লিখুন — অথবা 🎤 মাইক্রোফোন / 📞 অডিও কল মোডে সরাসরি কথা বলুন!";
      addMessage("bot", welcome, [
        { label: "🥬 শাকসবজির দাম", prompt: "শাকসবজির দাম কত?" },
        { label: "🥤 ঢোকের দাম", prompt: "ঢোকের দাম ও প্যাক কত?" },
        { label: "📅 শিডিউল বুকিং", href: "#schedule" },
      ]);
      speakText("আসসালামু আলাইকুম! আমি আপনার শপ অ্যাসিস্ট্যান্ট। কীভাবে সাহায্য করতে পারি?");
    }
  }

  function closePanel() {
    isOpen = false;
    panelEl.classList.remove("is-open");
    panelEl.setAttribute("aria-hidden", "true");
    endCallMode();
    if (speechSynth) speechSynth.cancel();
  }

  function enterCallMode() {
    inCallMode = true;
    voiceReplyEnabled = true;
    voiceToggleBtn.classList.add("is-active");
    voiceToggleBtn.textContent = "🔊";
    callOverlay.classList.add("is-active");
    const intro =
      "আসসালামু আলাইকুম! অডিও কল চালু হয়েছে। নিচের 'কথা বলুন' বাটনে চাপ দিয়ে আপনার প্রশ্ন বলুন।";
    callTranscript.textContent = intro;
    speakText(intro);
  }

  function endCallMode() {
    inCallMode = false;
    callOverlay.classList.remove("is-active");
    callOrbWrap.classList.remove("is-active");
    if (isListening && recognition) {
      try {
        recognition.stop();
      } catch (_e) {}
    }
    if (speechSynth) speechSynth.cancel();
  }

  // Event listeners
  launcherBtn.addEventListener("click", () => {
    if (isOpen) closePanel();
    else openPanel();
  });

  closeBtn.addEventListener("click", closePanel);

  greetingEl.addEventListener("click", (e) => {
    if (e.target === greetingCloseBtn) {
      greetingEl.classList.remove("is-visible");
      return;
    }
    openPanel();
  });

  voiceToggleBtn.addEventListener("click", () => {
    voiceReplyEnabled = !voiceReplyEnabled;
    voiceToggleBtn.classList.toggle("is-active", voiceReplyEnabled);
    voiceToggleBtn.textContent = voiceReplyEnabled ? "🔊" : "🔇";
    if (!voiceReplyEnabled && speechSynth) speechSynth.cancel();
  });

  langBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentLang = btn.getAttribute("data-lang") || "bn-BD";
      langBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      inputEl.placeholder =
        currentLang === "en-US"
          ? "Type here or tap 🎤 to speak..."
          : "এখানে লিখুন বা 🎤 চেপে কথা বলুন...";
    });
  });

  startCallBtn.addEventListener("click", enterCallMode);
  callTalkBtn.addEventListener("click", startListening);
  callEndBtn.addEventListener("click", endCallMode);
  micBtn.addEventListener("click", startListening);

  composerEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = inputEl.value.trim();
    if (!val) return;
    inputEl.value = "";
    handleUserMessage(val);
  });

  root.querySelectorAll(".dhok-bot-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const q = chip.getAttribute("data-q");
      if (q) handleUserMessage(q);
    });
  });

  // Auto-greet visitor 1.8s after page load
  setTimeout(() => {
    if (!isOpen) {
      greetingEl.classList.add("is-visible");
    }
  }, 1800);
})();
