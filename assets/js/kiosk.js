const FOOD_PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">' +
      '<rect width="320" height="180" fill="#e2e8f0"/>' +
      '<text x="160" y="105" font-size="48" text-anchor="middle">🍽️</text></svg>',
  );

let highlightTimer = null;

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

function formatPrice(price) {
  const num = Number(price);
  return "₱" + (Number.isInteger(num) ? num : num.toFixed(2));
}

function isOrderable(item, seller) {
  return item.isAvailable && !!seller && seller.isOpen;
}

document.addEventListener("DOMContentLoaded", () => {
  updateOfflineUI();
  renderFoodGrid();
  updateLastSynced();

  document
    .getElementById("offline-toggle")
    .addEventListener("click", handleOfflineToggle);
  document
    .getElementById("search-input")
    .addEventListener("input", renderFoodGrid);
  document
    .getElementById("category-filter")
    .addEventListener("change", renderFoodGrid);
  document
    .getElementById("surprise-btn")
    .addEventListener("click", handleSurpriseMe);

  window.addEventListener("storage", (event) => {
    if (event.key === "unimall_data" || event.key === "unimall_last_synced") {
      renderFoodGrid();
      updateLastSynced();
    }
    if (event.key === "unimall_offline_mode") {
      updateOfflineUI();
      renderFoodGrid();
    }
  });
});

function handleOfflineToggle() {
  setOfflineMode(!getOfflineMode());
  updateOfflineUI();
  renderFoodGrid();
}

function updateOfflineUI() {
  const isOffline = getOfflineMode();
  const toggle = document.getElementById("offline-toggle");
  const banner = document.getElementById("offline-banner");

  toggle.textContent = isOffline ? "● Offline Mode" : "● Online";
  toggle.classList.toggle("is-offline", isOffline);
  banner.hidden = !isOffline;
}

function updateLastSynced() {
  const stamp = localStorage.getItem("unimall_last_synced");
  const label = document.getElementById("last-synced");
  if (label) {
    label.textContent = stamp ? new Date(stamp).toLocaleString() : "—";
  }
}

function getFilteredItems() {
  const data = getUnimallData();
  const searchText = document
    .getElementById("search-input")
    .value.trim()
    .toLowerCase();
  const category = document.getElementById("category-filter").value;

  const results = [];

  for (const item of data.menuItems) {
    const seller = data.sellers.find((s) => s.id === item.sellerId);
    if (!seller) continue;

    const matchesSearch =
      !searchText ||
      item.name.toLowerCase().includes(searchText) ||
      seller.storeName.toLowerCase().includes(searchText);
    const matchesCategory = category === "all" || item.category === category;

    if (matchesSearch && matchesCategory) {
      results.push({ item, seller });
    }
  }

  results.sort(
    (a, b) =>
      Number(isOrderable(b.item, b.seller)) -
      Number(isOrderable(a.item, a.seller)),
  );
  return results;
}

function renderFoodGrid() {
  const grid = document.getElementById("food-grid");
  const countLabel = document.getElementById("results-count");
  const results = getFilteredItems();

  countLabel.textContent =
    results.length === 1 ? "1 item found" : `${results.length} items found`;

  if (results.length === 0) {
    grid.innerHTML =
      '<p class="empty-note">No food matches your search. Try different filters.</p>';
    return;
  }

  grid.innerHTML = results.map(buildFoodCard).join("");
}

function buildFoodCard({ item, seller }) {
  const orderable = isOrderable(item, seller);
  const isOffline = getOfflineMode();

  let statusText = "Available";
  if (!seller.isOpen) statusText = "Store Closed";
  else if (!item.isAvailable) statusText = "Sold Out";

  const queueClass = item.queueStatus === "Busy" ? "busy" : "no-line";
  const queueBadge = isOffline
    ? '<span class="queue-badge">Cached Menu</span>'
    : `<span class="queue-badge ${queueClass}">${escapeHtml(item.queueStatus)}</span>`;

  const budgetUrl = `pages/budget_manager.html?budget=${encodeURIComponent(item.price)}`;

  return `
    <article class="food-card${orderable ? "" : " sold-out"}" data-item-id="${item.id}">
      <img src="${FOOD_PLACEHOLDER}" alt="${escapeHtml(item.name)}">
      <div class="food-card-body">
        <h3 class="food-name">${escapeHtml(item.name)}</h3>
        <p class="food-price">${formatPrice(item.price)}</p>
        <div class="food-meta">
          <span class="store-badge" style="background:${escapeHtml(seller.themeColor)};">
            ${escapeHtml(seller.storeName)}
          </span>
          <span class="status-pill ${orderable ? "available" : "sold-out"}">${statusText}</span>
          ${queueBadge}
        </div>
        <p>${escapeHtml(item.category)}</p>
        <p>📍 ${escapeHtml(seller.stallNumber)}</p>
        <a class="locate-btn" href="${budgetUrl}">Check Combos at ${formatPrice(item.price)}</a>
      </div>
    </article>
  `;
}

function handleSurpriseMe() {
  const choices = getFilteredItems().filter(({ item, seller }) =>
    isOrderable(item, seller),
  );

  if (choices.length === 0) {
    document.getElementById("results-count").textContent =
      "Nothing available to pick right now. Try changing your filters.";
    return;
  }

  const pick = choices[Math.floor(Math.random() * choices.length)];

  clearTimeout(highlightTimer);
  document
    .querySelectorAll(".random-highlight")
    .forEach((el) => el.classList.remove("random-highlight"));

  const card = document.querySelector(
    `.food-card[data-item-id="${pick.item.id}"]`,
  );
  if (!card) return;

  card.scrollIntoView({ behavior: "smooth", block: "center" });
  card.classList.add("random-highlight");

  document.getElementById("results-count").textContent =
    `How about ${pick.item.name} from ${pick.seller.storeName}?`;

  highlightTimer = setTimeout(
    () => card.classList.remove("random-highlight"),
    3000,
  );
}
