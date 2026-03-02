// Referencias a los elementos que vamos a controlar con JavaScript.
const themeToggleBtn = document.getElementById("theme-toggle");
const cartCountSpan = document.getElementById("cart-count");
const addToCartButtons = document.querySelectorAll(".add-to-cart");

// Leemos datos guardados para mantener estado entre recargas.
let cartCount = Number(localStorage.getItem("cartCount")) || 0;
let theme = localStorage.getItem("theme") || "light";

// Funcion para pintar el contador actual en la interfaz.
function renderCartCount() {
  cartCountSpan.textContent = cartCount;
}

// Funcion para aplicar tema y actualizar el texto del boton.
function applyTheme(currentTheme) {
  const isDark = currentTheme === "dark";
  document.body.classList.toggle("dark", isDark);
  themeToggleBtn.textContent = isDark
    ? "Cambiar a modo claro"
    : "Cambiar a modo oscuro";
}

// Cambio de tema al hacer clic: alterna, guarda y vuelve a aplicar.
themeToggleBtn.addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  localStorage.setItem("theme", theme);
  applyTheme(theme);
});

// Cada boton de producto suma 1 al carrito y persiste el nuevo valor.
addToCartButtons.forEach((button) => {
  button.addEventListener("click", () => {
    cartCount += 1;
    localStorage.setItem("cartCount", String(cartCount));
    renderCartCount();
  });
});

// Estado inicial al abrir la pagina.
renderCartCount();
applyTheme(theme);
