const SELLER_SESSION_KEY = "unimall_logged_seller_id";

let currentSellerId = null;
let messageTimer = null;

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

function getLoggedSellerId() {
  const stored = sessionStorage.getItem(SELLER_SESSION_KEY);
  return stored ? Number(stored) : null;
}

document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("seller-login-form")) {
    initLoginPage();
  } else if (document.getElementById("store-settings-form")) {
    initDashboardPage();
  }
});

function initLoginPage() {
  const loginCard = document.getElementById("login-card");
  const registerCard = document.getElementById("register-card");
  const showRegisterLink = document.getElementById("show-register-link");
  const showLoginLink = document.getElementById("show-login-link");

  const form = document.getElementById("seller-login-form");
  const usernameInput = document.getElementById("login-username");
  const passwordInput = document.getElementById("login-password");
  const errorBox = document.getElementById("login-error");

  const regForm = document.getElementById("seller-register-form");
  const regErrorBox = document.getElementById("register-error");

  if (showRegisterLink) {
    showRegisterLink.addEventListener("click", (event) => {
      event.preventDefault();
      errorBox.textContent = "";
      loginCard.hidden = true;
      registerCard.hidden = false;
    });
  }

  if (showLoginLink) {
    showLoginLink.addEventListener("click", (event) => {
      event.preventDefault();
      regErrorBox.textContent = "";
      registerCard.hidden = true;
      loginCard.hidden = false;
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    errorBox.textContent = "";

    const username = usernameInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (!username || !password) {
      errorBox.textContent = "Please enter your username and password.";
      return;
    }

    const seller = getUnimallData().sellers.find(
      (s) => s.username.toLowerCase() === username && s.password === password,
    );

    if (!seller) {
      errorBox.textContent =
        "Incorrect username or password. Please try again.";
      passwordInput.value = "";
      passwordInput.focus();
      return;
    }

    sessionStorage.setItem(SELLER_SESSION_KEY, String(seller.id));
    window.location.href = "seller_dashboard.html";
  });

  if (regForm) {
    regForm.addEventListener("submit", (event) => {
      event.preventDefault();
      regErrorBox.textContent = "";

      const storeName = document.getElementById("reg-store-name").value.trim();
      const tagline = document.getElementById("reg-tagline").value.trim();
      const stallNumber = document.getElementById("reg-stall").value.trim();
      const username = document
        .getElementById("reg-username")
        .value.trim()
        .toLowerCase();
      const password = document.getElementById("reg-password").value;

      if (!storeName || !stallNumber || !username || !password) {
        regErrorBox.textContent =
          "Please fill out Store Name, Counter Number, Username, and Password.";
        return;
      }

      const data = getUnimallData();
      const usernameExists = data.sellers.some(
        (s) => s.username.toLowerCase() === username,
      );

      if (usernameExists) {
        regErrorBox.textContent =
          "That username is already taken. Please choose another.";
        return;
      }

      const highestId = data.sellers.reduce(
        (max, s) => (s.id > max ? s.id : max),
        0,
      );

      const newSeller = {
        id: highestId + 1,
        username,
        password,
        storeName,
        tagline: tagline || "Freshly prepared canteen meals",
        stallNumber,
        themeColor: "#059669",
        isOpen: true,
      };

      data.sellers.push(newSeller);
      saveUnimallData(data);

      sessionStorage.setItem(SELLER_SESSION_KEY, String(newSeller.id));
      window.location.href = "seller_dashboard.html";
    });
  }
}

function initDashboardPage() {
  const sellerId = getLoggedSellerId();
  const seller =
    sellerId === null ? null : findSeller(getUnimallData(), sellerId);

  if (!seller) {
    sessionStorage.removeItem(SELLER_SESSION_KEY);
    window.location.href = "seller_login.html";
    return;
  }

  currentSellerId = sellerId;

  renderDashboardHeader();
  fillStoreForm();
  renderMenuTable();

  document
    .getElementById("store-settings-form")
    .addEventListener("submit", handleSaveStore);
  document
    .getElementById("add-food-form")
    .addEventListener("submit", handleAddFood);
  document
    .getElementById("reset-data-btn")
    .addEventListener("click", handleResetData);
  document.getElementById("logout-btn").addEventListener("click", handleLogout);

  const menuBody = document.getElementById("seller-menu-list");
  menuBody.addEventListener("change", handleMenuChange);
  menuBody.addEventListener("click", handleMenuClick);
}

function findSeller(data, sellerId) {
  return data.sellers.find((s) => s.id === sellerId) || null;
}

function showMessage(text, type = "success") {
  const box = document.getElementById("dash-message");
  if (!box) return;

  box.textContent = text;
  box.className = `dash-message ${type}`;
  box.hidden = false;

  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => {
    box.hidden = true;
  }, 3500);
}

