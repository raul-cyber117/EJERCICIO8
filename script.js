"use strict";

const STORE_NAME = "TechZone";
const USD_EXCHANGE_RATE = 7.8;
const STORAGE_KEYS = {
  cart: "store_cart",
  theme: "store_theme",
  currency: "store_currency"
};

const themeToggleBtn = document.getElementById("theme-toggle");
const currencySelect = document.getElementById("currency-select");
const cartCountSpan = document.getElementById("cart-count");
const cartItemsList = document.getElementById("cart-items");
const cartTotalStrong = document.getElementById("cart-total");
const clearCartBtn = document.getElementById("clear-cart-btn");
const emptyCartMessage = document.getElementById("empty-cart-message");
const paymentForm = document.getElementById("payment-form");
const paymentMethodSelect = document.getElementById("payment-method");
const customerNameInput = document.getElementById("customer-name");
const amountPaidInput = document.getElementById("amount-paid");
const cardNumberInput = document.getElementById("card-number");
const cardCvvInput = document.getElementById("card-cvv");
const cardExpiryInput = document.getElementById("card-expiry");
const transferReferenceInput = document.getElementById("transfer-reference");
const paymentMessage = document.getElementById("payment-message");
const receiptBtn = document.getElementById("receipt-btn");
const productCards = Array.from(document.querySelectorAll(".product-card"));
const PRODUCT_EXTRA_DETAILS = {
  "laptop-gamer-x15": [
    "Sistema de enfriamiento de doble ventilador",
    "Teclado retroiluminado configurable",
    "Conectividad Wi-Fi 6 y Bluetooth 5"
  ],
  "pc-creator-i7": [
    "Gabinete con alto flujo de aire",
    "Fuente certificada 80 Plus Gold",
    "Soporte para expansion de almacenamiento"
  ],
  "monitor-qhd-27": [
    "Tiempo de respuesta optimizado para gaming",
    "Montaje VESA compatible",
    "Conectores DisplayPort y HDMI"
  ],
  "teclado-tkl-rgb": [
    "Anti-ghosting en teclas principales",
    "Switches mecanicos reemplazables",
    "Perfil compacto para mas espacio de mouse"
  ],
  "mouse-ultra-pro": [
    "Polling rate de alta frecuencia",
    "Switches de larga duracion",
    "Software para macros y perfiles"
  ],
  "headset-71-pro": [
    "Diadema ajustable de baja presion",
    "Microfono desmontable",
    "Compatible con PC y consolas"
  ],
  "ssd-nvme-2tb": [
    "Ideal para cargas de juegos y edicion",
    "Baja latencia de lectura/escritura",
    "Formato compacto M.2"
  ],
  "ram-ddr5-32": [
    "Kit dual channel optimizado",
    "Disipador termico en aluminio",
    "Perfil de rendimiento de fabrica"
  ],
  "gpu-rtx-4070": [
    "Soporte para Ray Tracing",
    "Optimizada para resoluciones altas",
    "Sistema de enfriamiento multi-ventilador"
  ],
  "router-ax5400": [
    "Gestion de red desde app movil",
    "Puertos gigabit para cableado",
    "Seguridad WPA3"
  ],
  "webcam-2k-pro": [
    "Correccion automatica de luz",
    "Montaje para monitor y tripode",
    "Microfonos integrados"
  ],
  "silla-gamer-ergo": [
    "Reposabrazos ajustables",
    "Soporte lumbar y cervical",
    "Base metalica reforzada"
  ],
  "tablet-pro-12": [
    "Bateria de larga duracion",
    "Compatible con stylus",
    "Ideal para productividad y consumo multimedia"
  ],
  "smartwatch-fit-x": [
    "Monitoreo de ritmo cardiaco",
    "Seguimiento de actividad diaria",
    "Notificaciones inteligentes"
  ],
  "microfono-usb-stream": [
    "Patron cardioide para voz clara",
    "Conexion USB plug and play",
    "Filtro antipop integrado"
  ],
  "impresora-3d-neo": [
    "Nivelacion automatica de cama",
    "Compatible con filamentos PLA y PETG",
    "Interfaz de control sencilla"
  ]
};

