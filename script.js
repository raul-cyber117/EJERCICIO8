"use strict";

// Configuracion global de moneda y claves de almacenamiento local.
const USD_EXCHANGE_RATE = 7.8;
const STORAGE_KEYS = {
  cart: "store_cart",
  theme: "store_theme",
  currency: "store_currency"
};

// Referencias de la interfaz para enlazar HTML con la logica.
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

// Catalogo dinamico basado en los atributos data-* de cada tarjeta.
const productCatalog = productCards.reduce((catalog, card) => {
  const id = card.dataset.id;
  const name = card.dataset.name;
  const priceGtq = Number(card.dataset.priceGtq);
  if (id && name && Number.isFinite(priceGtq) && priceGtq > 0) {
    catalog[id] = { id, name, priceGtq, card };
  }
  return catalog;
}, {});

// Estado principal de la app.
let theme = localStorage.getItem(STORAGE_KEYS.theme) || "light";
let currency = localStorage.getItem(STORAGE_KEYS.currency) || "GTQ";
let cart = loadStoredCart();
let receiptData = null;

// Formatea montos en la moneda solicitada partiendo de GTQ.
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

// Carga el carrito guardado y elimina valores invalidos.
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

// Persiste estado del carrito para mantener datos en recargas.
function saveCart() {
  localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
}

// Cuenta articulos totales del carrito sumando cantidades.
function getCartCount() {
  return Object.values(cart).reduce((acc, qty) => acc + qty, 0);
}

// Calcula total en GTQ para usarlo en cobro y conversiones.
function getCartTotalGtq() {
  return Object.entries(cart).reduce((acc, [id, qty]) => {
    const product = productCatalog[id];
    if (!product) {
      return acc;
    }
    return acc + product.priceGtq * qty;
  }, 0);
}

// Actualiza etiquetas de precio en cada tarjeta de producto.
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

// Dibuja carrito, total y estado de botones en pantalla.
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

// Muestra mensajes del proceso de pago con estilo segun resultado.
function setPaymentMessage(text, type = "info") {
  paymentMessage.textContent = text;
  paymentMessage.className = `payment-message ${type}`;
}

// Activa o desactiva bloques de campos segun metodo de pago.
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

// Cambia tema visual y etiqueta del boton de tema.
function applyTheme(currentTheme) {
  const isDark = currentTheme === "dark";
  document.body.classList.toggle("dark", isDark);
  themeToggleBtn.textContent = isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
}

// Cambia moneda actual y repinta todos los montos visibles.
function applyCurrency(nextCurrency) {
  currency = nextCurrency === "USD" ? "USD" : "GTQ";
  currencySelect.value = currency;
  localStorage.setItem(STORAGE_KEYS.currency, currency);
  renderProductPrices();
  renderCart();
}

// Invalida un recibo previo cuando el carrito cambia.
function invalidateReceipt() {
  receiptData = null;
  receiptBtn.disabled = true;
}

// Valida que la fecha YYYY-MM sea igual o mayor al mes actual.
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

// Valida datos de pago y devuelve valores normalizados para el cobro.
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

// Crea objeto recibo para descargar PDF despues de validar pago.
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

// Genera un PDF simple del recibo usando jsPDF.
function generateReceiptPdf(data) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    setPaymentMessage("No se pudo cargar jsPDF. Revisa la conexion a internet.", "error");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  let y = 18;

  doc.setFontSize(16);
  doc.text("Recibo de compra - Tienda Informatica", 14, y);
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

// Evento principal: agrega una unidad del producto seleccionado.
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
}

// Evento para limpiar todo el carrito con una sola accion.
function handleClearCart() {
  cart = {};
  saveCart();
  renderCart();
  invalidateReceipt();
  setPaymentMessage("Carrito vaciado.", "info");
}

// Evento submit: valida pago, prepara recibo y finaliza compra.
function handlePaymentSubmit(event) {
  event.preventDefault();
  const totalGtq = getCartTotalGtq();

  if (totalGtq <= 0) {
    setPaymentMessage("Agrega productos al carrito antes de pagar.", "error");
    return;
  }

  const validation = validatePayment(totalGtq);
  if (!validation.ok) {
    setPaymentMessage(validation.message, "error");
    return;
  }

  receiptData = buildReceiptData(validation, totalGtq);
  receiptBtn.disabled = false;

  const changeText = formatCurrency(validation.changeGtq);
  setPaymentMessage(`Pago validado correctamente. Cambio estimado: ${changeText}.`, "success");

  cart = {};
  saveCart();
  renderCart();
  paymentForm.reset();
  setMethodFieldsVisibility("");
}

// Evento boton: descarga el recibo PDF de la compra validada.
function handleReceiptDownload() {
  if (!receiptData) {
    setPaymentMessage("Primero valida un pago para generar el recibo.", "error");
    return;
  }
  generateReceiptPdf(receiptData);
}

// Inicializacion de eventos y primer render de la tienda.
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
