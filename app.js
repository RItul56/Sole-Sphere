const brands = ["Nike", "Adidas", "Puma", "Reebok", "Campus", "Sega", "Nivia", "New Balance", "Woodland", "Asics", "Skechers", "Fila"];
const categories = ["Sneakers", "Running Shoes", "Football Shoes", "Badminton Shoes", "Casual Shoes", "Training Shoes", "Outdoor Shoes"];
const colors = ["Black", "White", "Red", "Blue", "Green", "Grey", "Tan"];
const sizeSets = {
  India: [6, 7, 8, 9, 10, 11],
  US: [7, 8, 9, 10, 11, 12],
  UK: [6, 7, 8, 9, 10, 11],
  EU: [40, 41, 42, 43, 44, 45]
};

const imagePool = [
  "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=82",
  "https://images.unsplash.com/photo-1543508282-6319a3e2621f?auto=format&fit=crop&w=900&q=82",
  "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=900&q=82",
  "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=900&q=82",
  "https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=900&q=82",
  "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=900&q=82",
  "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=900&q=82",
  "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=900&q=82"
];

const products = brands.flatMap((brand, brandIndex) => {
  return categories.map((category, categoryIndex) => {
    const basePrice = 1499 + brandIndex * 420 + categoryIndex * 310;
    const gender = ["Men", "Women", "Unisex", "Kids"][(brandIndex + categoryIndex) % 4];
    const color = colors[(brandIndex + categoryIndex) % colors.length];
    return {
      id: `${brand.toLowerCase().replace(/\s+/g, "-")}-${category.toLowerCase().replace(/\s+/g, "-")}`,
      name: `${brand} ${category.replace(" Shoes", "")} Pro`,
      brand,
      category,
      gender,
      color,
      price: Math.min(basePrice, 11999),
      rating: Number((3.8 + ((brandIndex + categoryIndex) % 12) / 10).toFixed(1)),
      sizes: {
        India: sizeSets.India.filter((_, index) => (index + categoryIndex) % 2 === 0 || index > 2),
        US: sizeSets.US.filter((_, index) => (index + brandIndex) % 2 === 0 || index < 4),
        UK: sizeSets.UK.filter((_, index) => index !== (categoryIndex % 6)),
        EU: sizeSets.EU.filter((_, index) => index !== (brandIndex % 6))
      },
      stock: 18 + brandIndex * 7 + categoryIndex * 3,
      image: imagePool[(brandIndex + categoryIndex) % imagePool.length],
      gallery: [
        imagePool[(brandIndex + categoryIndex) % imagePool.length],
        imagePool[(brandIndex + categoryIndex + 2) % imagePool.length],
        imagePool[(brandIndex + categoryIndex + 4) % imagePool.length],
        imagePool[(brandIndex + categoryIndex + 6) % imagePool.length]
      ],
      specs: `${category} built for ${gender.toLowerCase()} shoppers with ${color.toLowerCase()} finish, cushioned midsole, breathable upper, and durable traction.`,
      reviews: [
        "Comfortable from day one and true to size.",
        "Grip and cushioning feel premium for the price."
      ]
    };
  });
});

const state = {
  cart: JSON.parse(localStorage.getItem("cart") || "[]"),
  wishlist: JSON.parse(localStorage.getItem("wishlist") || "[]"),
  user: JSON.parse(localStorage.getItem("user") || "null"),
  selectedProduct: null
};

const money = value => `₹${value.toLocaleString("en-IN")}`;
const byId = id => document.getElementById(id);

const elements = {
  brandGrid: byId("brandGrid"),
  productGrid: byId("productGrid"),
  productCount: byId("productCount"),
  brandFilter: byId("brandFilter"),
  categoryFilter: byId("categoryFilter"),
  genderFilter: byId("genderFilter"),
  colorFilter: byId("colorFilter"),
  sizeSystem: byId("sizeSystem"),
  sizeFilter: byId("sizeFilter"),
  ratingFilter: byId("ratingFilter"),
  priceRange: byId("priceRange"),
  priceLabel: byId("priceLabel"),
  sortSelect: byId("sortSelect"),
  searchInput: byId("searchInput"),
  suggestions: byId("suggestions"),
  cartCount: byId("cartCount"),
  wishlistCount: byId("wishlistCount"),
  cartDrawer: byId("cartDrawer"),
  wishlistDrawer: byId("wishlistDrawer"),
  cartItems: byId("cartItems"),
  wishlistItems: byId("wishlistItems"),
  summaryItems: byId("summaryItems"),
  summaryTotal: byId("summaryTotal"),
  toast: byId("toast"),
  navLinks: byId("navLinks")
};

function init() {
  renderBrandSections();
  populateFilters();
  renderProducts();
  renderCart();
  renderWishlist();
  renderAdmin();
  updateProfile();
  bindEvents();
}