const productCatalog = productCards.reduce((catalog, card) => {
  const id = card.dataset.id;
  const name = card.dataset.name;
  const priceGtq = Number(card.dataset.priceGtq);

  if (id && name && Number.isFinite(priceGtq) && priceGtq > 0) {
    catalog[id] = { id, name, priceGtq, card };
  }
  return catalog;
}, {});

let theme = localStorage.getItem(STORAGE_KEYS.theme) || "light";
let currency = localStorage.getItem(STORAGE_KEYS.currency) || "GTQ";
let cart = loadStoredCart();
let receiptData = null;

function setPaymentMessage(text, type = "info") {
  paymentMessage.textContent = text;
  paymentMessage.className = `payment-message ${type}`;
}

function showPopup({ title, text = "", icon = "info", toast = false }) {
  if (window.Swal && typeof window.Swal.fire === "function") {
    return window.Swal.fire({
      title,
      text,
      icon,
      toast,
      timer: toast ? 1300 : undefined,
      timerProgressBar: toast,
      showConfirmButton: !toast,
      position: toast ? "top-end" : "center"
    });
  }

  const fallback = text || title;
  const fallbackType = icon === "success" ? "success" : icon === "error" ? "error" : "info";
  setPaymentMessage(fallback, fallbackType);
  return Promise.resolve();
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return entities[char] || char;
  });
}

function getProductDetailsHtml(productId) {
  const product = productCatalog[productId];
  if (!product) {
    return "";
  }

  const baseSpecs = Array.from(product.card.querySelectorAll(".spec-list li"))
    .map((item) => item.textContent.trim())
    .filter(Boolean);
  const extraSpecs = PRODUCT_EXTRA_DETAILS[productId] || [
    "Compatibilidad con configuraciones actuales",
    "Garantia y soporte tecnico disponibles",
    "Producto seleccionado para alto rendimiento"
  ];
  const allSpecs = [...baseSpecs, ...extraSpecs];

  const specsHtml = allSpecs.map((spec) => `<li>${escapeHtml(spec)}</li>`).join("");
  return `
    <div class="product-detail-modal">
      <p><strong>Precio:</strong> ${escapeHtml(formatCurrency(product.priceGtq, "GTQ"))} / ${escapeHtml(formatCurrency(product.priceGtq, "USD"))}</p>
      <h4>Mas especificaciones</h4>
      <ul>${specsHtml}</ul>
    </div>
  `;
}

function showProductImageDetails(productId) {
  const product = productCatalog[productId];
  if (!product) {
    return;
  }

  const image = product.card.querySelector("img");
  const detailHtml = getProductDetailsHtml(productId);

  if (window.Swal && typeof window.Swal.fire === "function") {
    window.Swal.fire({
      title: product.name,
      html: detailHtml,
      imageUrl: image ? image.currentSrc || image.src : "",
      imageAlt: image ? image.alt : `Imagen de ${product.name}`,
      confirmButtonText: "Cerrar",
      customClass: {
        popup: "product-detail-popup"
      }
    });
    return;
  }

  const fallbackText = Array.from(product.card.querySelectorAll(".spec-list li"))
    .map((item) => `- ${item.textContent.trim()}`)
    .join("\n");
  window.alert(`${product.name}\n\nMas especificaciones:\n${fallbackText}`);
}

function handleProductImageClick(event) {
  event.preventDefault();
  const card = event.currentTarget.closest(".product-card");
  if (!card) {
    return;
  }
  showProductImageDetails(card.dataset.id);
}

