const CATALOG = {
  7797: {
    id: 7797,
    name: "Dhok (ঢোক) Natural Refreshment - 500gm",
    originalPrice: 600,
    price: 550,
  },
  7803: {
    id: 7803,
    name: "Dhok Combo (ঢোক কম্বো) - 1500gm",
    originalPrice: 1800,
    price: 1600,
  },
  8990: {
    id: 8990,
    name: "Dhok Power Combo 5pcs",
    originalPrice: 3000,
    price: 2500,
  },
  8187: {
    id: 8187,
    name: "Dhok Family Pack 10pcs",
    originalPrice: 6000,
    price: 5000,
  },
  9101: {
    id: 9101,
    name: "তাজা লাল শাক (১ আঁটি)",
    originalPrice: 40,
    price: 30,
  },
  9102: {
    id: 9102,
    name: "তাজা পালং শাক (১ আঁটি)",
    originalPrice: 50,
    price: 40,
  },
  9103: {
    id: 9103,
    name: "কচি দেশি লাউ (১ পিস)",
    originalPrice: 80,
    price: 65,
  },
  9104: {
    id: 9104,
    name: "পাকা দেশি টমেটো (১ কেজি)",
    originalPrice: 90,
    price: 70,
  },
  9105: {
    id: 9105,
    name: "তাজা বেগুন (১ কেজি)",
    originalPrice: 75,
    price: 60,
  },
  9106: {
    id: 9106,
    name: "কাঁচা মরিচ ও ধনেপাতা (২৫০ গ্রাম)",
    originalPrice: 60,
    price: 45,
  },
};

const SHIPPING_OPTIONS = {
  dhaka_inside: { id: "dhaka_inside", label: "ঢাকা সিটির ভিতরে", cost: 60 },
  dhaka_suburb: { id: "dhaka_suburb", label: "ঢাকা সিটির বাহিরে", cost: 90 },
  outside_dhaka: { id: "outside_dhaka", label: "ঢাকা জেলার বাহিরে", cost: 120 },
};

function generateOrderId() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `DHK-${y}${m}${d}-${rand}`;
}

function normalizePhone(raw) {
  const bn = "০১২৩৪৫৬৭৮৯";
  return String(raw || "")
    .replace(/[০-৯]/g, (d) => String(bn.indexOf(d)))
    .replace(/[\s\-()]/g, "");
}

function isValidBDPhone(phone) {
  return /^(01[3-9]\d{8}|\+8801[3-9]\d{8}|8801[3-9]\d{8})$/.test(phone);
}

async function forwardNotifications(order) {
  const tasks = [];

  // 1. Optional Generic Webhook (Google Sheets Apps Script, Make, Zapier, n8n, Discord, etc.)
  if (process.env.ORDER_WEBHOOK_URL) {
    tasks.push(
      fetch(process.env.ORDER_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(order),
      }).catch((err) => console.error("Webhook delivery failed:", err.message))
    );
  }

  // 2. Optional Telegram Bot Notification
  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
    const itemsText = order.items
      .map((i) => `• ${i.name} × ${i.qty} = ${i.lineTotal}৳`)
      .join("\n");

    const message = [
      `🛒 *নতুন অর্ডার — Dhok*`,
      `🆔 Order ID: \`${order.orderId}\``,
      ``,
      `👤 নাম: ${order.customer.name}`,
      `📞 মোবাইল: ${order.customer.phone}`,
      `📍 ঠিকানা: ${order.customer.address}`,
      `🚚 ডেলিভারি: ${order.shipping.label} (${order.shipping.cost}৳)`,
      ``,
      `📦 *পণ্যসমূহ:*`,
      itemsText,
      ``,
      `💰 *মোট: ${order.total}৳* (ক্যাশ অন ডেলিভারি)`,
    ].join("\n");

    const tgUrl = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`;
    tasks.push(
      fetch(tgUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: process.env.TELEGRAM_CHAT_ID,
          text: message,
          parse_mode: "Markdown",
        }),
      }).catch((err) => console.error("Telegram delivery failed:", err.message))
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
    const customer = body.customer || {};
    const name = String(customer.name || "").trim();
    const phone = normalizePhone(customer.phone);
    const address = String(customer.address || "").trim();

    if (name.length < 2) {
      return res.status(400).json({ success: false, error: "অনুগ্রহ করে আপনার সম্পূর্ণ নাম লিখুন।" });
    }
    if (!isValidBDPhone(phone)) {
      return res
        .status(400)
        .json({ success: false, error: "অনুগ্রহ করে সঠিক বাংলাদেশি মোবাইল নাম্বার লিখুন।" });
    }
    if (address.length < 6) {
      return res.status(400).json({ success: false, error: "অনুগ্রহ করে আপনার সম্পূর্ণ ঠিকানা লিখুন।" });
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    const verifiedItems = [];

    for (const item of rawItems) {
      const prod = CATALOG[Number(item.id)];
      const qty = Math.min(99, Math.max(1, parseInt(item.qty, 10) || 1));
      if (prod) {
        verifiedItems.push({
          id: prod.id,
          name: prod.name,
          qty,
          unitPrice: prod.price,
          originalPrice: prod.originalPrice,
          lineTotal: prod.price * qty,
        });
      }
    }

    if (verifiedItems.length === 0) {
      return res.status(400).json({ success: false, error: "অন্তত একটি প্রোডাক্ট নির্বাচন করুন।" });
    }

    const shipping = SHIPPING_OPTIONS[body.shippingId] || SHIPPING_OPTIONS.dhaka_inside;
    const subtotal = verifiedItems.reduce((s, i) => s + i.lineTotal, 0);
    const originalSubtotal = verifiedItems.reduce((s, i) => s + i.originalPrice * i.qty, 0);
    const savings = Math.max(0, originalSubtotal - subtotal);
    const total = subtotal + shipping.cost;

    const order = {
      orderId: generateOrderId(),
      createdAt: new Date().toISOString(),
      paymentMethod: "Cash on Home Delivery",
      customer: {
        name,
        phone,
        address,
        country: "Bangladesh",
      },
      shipping,
      items: verifiedItems,
      subtotal,
      savings,
      total,
    };

    console.log("NEW_DHOK_ORDER:", JSON.stringify(order));
    await forwardNotifications(order);

    return res.status(200).json({ success: true, orderId: order.orderId, order });
  } catch (err) {
    console.error("Order API error:", err);
    return res
      .status(500)
      .json({ success: false, error: "অর্ডার সাবমিট করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।" });
  }
};