function renderBrandSections() {
  elements.brandGrid.innerHTML = brands.map(brand => {
    const initials = brand.split(" ").map(word => word[0]).join("");
    const chips = categories.map(category => `<button data-brand="${brand}" data-category="${category}">${category.replace(" Shoes", "")}</button>`).join("");
    return `
      <article class="brand-card">
        <span class="brand-logo">${initials}</span>
        <h3>${brand}</h3>
        <p class="muted">${products.filter(product => product.brand === brand).length} curated styles across sport, street, and outdoor categories.</p>
        <div class="category-chips">${chips}</div>
      </article>
    `;
  }).join("");
}

function populateFilters() {
  elements.brandFilter.innerHTML += brands.map(brand => `<option>${brand}</option>`).join("");
  elements.categoryFilter.innerHTML += categories.map(category => `<option>${category}</option>`).join("");
  elements.colorFilter.innerHTML += colors.map(color => `<option>${color}</option>`).join("");
  updateSizeOptions();
}

function updateSizeOptions() {
  const system = elements.sizeSystem.value;
  elements.sizeFilter.innerHTML = `<option value="">Any size</option>${sizeSets[system].map(size => `<option>${size}</option>`).join("")}`;
}

function filteredProducts() {
  const term = elements.searchInput.value.trim().toLowerCase();
  const maxPrice = Number(elements.priceRange.value);
  const minRating = Number(elements.ratingFilter.value || 0);
  const sizeSystem = elements.sizeSystem.value;
  const selectedSize = elements.sizeFilter.value;
  let list = products.filter(product => {
    const searchable = `${product.name} ${product.brand} ${product.category} ${product.color} ${product.gender}`.toLowerCase();
    return (!term || searchable.includes(term))
      && (!elements.brandFilter.value || product.brand === elements.brandFilter.value)
      && (!elements.categoryFilter.value || product.category === elements.categoryFilter.value)
      && (!elements.genderFilter.value || product.gender === elements.genderFilter.value)
      && (!elements.colorFilter.value || product.color === elements.colorFilter.value)
      && product.price <= maxPrice
      && product.rating >= minRating
      && (!selectedSize || product.sizes[sizeSystem].map(String).includes(selectedSize));
  });

  if (elements.sortSelect.value === "priceAsc") list = list.sort((a, b) => a.price - b.price);
  if (elements.sortSelect.value === "priceDesc") list = list.sort((a, b) => b.price - a.price);
  if (elements.sortSelect.value === "rating") list = list.sort((a, b) => b.rating - a.rating);
  return list;
}

function renderProducts() {
  elements.priceLabel.textContent = money(Number(elements.priceRange.value));
  const list = filteredProducts();
  elements.productCount.textContent = `${list.length} shoes found`;
  elements.productGrid.innerHTML = list.map(productCard).join("") || `<p class="muted">No products match the selected filters.</p>`;
}

function productCard(product, compact = false) {
  const wished = state.wishlist.includes(product.id);
  return `
    <article class="product-card">
      <div class="image-wrap">
        <img src="${product.image}" alt="${product.name}">
        <span class="badge">${product.category.replace(" Shoes", "")}</span>
        <button class="wishlist-toggle" data-wishlist="${product.id}" aria-label="Wishlist ${product.name}">${wished ? "♥" : "♡"}</button>
      </div>
      <div class="product-body">
        <div class="product-title">
          <div>
            <h3>${product.name}</h3>
            <span class="muted">${product.brand} · ${product.gender} · ${product.color}</span>
          </div>
          <span class="price">${money(product.price)}</span>
        </div>
        <span class="rating">★ ${product.rating}</span>
        <div class="size-pills">${product.sizes[elements.sizeSystem.value].slice(0, compact ? 3 : 5).map(size => `<span>${elements.sizeSystem.value} ${size}</span>`).join("")}</div>
        <div class="card-actions">
          <button class="button primary" data-add-cart="${product.id}">Add to Cart</button>
          <button class="ghost-button" data-detail="${product.id}">Details</button>
        </div>
      </div>
    </article>
  `;
}

function renderProductDetail(productId) {
  const product = products.find(item => item.id === productId);
  if (!product) return;
  state.selectedProduct = product.id;
  byId("productDetail").hidden = false;
  byId("detailGallery").innerHTML = product.gallery.map(src => `<img src="${src}" alt="${product.name} gallery image">`).join("");
  byId("detailBrand").textContent = `${product.brand} · ${product.category}`;
  byId("detailName").textContent = product.name;
  byId("detailPrice").textContent = `${money(product.price)} · ★ ${product.rating}`;
  byId("detailSpecs").textContent = product.specs;
  byId("detailSizes").innerHTML = product.sizes[elements.sizeSystem.value].map(size => `<span>${elements.sizeSystem.value} ${size}</span>`).join("");
  byId("detailReviews").innerHTML = product.reviews.map(review => `<p>${review}</p>`).join("");
  byId("relatedProducts").innerHTML = products
    .filter(item => item.brand === product.brand && item.id !== product.id)
    .slice(0, 4)
    .map(item => productCard(item, true))
    .join("");
  byId("productDetail").scrollIntoView({ behavior: "smooth", block: "start" });
}