function formatCurrency(amountGtq, selectedCurrency = currency) {
  const isUsd = selectedCurrency === "USD";
  const amount = isUsd ? amountGtq / USD_EXCHANGE_RATE : amountGtq;

  return new Intl.NumberFormat(isUsd ? "en-US" : "es-GT", {
    style: "currency",
    currency: isUsd ? "USD" : "GTQ",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

function loadStoredCart() {
  const empty = {};

  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.cart) || "{}");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return empty;
    }

    return Object.entries(raw).reduce((safeCart, [id, qty]) => {
      const normalizedQty = Number(qty);
      if (productCatalog[id] && Number.isInteger(normalizedQty) && normalizedQty > 0) {
        safeCart[id] = normalizedQty;
      }
      return safeCart;
    }, {});
  } catch (_error) {
    return empty;
  }
}

function saveCart() {
  localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
}

function getCartCount() {
  return Object.values(cart).reduce((acc, qty) => acc + qty, 0);
}

function getCartTotalGtq() {
  return Object.entries(cart).reduce((acc, [id, qty]) => {
    const product = productCatalog[id];
    if (!product) {
      return acc;
    }
    return acc + product.priceGtq * qty;
  }, 0);
}

function renderProductPrices() {
  productCards.forEach((card) => {
    const priceElement = card.querySelector(".price");
    const priceGtq = Number(card.dataset.priceGtq);
    if (!priceElement || !Number.isFinite(priceGtq)) {
      return;
    }
    priceElement.textContent = formatCurrency(priceGtq);
  });
}

function renderCart() {
  cartItemsList.innerHTML = "";
  const entries = Object.entries(cart).filter(([id, qty]) => productCatalog[id] && qty > 0);

  if (entries.length === 0) {
    emptyCartMessage.style.display = "block";
  } else {
    emptyCartMessage.style.display = "none";
  }

  entries.forEach(([id, qty]) => {
    const product = productCatalog[id];
    const subtotalGtq = product.priceGtq * qty;
    const row = document.createElement("li");
    row.className = "cart-row";
    row.innerHTML = `
      <span>${product.name} x${qty}</span>
      <strong>${formatCurrency(subtotalGtq)}</strong>
    `;
    cartItemsList.appendChild(row);
  });

  cartCountSpan.textContent = String(getCartCount());
  cartTotalStrong.textContent = formatCurrency(getCartTotalGtq());
  clearCartBtn.disabled = entries.length === 0;
}

function setMethodFieldsVisibility(method) {
  const cardGroups = document.querySelectorAll(".method-card");
  const transferGroups = document.querySelectorAll(".method-transfer");

  const showCard = method === "card";
  const showTransfer = method === "transfer";

  cardGroups.forEach((item) => {
    if (!showCard) {
      item.style.display = "none";
      return;
    }
    item.style.display = item.classList.contains("two-col") ? "grid" : "block";
  });

  transferGroups.forEach((item) => {
    item.style.display = showTransfer ? "block" : "none";
  });

  cardNumberInput.required = showCard;
  cardCvvInput.required = showCard;
  cardExpiryInput.required = showCard;
  transferReferenceInput.required = showTransfer;

  if (!showCard) {
    cardNumberInput.value = "";
    cardCvvInput.value = "";
    cardExpiryInput.value = "";
  }

  if (!showTransfer) {
    transferReferenceInput.value = "";
  }
}

function applyTheme(currentTheme) {
  const isDark = currentTheme === "dark";
  document.body.classList.toggle("dark", isDark);
  themeToggleBtn.textContent = isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
}

function applyCurrency(nextCurrency) {
  currency = nextCurrency === "USD" ? "USD" : "GTQ";
  currencySelect.value = currency;
  localStorage.setItem(STORAGE_KEYS.currency, currency);
  renderProductPrices();
  renderCart();
}

function invalidateReceipt() {
  receiptData = null;
  receiptBtn.disabled = true;
}

function isValidExpiryMonth(expiryValue) {
  if (!/^\d{4}-\d{2}$/.test(expiryValue)) {
    return false;
  }

  const [yearString, monthString] = expiryValue.split("-");
  const year = Number(yearString);
  const month = Number(monthString);

  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return false;
  }

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

