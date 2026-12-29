(function () {
  "use strict";

  const VEGGIES = [
    {
      id: 9101,
      name: "তাজা লাল শাক",
      fullName: "তাজা লাল শাক (১ আঁটি)",
      unit: "১ আঁটি",
      category: "shak",
      tag: "দেশি শাক",
      desc: "আয়রন ও ভিটামিন সমৃদ্ধ টাটকা লাল শাক",
      originalPrice: 40,
      price: 30,
      image: "images/veg-lal-shak.jpg",
      qty: 0,
    },
    {
      id: 9102,
      name: "তাজা পালং শাক",
      fullName: "তাজা পালং শাক (১ আঁটি)",
      unit: "১ আঁটি",
      category: "shak",
      tag: "তাজা পাতা",
      desc: "নরম ও পুষ্টিকর ফরমালিনমুক্ত পালং শাক",
      originalPrice: 50,
      price: 40,
      image: "images/veg-palong-shak.jpg",
      qty: 0,
    },
    {
      id: 9103,
      name: "কচি দেশি লাউ",
      fullName: "কচি দেশি লাউ (১ পিস)",
      unit: "১ পিস",
      category: "shobji",
      tag: "খামার থেকে",
      desc: "একদম কচি ও মিষ্টি স্বাদের দেশি লাউ",
      originalPrice: 80,
      price: 65,
      image: "images/veg-lau.jpg",
      qty: 0,
    },
    {
      id: 9104,
      name: "পাকা দেশি টমেটো",
      fullName: "পাকা দেশি টমেটো (১ কেজি)",
      unit: "১ কেজি",
      category: "shobji",
      tag: "রসালো",
      desc: "গাছে পাকা লাল টসটসে দেশি টমেটো",
      originalPrice: 90,
      price: 70,
      image: "images/veg-tomato.jpg",
      qty: 0,
    },
    {
      id: 9105,
      name: "তাজা বেগুন",
      fullName: "তাজা বেগুন (১ কেজি)",
      unit: "১ কেজি",
      category: "shobji",
      tag: "পোকামুক্ত",
      desc: "ভর্তা ও ভাজির জন্য সেরা কচি বেগুন",
      originalPrice: 75,
      price: 60,
      image: "images/veg-begun.jpg",
      qty: 0,
    },
    {
      id: 9106,
      name: "কাঁচা মরিচ ও ধনেপাতা",
      fullName: "কাঁচা মরিচ ও ধনেপাতা (২৫০ গ্রাম)",
      unit: "২৫০ গ্রাম",
      category: "shak",
      tag: "কম্বো প্যাক",
      desc: "ঝাল দেশি কাঁচা মরিচ ও সুগন্ধি ধনেপাতা",
      originalPrice: 60,
      price: 45,
      image: "images/veg-morich.jpg",
      qty: 0,
    },
  ];

  let activeCategory = "all";

  const gridEl = document.getElementById("dhok-veggies-grid");
  const statusEl = document.getElementById("dhok-veggies-cart-status");
  const filterBtns = document.querySelectorAll(".dhok-veg-filter");

  if (!gridEl) return;

  window.dhokGetSelectedVeggies = function () {
    return VEGGIES.filter((v) => v.qty > 0).map((v) => ({
      id: v.id,
      name: v.fullName,
      originalPrice: v.originalPrice,
      price: v.price,
      qty: v.qty,
      selected: true,
    }));
  };

  function notifyCheckout() {
    window.dispatchEvent(new CustomEvent("dhok:veggies-change"));
  }

  function updateStatus() {
    if (!statusEl) return;
    const picked = VEGGIES.filter((v) => v.qty > 0);
    if (picked.length === 0) {
      statusEl.textContent = "🧺 পছন্দের শাকসবজি সিলেক্ট করুন — নিচের ফর্ম থেকে একসাথে অর্ডার করতে পারবেন";
      return;
    }
    const totalCount = picked.reduce((s, v) => s + v.qty, 0);
    const totalPrice = picked.reduce((s, v) => s + v.qty * v.price, 0);
    statusEl.textContent = `✅ ${totalCount}টি শাকসবজি অর্ডার লিস্টে যোগ হয়েছে (মোট ${totalPrice}৳)`;
  }

  function renderVeggies() {
    const visible =
      activeCategory === "all"
        ? VEGGIES
        : VEGGIES.filter((v) => v.category === activeCategory);

    gridEl.innerHTML = visible
      .map((v) => {
        const added = v.qty > 0;
        return `
          <article class="dhok-veg-card ${added ? "is-in-cart" : ""}">
            <div class="dhok-veg-media">
              <img src="${v.image}" alt="${v.name}" loading="eager" decoding="async" />
              <span class="dhok-veg-tag">${v.tag}</span>
            </div>
            <div class="dhok-veg-body">
              <div class="dhok-veg-name-row">
                <h3 class="dhok-veg-name">${v.name}</h3>
                <span class="dhok-veg-unit">${v.unit}</span>
              </div>
              <p class="dhok-veg-desc">${v.desc}</p>
              <div class="dhok-veg-footer">
                <div class="dhok-veg-price">
                  <span class="dhok-veg-price-now">${v.price}৳</span>
                  <span class="dhok-veg-price-old">${v.originalPrice}৳</span>
                </div>
                <button
                  type="button"
                  class="dhok-veg-add-btn ${added ? "is-added" : ""}"
                  data-veg-id="${v.id}"
                >
                  ${added ? `যোগ হয়েছে (${v.qty}) +` : "+ অর্ডারে যোগ করুন"}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    updateStatus();
  }

  gridEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-veg-id]");
    if (!btn) return;
    const id = Number(btn.getAttribute("data-veg-id"));
    const item = VEGGIES.find((v) => v.id === id);
    if (!item) return;
    item.qty += 1;
    renderVeggies();
    notifyCheckout();
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.getAttribute("data-category") || "all";
      filterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      renderVeggies();
    });
  });

  renderVeggies();
})();
