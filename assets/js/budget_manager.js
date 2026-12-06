const FOOD_PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">' +
      '<rect width="320" height="180" fill="#e2e8f0"/>' +
      '<text x="160" y="105" font-size="48" text-anchor="middle">🍽️</text></svg>',
  );

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

function formatPrice(price) {
  const num = Number(price);
  return "₱" + (Number.isInteger(num) ? num : num.toFixed(2));
}

document.addEventListener("DOMContentLoaded", () => {
  updateConnectionBadge();

  const budgetInput = document.getElementById("budget-input");
  const params = new URLSearchParams(window.location.search);
  if (params.get("budget")) {
    budgetInput.value = Number(params.get("budget")) || 100;
  }

  document
    .getElementById("find-meals-btn")
    .addEventListener("click", generateSuggestions);
  budgetInput.addEventListener("input", generateSuggestions);
  document
    .getElementById("combo-preference")
    .addEventListener("change", generateSuggestions);

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      budgetInput.value = btn.dataset.amount;
      generateSuggestions();
    });
  });

  generateSuggestions();
});

function updateConnectionBadge() {
  const badge = document.getElementById("budget-connection-badge");
  if (!badge) return;

  const isOffline = getOfflineMode();
  badge.textContent = isOffline ? "● Offline Mode (Cached)" : "● Online";
  badge.classList.toggle("is-offline", isOffline);
}

function generateSuggestions() {
  const budget = Number(document.getElementById("budget-input").value);
  const pref = document.getElementById("combo-preference").value;
  const summaryMsg = document.getElementById("budget-summary-msg");
  const comboSection = document.getElementById("combo-section");
  const soloSection = document.getElementById("solo-section");
  const comboGrid = document.getElementById("combo-grid");
  const soloGrid = document.getElementById("solo-grid");

  if (Number.isNaN(budget) || budget <= 0) {
    summaryMsg.textContent = "Please enter a valid allowance greater than ₱0.";
    comboGrid.innerHTML = "";
    soloGrid.innerHTML = "";
    return;
  }

  const data = getUnimallData();
  const availableEntries = [];

  for (const item of data.menuItems) {
    const seller = data.sellers.find((s) => s.id === item.sellerId);
    if (!seller || !seller.isOpen || !item.isAvailable) continue;
    availableEntries.push({ item, seller });
  }

  const soloMatches = availableEntries
    .filter(({ item }) => item.price <= budget)
    .sort((a, b) => b.item.price - a.item.price);

  const mains = availableEntries.filter(
    ({ item }) => item.category === "Rice Meals",
  );
  const sides = availableEntries.filter(
    ({ item }) => item.category !== "Rice Meals",
  );

  const combos = [];
  for (const main of mains) {
    for (const side of sides) {
      const total = main.item.price + side.item.price;
      if (total <= budget) {
        combos.push({ main, side, total, change: budget - total });
      }
    }
  }

  combos.sort((a, b) => b.total - a.total);

  comboSection.hidden = pref === "solo";
  soloSection.hidden = pref === "combos";

  if (soloMatches.length === 0) {
    const cheapest = [...availableEntries].sort(
      (a, b) => a.item.price - b.item.price,
    )[0];
    summaryMsg.textContent = cheapest
      ? `No items fit ${formatPrice(budget)}. The cheapest available item is ${cheapest.item.name} at ${formatPrice(cheapest.item.price)}.`
      : "No items are currently available.";
  } else {
    summaryMsg.textContent = `Showing ${combos.length} meal combo(s) and ${soloMatches.length} solo item(s) within ${formatPrice(budget)}.`;
  }

  comboGrid.innerHTML =
    combos.length === 0
      ? `<p class="empty-note">No 2-item meal combos fit within ${formatPrice(budget)}. Try a higher budget or check solo items below!</p>`
      : combos.map(buildComboCard).join("");

  soloGrid.innerHTML =
    soloMatches.length === 0
      ? `<p class="empty-note">No individual items fit within ${formatPrice(budget)}.</p>`
      : soloMatches.map((entry) => buildSoloCard(entry, budget)).join("");
}

function buildComboCard({ main, side, total, change }) {
  return `
    <article class="combo-card">
      <div class="combo-header">
        <span class="combo-total">Total: ${formatPrice(total)}</span>
        <span class="combo-change">Change: ${formatPrice(change)}</span>
      </div>
      <div class="combo-item">
        <strong>1. ${escapeHtml(main.item.name)}</strong> (${formatPrice(main.item.price)})
        <small>📍 ${escapeHtml(main.seller.storeName)} (${escapeHtml(main.seller.stallNumber)})</small>
      </div>
      <div class="combo-item">
        <strong>2. ${escapeHtml(side.item.name)}</strong> (${formatPrice(side.item.price)})
        <small>📍 ${escapeHtml(side.seller.storeName)} (${escapeHtml(side.seller.stallNumber)})</small>
      </div>
    </article>
  `;
}

function buildSoloCard({ item, seller }, budget) {
  const change = budget - item.price;

  return `
    <article class="food-card">
      <img src="${FOOD_PLACEHOLDER}" alt="${escapeHtml(item.name)}">
      <div class="food-card-body">
        <h3 class="food-name">${escapeHtml(item.name)}</h3>
        <p class="food-price">${formatPrice(item.price)}</p>
        <div class="food-meta">
          <span class="store-badge" style="background:${escapeHtml(seller.themeColor)};">
            ${escapeHtml(seller.storeName)}
          </span>
          <span class="status-pill available">Change: ${formatPrice(change)}</span>
        </div>
        <p>📍 ${escapeHtml(seller.stallNumber)}</p>
      </div>
    </article>
  `;
}