function validatePayment(totalGtq) {
  const customerName = customerNameInput.value.trim();
  const paymentMethod = paymentMethodSelect.value;
  const amountPaidRaw = Number(amountPaidInput.value);

  if (!customerName) {
    return { ok: false, message: "Ingresa el nombre del cliente." };
  }

  if (!paymentMethod) {
    return { ok: false, message: "Selecciona un metodo de pago." };
  }

  if (!Number.isFinite(amountPaidRaw) || amountPaidRaw <= 0) {
    return { ok: false, message: "Ingresa un monto valido." };
  }

  if (paymentMethod === "card") {
    const cardDigits = cardNumberInput.value.replace(/\s+/g, "");
    const cvvDigits = cardCvvInput.value.trim();

    if (!/^\d{16}$/.test(cardDigits)) {
      return { ok: false, message: "El numero de tarjeta debe tener 16 digitos." };
    }

    if (!/^\d{3,4}$/.test(cvvDigits)) {
      return { ok: false, message: "El CVV debe tener 3 o 4 digitos." };
    }

    if (!isValidExpiryMonth(cardExpiryInput.value)) {
      return { ok: false, message: "La fecha de vencimiento de la tarjeta no es valida." };
    }
  }

  if (paymentMethod === "transfer") {
    const reference = transferReferenceInput.value.trim();
    if (reference.length < 6) {
      return { ok: false, message: "La referencia de transferencia debe tener al menos 6 caracteres." };
    }
  }

  const amountPaidGtq = currency === "USD" ? amountPaidRaw * USD_EXCHANGE_RATE : amountPaidRaw;

  if (amountPaidGtq + Number.EPSILON < totalGtq) {
    return { ok: false, message: "El monto entregado es menor al total a pagar." };
  }

  return {
    ok: true,
    customerName,
    paymentMethod,
    amountPaidRaw,
    amountPaidGtq,
    changeGtq: amountPaidGtq - totalGtq
  };
}

function buildReceiptData(paymentInfo, totalGtq) {
  const items = Object.entries(cart).map(([id, qty]) => {
    const product = productCatalog[id];
    return {
      name: product.name,
      qty,
      unitPriceGtq: product.priceGtq,
      subtotalGtq: product.priceGtq * qty
    };
  });

  const methodLabels = {
    cash: "Efectivo",
    card: "Tarjeta",
    transfer: "Transferencia"
  };

  return {
    date: new Date(),
    customerName: paymentInfo.customerName,
    paymentMethod: methodLabels[paymentInfo.paymentMethod] || paymentInfo.paymentMethod,
    paidCurrency: currency,
    amountPaidRaw: paymentInfo.amountPaidRaw,
    totalGtq,
    changeGtq: paymentInfo.changeGtq,
    items
  };
}

function generateReceiptPdf(data) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    setPaymentMessage("No se pudo cargar jsPDF. Revisa la conexion a internet.", "error");
    showPopup({
      title: "Error de recibo",
      text: "No se pudo cargar jsPDF. Revisa tu conexion y vuelve a intentar.",
      icon: "error"
    });
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  let y = 18;

  doc.setFontSize(16);
  doc.text(`Recibo de compra - ${STORE_NAME}`, 14, y);
  y += 10;

  doc.setFontSize(11);
  doc.text(`Fecha: ${data.date.toLocaleString("es-GT")}`, 14, y);
  y += 7;
  doc.text(`Cliente: ${data.customerName}`, 14, y);
  y += 7;
  doc.text(`Metodo de pago: ${data.paymentMethod}`, 14, y);
  y += 10;
  doc.text("Detalle de productos:", 14, y);
  y += 7;

  data.items.forEach((item) => {
    const line = `${item.name} x${item.qty} - ${formatCurrency(item.subtotalGtq, "GTQ")}`;
    doc.text(line, 14, y);
    y += 6;
  });

  y += 4;
  doc.text(`Total GTQ: ${formatCurrency(data.totalGtq, "GTQ")}`, 14, y);
  y += 6;
  doc.text(`Total USD: ${formatCurrency(data.totalGtq, "USD")}`, 14, y);
  y += 6;
  doc.text(
    `Monto recibido (${data.paidCurrency}): ${new Intl.NumberFormat(
      data.paidCurrency === "USD" ? "en-US" : "es-GT",
      {
        style: "currency",
        currency: data.paidCurrency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }
    ).format(data.amountPaidRaw)}`,
    14,
    y
  );
  y += 6;
  doc.text(`Cambio: ${formatCurrency(data.changeGtq, "GTQ")}`, 14, y);

  const timestamp = data.date.toISOString().slice(0, 19).replace(/[:T]/g, "-");
  doc.save(`recibo-${timestamp}.pdf`);
}