function savedText(baseText) {
  return getOfflineMode() ? `${baseText} (saved locally)` : baseText;
}

function renderDashboardHeader() {
  const seller = findSeller(getUnimallData(), currentSellerId);

  document.getElementById("dash-store-title").textContent = seller.storeName;
  document.title = `Unimall — ${seller.storeName}`;
  document.documentElement.style.setProperty("--accent", seller.themeColor);

  updateSyncBadge();
}

function updateSyncBadge() {
  const badge = document.getElementById("dash-sync-status");
  const isOffline = getOfflineMode();

  badge.textContent = isOffline
    ? "● Offline Mode — Saved Locally"
    : "● Online — Edits Syncing";
  badge.classList.toggle("is-offline", isOffline);
  badge.classList.toggle("is-online", !isOffline);
}

function fillStoreForm() {
  const seller = findSeller(getUnimallData(), currentSellerId);

  document.getElementById("edit-store-name").value = seller.storeName;
  document.getElementById("edit-tagline").value = seller.tagline;
  document.getElementById("edit-stall").value = seller.stallNumber;
  document.getElementById("edit-color").value = seller.themeColor;
  document.getElementById("edit-status").value = seller.isOpen
    ? "open"
    : "closed";
}

function handleSaveStore(event) {
  event.preventDefault();

  const storeName = document.getElementById("edit-store-name").value.trim();
  const stallNumber = document.getElementById("edit-stall").value.trim();

  if (!storeName || !stallNumber) {
    showMessage("Store name and stall number cannot be empty.", "error");
    return;
  }

  const data = getUnimallData();
  const seller = findSeller(data, currentSellerId);

  seller.storeName = storeName;
  seller.tagline = document.getElementById("edit-tagline").value.trim();
  seller.stallNumber = stallNumber;
  seller.themeColor = document.getElementById("edit-color").value;
  seller.isOpen = document.getElementById("edit-status").value === "open";

  saveUnimallData(data);

  renderDashboardHeader();
  showMessage(savedText("Storefront changes saved!"), "success");
}

function handleResetData() {
  const sure = confirm(
    "Reset all store and menu data? This removes every change made to stores and menus.",
  );
  if (!sure) return;

  resetUnimallData();

  renderDashboardHeader();
  fillStoreForm();
  renderMenuTable();
  showMessage("All data has been reset to defaults.", "success");
}

function handleLogout() {
  sessionStorage.removeItem(SELLER_SESSION_KEY);
  window.location.href = "seller_login.html";
}

