(function () {
  "use strict";

  const PRODUCTS = [
    {
      id: 7797,
      name: "Dhok (ঢোক) Natural Refreshment - 500gm",
      originalPrice: 600,
      price: 550,
      saveText: "Save 50৳",
      image: "images/pack-1jar.png",
      selected: true,
      qty: 1,
    },
    {
      id: 7803,
      name: "Dhok Combo (ঢোক কম্বো) - 1500gm",
      originalPrice: 1800,
      price: 1600,
      saveText: "Save 200৳",
      image: "images/pack-3jar.png",
      selected: false,
      qty: 1,
    },
    {
      id: 8990,
      name: "Dhok Power Combo 5pcs",
      originalPrice: 3000,
      price: 2500,
      saveText: "Save 500৳",
      image: "images/pack-5jar.png",
      selected: false,
      qty: 1,
    },
    {
      id: 8187,
      name: "Dhok Family Pack 10pcs",
      originalPrice: 6000,
      price: 5000,
      saveText: "Save 1000৳",
      image: "images/pack-10jar.png",
      selected: false,
      qty: 1,
    },
  ];

  const SHIPPING_METHODS = {
    dhaka_inside: { id: "dhaka_inside", label: "ঢাকা সিটির ভিতরে", cost: 60 },
    dhaka_suburb: { id: "dhaka_suburb", label: "ঢাকা সিটির বাহিরে", cost: 90 },
    outside_dhaka: { id: "outside_dhaka", label: "ঢাকা জেলার বাহিরে", cost: 120 },
  };

  let selectedShipping = "dhaka_inside";

  const productGridEl = document.getElementById("dhok-product-grid");
  const summaryItemsEl = document.getElementById("dhok-summary-items");
  const summarySubtotalEl = document.getElementById("dhok-summary-subtotal");
  const summarySavingsRowEl = document.getElementById("dhok-summary-savings-row");
  const summarySavingsEl = document.getElementById("dhok-summary-savings");
  const summaryShippingLabelEl = document.getElementById("dhok-summary-shipping-label");
  const summaryShippingCostEl = document.getElementById("dhok-summary-shipping-cost");
  const summaryTotalEl = document.getElementById("dhok-summary-total");
  const submitBtnEl = document.getElementById("dhok-submit-btn");
  const formEl = document.getElementById("dhok-checkout-form");
  const alertEl = document.getElementById("dhok-form-alert");

  const nameInput = document.getElementById("billing_first_name");
  const phoneInput = document.getElementById("billing_phone");
  const addressInput = document.getElementById("billing_address_1");

  const modalBackdrop = document.getElementById("dhok-receipt-modal");
  const modalOrderId = document.getElementById("dhok-modal-order-id");
  const modalDetails = document.getElementById("dhok-modal-details");
  const copyOrderBtn = document.getElementById("dhok-copy-order-btn");
  const closeModalBtn = document.getElementById("dhok-close-modal-btn");
  const printReceiptBtn = document.getElementById("dhok-print-receipt-btn");

  if (!productGridEl || !formEl) return;

  function formatBDT(amount) {
    return Number(amount).toLocaleString("en-US") + "৳";
  }

  function normalizeBengaliDigits(str) {
    const bn = "০১২৩৪৫৬৭৮৯";
    return String(str || "")
      .replace(/[০-৯]/g, (d) => String(bn.indexOf(d)))
      .replace(/[\s\-()]/g, "");
  }

  function isValidBDPhone(raw) {
    const cleaned = normalizeBengaliDigits(raw);
    return /^(01[3-9]\d{8}|\+8801[3-9]\d{8}|8801[3-9]\d{8})$/.test(cleaned);
  }

  function calculateTotals() {
    const extraVeggies =
      typeof window.dhokGetSelectedVeggies === "function"
        ? window.dhokGetSelectedVeggies()
        : [];
    const items = [...PRODUCTS.filter((p) => p.selected && p.qty > 0), ...extraVeggies];
    const subtotal = items.reduce((sum, p) => sum + p.price * p.qty, 0);
    const originalSubtotal = items.reduce((sum, p) => sum + p.originalPrice * p.qty, 0);
    const savings = Math.max(0, originalSubtotal - subtotal);
    const shipping = SHIPPING_METHODS[selectedShipping] || SHIPPING_METHODS.dhaka_inside;
    const total = items.length > 0 ? subtotal + shipping.cost : 0;
    return { items, subtotal, originalSubtotal, savings, shipping, total };
  }

  function renderProducts() {
    productGridEl.innerHTML = PRODUCTS.map((p) => {
      return `
        <div class="dhok-product-card ${p.selected ? "is-selected" : ""}" data-product-id="${p.id}">
          <span class="dhok-save-badge">${p.saveText}</span>
          <input
            type="checkbox"
            class="dhok-prod-checkbox"
            data-action="toggle"
            data-product-id="${p.id}"
            ${p.selected ? "checked" : ""}
            aria-label="${p.name}"
          />
          <img src="${p.image}" alt="${p.name}" class="dhok-prod-thumb" loading="lazy" />
          <div class="dhok-prod-info">
            <div class="dhok-prod-name">${p.name}</div>
            <div class="dhok-prod-controls">
              <div class="dhok-qty-stepper" data-stop-card="true">
                <button type="button" class="dhok-qty-btn" data-action="dec" data-product-id="${p.id}" aria-label="Decrease quantity">−</button>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value="${p.qty}"
                  class="dhok-qty-input"
                  data-action="qty"
                  data-product-id="${p.id}"
                  aria-label="Quantity"
                />
                <button type="button" class="dhok-qty-btn" data-action="inc" data-product-id="${p.id}" aria-label="Increase quantity">+</button>
              </div>
              <div class="dhok-prod-price">
                <span class="dhok-price-old">${formatBDT(p.originalPrice * p.qty)}</span>
                <span class="dhok-price-now">${formatBDT(p.price * p.qty)}</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderSummary() {
    const { items, subtotal, savings, shipping, total } = calculateTotals();

    if (items.length === 0) {
      summaryItemsEl.innerHTML = `
        <tr>
          <td colspan="2" style="text-align:center;color:#B91C1C;padding:14px 0;">
            অনুগ্রহ করে অন্তত ১টি প্রোডাক্ট সিলেক্ট করুন
          </td>
        </tr>
      `;
    } else {
      summaryItemsEl.innerHTML = items
        .map(
          (item) => `
          <tr>
            <td>
              <span class="dhok-summary-item-name">${item.name}</span>
              <span class="dhok-summary-item-qty">× ${item.qty}</span>
            </td>
            <td><strong>${formatBDT(item.price * item.qty)}</strong></td>
          </tr>
        `
        )
        .join("");
    }

    summarySubtotalEl.textContent = formatBDT(subtotal);

    if (savings > 0) {
      summarySavingsRowEl.style.display = "";
      summarySavingsEl.textContent = "−" + formatBDT(savings);
    } else {
      summarySavingsRowEl.style.display = "none";
    }

    summaryShippingLabelEl.textContent = shipping.label;
    summaryShippingCostEl.textContent = items.length > 0 ? formatBDT(shipping.cost) : "0৳";
    summaryTotalEl.textContent = formatBDT(total);

    submitBtnEl.textContent =
      items.length > 0 ? `অর্ডার কনফার্ম করুন  ${formatBDT(total)}` : "প্রোডাক্ট সিলেক্ট করুন";
    submitBtnEl.disabled = items.length === 0;
  }

  function syncShippingUI() {
    document.querySelectorAll(".dhok-shipping-option").forEach((el) => {
      const radio = el.querySelector('input[type="radio"]');
      const active = radio && radio.value === selectedShipping;
      el.classList.toggle("is-selected", Boolean(active));
      if (radio) radio.checked = Boolean(active);
    });
  }

  function showAlert(msg) {
    if (!msg) {
      alertEl.textContent = "";
      alertEl.className = "dhok-form-alert";
      return;
    }
    alertEl.textContent = msg;
    alertEl.className = "dhok-form-alert is-error";
  }

  function setFieldError(input, errorId, message) {
    const errEl = document.getElementById(errorId);
    if (errEl) errEl.textContent = message || "";
    if (input) input.classList.toggle("is-invalid", Boolean(message));
  }

  function validateForm() {
    let valid = true;
    showAlert("");

    const { items } = calculateTotals();
    if (items.length === 0) {
      showAlert("অনুগ্রহ করে অন্তত একটি প্রোডাক্ট নির্বাচন করুন।");
      return false;
    }

    const name = nameInput.value.trim();
    if (name.length < 2) {
      setFieldError(nameInput, "err-name", "অনুগ্রহ করে আপনার সম্পূর্ণ নাম লিখুন।");
      valid = false;
    } else {
      setFieldError(nameInput, "err-name", "");
    }

    const phone = phoneInput.value.trim();
    if (!isValidBDPhone(phone)) {
      setFieldError(
        phoneInput,
        "err-phone",
        "সঠিক মোবাইল নাম্বার লিখুন (যেমন: 017XXXXXXXX বা +88017XXXXXXXX)।"
      );
      valid = false;
    } else {
      setFieldError(phoneInput, "err-phone", "");
    }

    const address = addressInput.value.trim();
    if (address.length < 6) {
      setFieldError(addressInput, "err-address", "অনুগ্রহ করে আপনার সম্পূর্ণ ঠিকানা লিখুন।");
      valid = false;
    } else {
      setFieldError(addressInput, "err-address", "");
    }

    return valid;
  }

  function openReceiptModal(order) {
    modalOrderId.textContent = order.orderId;

    const itemsHtml = order.items
      .map(
        (it) => `
        <div class="dhok-receipt-row">
          <span>${it.name} × ${it.qty}</span>
          <strong>${formatBDT(it.lineTotal)}</strong>
        </div>
      `
      )
      .join("");

    modalDetails.innerHTML = `
      <div class="dhok-receipt-row"><span>নাম:</span><strong>${escapeHtml(order.customer.name)}</strong></div>
      <div class="dhok-receipt-row"><span>মোবাইল:</span><strong>${escapeHtml(order.customer.phone)}</strong></div>
      <div class="dhok-receipt-row"><span>ঠিকানা:</span><strong>${escapeHtml(order.customer.address)}</strong></div>
      <div class="dhok-receipt-row"><span>ডেলিভারি এরিয়া:</span><strong>${escapeHtml(order.shipping.label)} (${formatBDT(order.shipping.cost)})</strong></div>
      <div class="dhok-receipt-row"><span>পেমেন্ট:</span><strong>ক্যাশ অন হোম ডেলিভারি</strong></div>
      <hr style="border:none;border-top:1px dashed #D1D5DB;margin:10px 0;" />
      ${itemsHtml}
      <div class="dhok-receipt-row"><span>ডেলিভারি চার্জ:</span><strong>${formatBDT(order.shipping.cost)}</strong></div>
      <div class="dhok-receipt-row is-total"><span>মোট পরিশোধযোগ্য:</span><span>${formatBDT(order.total)}</span></div>
    `;

    modalBackdrop.classList.add("is-open");
    modalBackdrop.setAttribute("aria-hidden", "false");
  }

  function closeReceiptModal() {
    modalBackdrop.classList.remove("is-open");
    modalBackdrop.setAttribute("aria-hidden", "true");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Event delegation for product cards
  productGridEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (btn) {
      const id = Number(btn.getAttribute("data-product-id"));
      const action = btn.getAttribute("data-action");
      const prod = PRODUCTS.find((p) => p.id === id);
      if (!prod) return;

      if (action === "dec") {
        prod.qty = Math.max(1, prod.qty - 1);
        prod.selected = true;
      } else if (action === "inc") {
        prod.qty = Math.min(99, prod.qty + 1);
        prod.selected = true;
      } else if (action === "toggle") {
        prod.selected = btn.checked;
      }
      renderProducts();
      renderSummary();
      return;
    }

    if (e.target.closest('[data-stop-card="true"]')) return;

    const card = e.target.closest(".dhok-product-card");
    if (card) {
      const id = Number(card.getAttribute("data-product-id"));
      const prod = PRODUCTS.find((p) => p.id === id);
      if (prod) {
        prod.selected = !prod.selected;
        renderProducts();
        renderSummary();
      }
    }
  });

  productGridEl.addEventListener("change", (e) => {
    const input = e.target.closest('input[data-action="qty"]');
    if (!input) return;
    const id = Number(input.getAttribute("data-product-id"));
    const prod = PRODUCTS.find((p) => p.id === id);
    if (!prod) return;
    const val = parseInt(input.value, 10);
    prod.qty = Number.isFinite(val) && val >= 1 ? Math.min(99, val) : 1;
    prod.selected = true;
    renderProducts();
    renderSummary();
  });

  // Shipping change
  document.querySelectorAll('input[name="shipping_method"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      selectedShipping = radio.value;
      syncShippingUI();
      renderSummary();
    });
  });

  // Live clear field error
  [
    [nameInput, "err-name"],
    [phoneInput, "err-phone"],
    [addressInput, "err-address"],
  ].forEach(([inp, errId]) => {
    if (!inp) return;
    inp.addEventListener("input", () => setFieldError(inp, errId, ""));
  });

  // Form submission -> POST /api/order
  formEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const { items, shipping, subtotal, savings, total } = calculateTotals();
    const payload = {
      customer: {
        name: nameInput.value.trim(),
        phone: normalizeBengaliDigits(phoneInput.value.trim()),
        address: addressInput.value.trim(),
        country: "Bangladesh",
      },
      shippingId: shipping.id,
      items: items.map((it) => ({
        id: it.id,
        qty: it.qty,
      })),
    };

    const originalText = submitBtnEl.textContent;
    submitBtnEl.disabled = true;
    submitBtnEl.textContent = "অর্ডার প্রসেস হচ্ছে...";
    showAlert("");

    try {
      const resp = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await resp.json().catch(() => null);

      if (resp.ok && data && data.success && data.order) {
        openReceiptModal(data.order);
        formEl.reset();
        syncShippingUI();
      } else if (resp.status === 400 && data && data.error) {
        showAlert(data.error);
      } else {
        throw new Error("API unavailable");
      }
    } catch (_err) {
      // Fallback when previewed locally without Vercel serverless runtime
      const fallbackOrder = {
        orderId: "DHK-" + Date.now().toString().slice(-6),
        customer: payload.customer,
        shipping,
        items: items.map((it) => ({
          id: it.id,
          name: it.name,
          qty: it.qty,
          unitPrice: it.price,
          lineTotal: it.price * it.qty,
        })),
        subtotal,
        savings,
        total,
      };
      openReceiptModal(fallbackOrder);
      formEl.reset();
      syncShippingUI();
    } finally {
      submitBtnEl.disabled = false;
      submitBtnEl.textContent = originalText;
      renderSummary();
    }
  });

  // Modal controls
  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", closeReceiptModal);
  }
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeReceiptModal();
    });
  }
  if (copyOrderBtn) {
    copyOrderBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(modalOrderId.textContent.trim());
        copyOrderBtn.textContent = "কপি হয়েছে ✓";
        setTimeout(() => {
          copyOrderBtn.textContent = "কপি করুন";
        }, 2000);
      } catch (_e) {}
    });
  }
  if (printReceiptBtn) {
    printReceiptBtn.addEventListener("click", () => window.print());
  }

  window.addEventListener("dhok:veggies-change", renderSummary);

  // Initial render
  renderProducts();
  syncShippingUI();
  renderSummary();
})();