function addToCart(productId) {
  const product = products.find(item => item.id === productId);
  const existing = state.cart.find(item => item.id === productId);
  if (existing) existing.qty += 1;
  else state.cart.push({ id: productId, qty: 1, price: product.price, name: product.name });
  persist();
  renderCart();
  toast(`${product.name} added to cart`);
}

function toggleWishlist(productId) {
  if (state.wishlist.includes(productId)) {
    state.wishlist = state.wishlist.filter(id => id !== productId);
  } else {
    state.wishlist.push(productId);
  }
  persist();
  renderWishlist();
  renderProducts();
}

function renderCart() {
  elements.cartCount.textContent = state.cart.reduce((sum, item) => sum + item.qty, 0);
  elements.cartItems.innerHTML = state.cart.map(item => {
    const product = products.find(entry => entry.id === item.id);
    return `<div class="drawer-line"><span>${product.name}<br><small>${item.qty} × ${money(product.price)}</small></span><strong>${money(item.qty * product.price)}</strong></div>`;
  }).join("") || `<p class="muted">Your cart is waiting for its first pair.</p>`;
  renderSummary();
}

function renderWishlist() {
  elements.wishlistCount.textContent = state.wishlist.length;
  elements.wishlistItems.innerHTML = state.wishlist.map(id => {
    const product = products.find(entry => entry.id === id);
    return `<div class="drawer-line"><span>${product.name}<br><small>${product.brand}</small></span><button class="ghost-button" data-add-cart="${id}">Add</button></div>`;
  }).join("") || `<p class="muted">Save favorite shoes here.</p>`;
}

function renderSummary() {
  const subtotal = state.cart.reduce((sum, item) => {
    const product = products.find(entry => entry.id === item.id);
    return sum + product.price * item.qty;
  }, 0);
  const checked = document.querySelector("input[name='delivery']:checked");
  const delivery = checked?.value === "Express" ? 199 : checked?.value === "Same-Day" ? 349 : 99;
  elements.summaryItems.innerHTML = state.cart.map(item => {
    const product = products.find(entry => entry.id === item.id);
    return `<div class="summary-line"><span>${product.name}</span><strong>${money(product.price * item.qty)}</strong></div>`;
  }).join("") + `<div class="summary-line"><span>Delivery</span><strong>${money(state.cart.length ? delivery : 0)}</strong></div>`;
  elements.summaryTotal.textContent = money(state.cart.length ? subtotal + delivery : 0);
}

function renderAdmin() {
  byId("adminProducts").textContent = products.length;
  byId("adminInventory").textContent = products.reduce((sum, item) => sum + item.stock, 0).toLocaleString("en-IN");
  byId("adminTable").innerHTML = `
    <table>
      <thead><tr><th>Product</th><th>Brand</th><th>Category</th><th>Stock</th><th>Price</th><th>Status</th></tr></thead>
      <tbody>
        ${products.slice(0, 12).map(product => `<tr><td>${product.name}</td><td>${product.brand}</td><td>${product.category}</td><td>${product.stock}</td><td>${money(product.price)}</td><td>Active</td></tr>`).join("")}
      </tbody>
    </table>
  `;
}

function renderSuggestions() {
  const term = elements.searchInput.value.trim().toLowerCase();
  if (!term) {
    elements.suggestions.classList.remove("active");
    return;
  }
  const matches = products.filter(product => `${product.name} ${product.brand} ${product.category}`.toLowerCase().includes(term)).slice(0, 6);
  elements.suggestions.innerHTML = matches.map(product => `<button data-suggestion="${product.name}">${product.name}<br><small>${product.brand} · ${money(product.price)}</small></button>`).join("");
  elements.suggestions.classList.toggle("active", matches.length > 0);
}