function renderMenuTable() {
  const tbody = document.getElementById("seller-menu-list");
  const items = getUnimallData().menuItems.filter(
    (item) => item.sellerId === currentSellerId,
  );

  if (items.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="empty-note">No menu items yet. Add your first one above!</td></tr>';
    return;
  }

  tbody.innerHTML = items
    .map((item) => {
      const availClass = item.isAvailable ? "available" : "sold-out";
      const availText = item.isAvailable ? "Available" : "Sold Out";

      return `
      <tr data-item-id="${item.id}">
        <td>
          <strong>${escapeHtml(item.name)}</strong><br>
          <span class="item-meta">
            ${escapeHtml(item.category)}
          </span>
        </td>
        <td>
          <input type="number" class="price-input" data-action="price"
            min="0" step="1" value="${item.price}"
            aria-label="Price for ${escapeHtml(item.name)}">
        </td>
        <td>
          <select class="queue-select" data-action="queue"
            aria-label="Queue status for ${escapeHtml(item.name)}">
            <option value="No Line"${item.queueStatus === "No Line" ? " selected" : ""}>No Line</option>
            <option value="Busy"${item.queueStatus === "Busy" ? " selected" : ""}>Busy</option>
          </select>
        </td>
        <td>
          <button type="button" class="avail-btn ${availClass}" data-action="toggle"
            title="Click to change">${availText}</button>
        </td>
        <td>
          <button type="button" class="btn btn-danger" data-action="delete">Delete</button>
        </td>
      </tr>
    `;
    })
    .join("");
}

function updateMenuItem(itemId, changeFn) {
  const data = getUnimallData();
  const item = data.menuItems.find(
    (i) => i.id === itemId && i.sellerId === currentSellerId,
  );

  if (!item) return null;

  changeFn(item);
  saveUnimallData(data);
  return item;
}

function getRowItemId(element) {
  const row = element.closest("tr");
  return row ? Number(row.dataset.itemId) : null;
}

function handleMenuChange(event) {
  const target = event.target;
  const action = target.dataset.action;
  const itemId = getRowItemId(target);
  if (!action || itemId === null) return;

  if (action === "price") {
    const newPrice = Number(target.value);

    if (target.value === "" || Number.isNaN(newPrice) || newPrice < 0) {
      showMessage("Please enter a valid price (0 or more).", "error");
      renderMenuTable();
      return;
    }

    const item = updateMenuItem(itemId, (i) => {
      i.price = newPrice;
    });
    if (item)
      showMessage(savedText(`Price updated to ₱${newPrice}.`), "success");
  }

  if (action === "queue") {
    const item = updateMenuItem(itemId, (i) => {
      i.queueStatus = target.value;
    });
    if (item)
      showMessage(
        savedText(`Queue status set to "${target.value}".`),
        "success",
      );
  }
}

function handleMenuClick(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const action = button.dataset.action;
  const itemId = getRowItemId(button);
  if (itemId === null) return;

  if (action === "toggle") {
    const item = updateMenuItem(itemId, (i) => {
      i.isAvailable = !i.isAvailable;
    });
    if (item) {
      renderMenuTable();
      showMessage(
        savedText(
          `"${item.name}" is now ${item.isAvailable ? "Available" : "Sold Out"}.`,
        ),
        "success",
      );
    }
  }

  if (action === "delete") {
    const data = getUnimallData();
    const item = data.menuItems.find(
      (i) => i.id === itemId && i.sellerId === currentSellerId,
    );
    if (!item) return;

    if (!confirm(`Delete "${item.name}" from your menu?`)) return;

    data.menuItems = data.menuItems.filter((i) => i.id !== itemId);
    saveUnimallData(data);

    renderMenuTable();
    showMessage(savedText(`"${item.name}" was deleted.`), "success");
  }
}

function handleAddFood(event) {
  event.preventDefault();

  const name = document.getElementById("food-name").value.trim();
  const priceText = document.getElementById("food-price").value;
  const price = Number(priceText);

  if (!name) {
    showMessage("Please enter a food name.", "error");
    return;
  }
  if (priceText === "" || Number.isNaN(price) || price < 0) {
    showMessage("Please enter a valid price (0 or more).", "error");
    return;
  }

  const data = getUnimallData();
  const highestId = data.menuItems.reduce(
    (max, item) => (item.id > max ? item.id : max),
    0,
  );

  data.menuItems.push({
    id: highestId + 1,
    sellerId: currentSellerId,
    name,
    price,
    category: document.getElementById("food-category").value,
    isAvailable: true,
    queueStatus: document.getElementById("food-queue").value,
  });

  saveUnimallData(data);

  document.getElementById("add-food-form").reset();
  renderMenuTable();
  showMessage(savedText(`"${name}" was added to your menu!`), "success");
}