function handleAddToCart(event) {
  const card = event.currentTarget.closest(".product-card");
  if (!card) {
    return;
  }

  const productId = card.dataset.id;
  if (!productCatalog[productId]) {
    return;
  }

  cart[productId] = (cart[productId] || 0) + 1;
  saveCart();
  renderCart();
  invalidateReceipt();
  setPaymentMessage("Producto agregado al carrito.", "success");

  showPopup({
    title: "Agregado",
    text: `${productCatalog[productId].name} se agrego al carrito.`,
    icon: "success",
    toast: true
  });
}

function handleClearCart() {
  if (getCartCount() === 0) {
    setPaymentMessage("El carrito ya esta vacio.", "info");
    return;
  }

  cart = {};
  saveCart();
  renderCart();
  invalidateReceipt();
  setPaymentMessage("Carrito vaciado.", "info");

  showPopup({
    title: "Carrito vaciado",
    text: "Se eliminaron todos los productos.",
    icon: "info",
    toast: true
  });
}

function handlePaymentSubmit(event) {
  event.preventDefault();
  const totalGtq = getCartTotalGtq();

  if (totalGtq <= 0) {
    const message = "Agrega productos al carrito antes de pagar.";
    setPaymentMessage(message, "error");
    showPopup({ title: "Pago no valido", text: message, icon: "error" });
    return;
  }

  const validation = validatePayment(totalGtq);
  if (!validation.ok) {
    setPaymentMessage(validation.message, "error");
    showPopup({ title: "Datos incompletos", text: validation.message, icon: "warning" });
    return;
  }

  receiptData = buildReceiptData(validation, totalGtq);
  receiptBtn.disabled = false;

  const changeText = formatCurrency(validation.changeGtq);
  const successMessage = `Pago validado correctamente. Cambio estimado: ${changeText}.`;
  setPaymentMessage(successMessage, "success");
  showPopup({
    title: "Pago aprobado",
    text: `Compra registrada en ${STORE_NAME}. Cambio estimado: ${changeText}.`,
    icon: "success"
  });

  cart = {};
  saveCart();
  renderCart();
  paymentForm.reset();
  setMethodFieldsVisibility("");
}

function handleReceiptDownload() {
  if (!receiptData) {
    const message = "Primero valida un pago para generar el recibo.";
    setPaymentMessage(message, "error");
    showPopup({ title: "Recibo no disponible", text: message, icon: "warning" });
    return;
  }
  generateReceiptPdf(receiptData);
}

function initStore() {
  applyTheme(theme);
  applyCurrency(currency);
  renderProductPrices();
  renderCart();
  setMethodFieldsVisibility("");

  themeToggleBtn.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEYS.theme, theme);
    applyTheme(theme);
  });

  currencySelect.addEventListener("change", (event) => {
    applyCurrency(event.target.value);
  });

  productCards.forEach((card) => {
    const image = card.querySelector("img");
    if (image) {
      image.addEventListener("click", handleProductImageClick);
    }

    const addButton = card.querySelector(".add-to-cart");
    if (addButton) {
      addButton.addEventListener("click", handleAddToCart);
    }
  });

  clearCartBtn.addEventListener("click", handleClearCart);
  paymentMethodSelect.addEventListener("change", (event) => {
    setMethodFieldsVisibility(event.target.value);
  });
  paymentForm.addEventListener("submit", handlePaymentSubmit);
  receiptBtn.addEventListener("click", handleReceiptDownload);
}

initStore();