function bindEvents() {
  document.addEventListener("click", event => {
    const addId = event.target.closest("[data-add-cart]")?.dataset.addCart;
    const wishId = event.target.closest("[data-wishlist]")?.dataset.wishlist;
    const detailId = event.target.closest("[data-detail]")?.dataset.detail;
    const categoryChip = event.target.closest("[data-brand][data-category]");
    const suggestion = event.target.closest("[data-suggestion]");

    if (addId) addToCart(addId);
    if (wishId) toggleWishlist(wishId);
    if (detailId) renderProductDetail(detailId);
    if (categoryChip) {
      elements.brandFilter.value = categoryChip.dataset.brand;
      elements.categoryFilter.value = categoryChip.dataset.category;
      renderProducts();
      byId("products").scrollIntoView({ behavior: "smooth" });
    }
    if (suggestion) {
      elements.searchInput.value = suggestion.dataset.suggestion;
      elements.suggestions.classList.remove("active");
      renderProducts();
    }
  });

  ["brandFilter", "categoryFilter", "genderFilter", "colorFilter", "ratingFilter", "priceRange", "sortSelect", "sizeFilter"].forEach(id => {
    byId(id).addEventListener("input", renderProducts);
  });
  elements.sizeSystem.addEventListener("input", () => {
    updateSizeOptions();
    renderProducts();
    if (state.selectedProduct) renderProductDetail(state.selectedProduct);
  });
  elements.searchInput.addEventListener("input", () => {
    renderSuggestions();
    renderProducts();
  });
  byId("clearFilters").addEventListener("click", () => {
    ["brandFilter", "categoryFilter", "genderFilter", "colorFilter", "ratingFilter", "sizeFilter"].forEach(id => byId(id).value = "");
    elements.priceRange.value = elements.priceRange.max;
    elements.searchInput.value = "";
    renderProducts();
  });

  byId("cartButton").addEventListener("click", () => elements.cartDrawer.classList.add("open"));
  byId("wishlistButton").addEventListener("click", () => elements.wishlistDrawer.classList.add("open"));
  document.querySelector("[data-close-drawer]").addEventListener("click", () => elements.cartDrawer.classList.remove("open"));
  document.querySelector("[data-close-wishlist]").addEventListener("click", () => elements.wishlistDrawer.classList.remove("open"));
  document.querySelectorAll("input[name='delivery']").forEach(input => input.addEventListener("change", renderSummary));
  byId("checkoutForm").addEventListener("submit", event => {
    event.preventDefault();
    state.cart = [];
    persist();
    renderCart();
    toast("Order placed securely");
  });

  byId("navToggle").addEventListener("click", event => {
    const open = elements.navLinks.classList.toggle("open");
    event.currentTarget.setAttribute("aria-expanded", String(open));
  });

  document.querySelectorAll("[data-open-auth]").forEach(button => button.addEventListener("click", () => openAuth("login")));
  byId("closeAuth").addEventListener("click", closeAuth);
  document.querySelectorAll("[data-auth-tab]").forEach(button => button.addEventListener("click", () => openAuth(button.dataset.authTab)));
  byId("loginForm").addEventListener("submit", handleLogin);
  byId("registerForm").addEventListener("submit", handleRegister);
  byId("forgotForm").addEventListener("submit", event => {
    event.preventDefault();
    toast("Password reset link prepared");
  });
  document.querySelectorAll("[data-category-link]").forEach(link => link.addEventListener("click", event => {
    elements.categoryFilter.value = event.currentTarget.dataset.categoryLink;
    renderProducts();
  }));
}

function openAuth(tab) {
  byId("authModal").classList.add("open");
  document.querySelectorAll("[data-auth-tab]").forEach(button => button.classList.toggle("active", button.dataset.authTab === tab));
  document.querySelectorAll("[data-auth-panel]").forEach(panel => panel.classList.toggle("active", panel.dataset.authPanel === tab));
}

function closeAuth() {
  byId("authModal").classList.remove("open");
}

async function handleLogin(event) {
  event.preventDefault();
  const [email, password] = [...event.target.elements].map(input => input.value);
  try {
    const response = await api("/api/auth/login", { email, password });
    state.user = response.user;
  } catch {
    state.user = { name: "Demo Shopper", email };
  }
  persist();
  updateProfile();
  toast("Logged in");
  openAuth("profile");
}

async function handleRegister(event) {
  event.preventDefault();
  const [name, email, password] = [...event.target.elements].map(input => input.value);
  try {
    const response = await api("/api/auth/register", { name, email, password });
    state.user = response.user;
  } catch {
    state.user = { name, email };
  }
  persist();
  updateProfile();
  toast("Account created");
  openAuth("profile");
}

async function api(path, body) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error("API unavailable");
  return response.json();
}

function updateProfile() {
  byId("profileName").textContent = state.user?.name || "Guest shopper";
  byId("profileEmail").textContent = state.user?.email || "Login to sync cart, wishlist, and orders.";
}

function persist() {
  localStorage.setItem("cart", JSON.stringify(state.cart));
  localStorage.setItem("wishlist", JSON.stringify(state.wishlist));
  localStorage.setItem("user", JSON.stringify(state.user));
}

function toast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  setTimeout(() => elements.toast.classList.remove("show"), 1800);
}

init();
