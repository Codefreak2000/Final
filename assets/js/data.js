const UNIMALL_DEFAULT_DATA = {
  sellers: [
    {
      id: 1,
      username: "ateglo",
      password: "1234",
      storeName: "Ate Glo's Karinderya",
      tagline: "Lutong bahay meals on a student budget",
      stallNumber: "Counter #2",
      themeColor: "#059669",
      isOpen: true,
    },
    {
      id: 2,
      username: "kuyaben",
      password: "1234",
      storeName: "Kuya Ben's Silogan",
      tagline: "All-day tapsilog and sizzling plates",
      stallNumber: "Counter #5",
      themeColor: "#b91c1c",
      isOpen: true,
    },
    {
      id: 3,
      username: "itbrews",
      password: "1234",
      storeName: "IT Student Brews & Snacks",
      tagline: "Iced coffee & study snacks by BSIT seniors",
      stallNumber: "Kiosk #1",
      themeColor: "#047857",
      isOpen: true,
    },
  ],
  menuItems: [
    {
      id: 1,
      sellerId: 1,
      name: "Crispy Chicken Sisig w/ Rice",
      price: 75,
      category: "Rice Meals",
      isAvailable: true,
      queueStatus: "No Line",
    },
    {
      id: 2,
      sellerId: 2,
      name: "Pork Tapsilog",
      price: 65,
      category: "Rice Meals",
      isAvailable: true,
      queueStatus: "Busy",
    },
    {
      id: 3,
      sellerId: 1,
      name: "Beef Pares Overload",
      price: 85,
      category: "Rice Meals",
      isAvailable: true,
      queueStatus: "No Line",
    },
    {
      id: 4,
      sellerId: 2,
      name: "Chicken Pastil w/ Egg",
      price: 50,
      category: "Rice Meals",
      isAvailable: true,
      queueStatus: "No Line",
    },
    {
      id: 5,
      sellerId: 3,
      name: "Cheesy Siomai (4 pcs)",
      price: 35,
      category: "Snacks",
      isAvailable: true,
      queueStatus: "No Line",
    },
    {
      id: 6,
      sellerId: 1,
      name: "Turon w/ Langka (2 pcs)",
      price: 25,
      category: "Snacks",
      isAvailable: true,
      queueStatus: "No Line",
    },
    {
      id: 7,
      sellerId: 3,
      name: "Iced Caramel Macchiato",
      price: 55,
      category: "Drinks",
      isAvailable: true,
      queueStatus: "Busy",
    },
    {
      id: 8,
      sellerId: 3,
      name: "Special Halo-Halo",
      price: 60,
      category: "Desserts",
      isAvailable: false,
      queueStatus: "No Line",
    },
  ],
};

function initUnimallStorage() {
  if (!localStorage.getItem("unimall_data")) {
    resetUnimallData();
  }
}

function getUnimallData() {
  initUnimallStorage();
  try {
    const parsed = JSON.parse(localStorage.getItem("unimall_data"));
    if (
      parsed &&
      Array.isArray(parsed.menuItems) &&
      Array.isArray(parsed.sellers)
    ) {
      return parsed;
    }
  } catch (e) {
    // Fall back to default seed data if storage is corrupted
  }
  resetUnimallData();
  return JSON.parse(localStorage.getItem("unimall_data"));
}

function saveUnimallData(updatedData) {
  localStorage.setItem("unimall_data", JSON.stringify(updatedData));
  localStorage.setItem("unimall_last_synced", new Date().toISOString());
}

function resetUnimallData() {
  localStorage.setItem("unimall_data", JSON.stringify(UNIMALL_DEFAULT_DATA));
  localStorage.setItem("unimall_last_synced", new Date().toISOString());
}

function getOfflineMode() {
  return localStorage.getItem("unimall_offline_mode") === "true";
}

function setOfflineMode(isOffline) {
  localStorage.setItem("unimall_offline_mode", String(Boolean(isOffline)));
}

initUnimallStorage();
