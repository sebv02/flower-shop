if (typeof window.startReveal !== "function") {
  window.startReveal = function () {
    document.querySelectorAll(".reveal").forEach(function (el) {
      el.classList.add("is-visible");
    });
  };
}
function $(selector, root) {
  return (root || document).querySelector(selector);
}
function $$(selector, root) {
  return Array.prototype.slice.call(
    (root || document).querySelectorAll(selector),
  );
}
var API_BASE = "/api";

var STATUS = {
  packing: { mn: "Баглаж байна", en: "Packing" },
  moving: { mn: "Хөдөлж байна", en: "Moving" },
  delivering: { mn: "Хүргэгдэж байна", en: "Delivering" },
  delivered: { mn: "Хүргэгдсэн", en: "Delivered" },
  cancelled: { mn: "Цуцлагдсан", en: "Cancelled" },
};
var STATUS_STEPS = ["packing", "moving", "delivering", "delivered"];

var COLORS = {
  red: { mn: "Улаан", en: "Red", hex: "#e53935" },
  pink: { mn: "Ягаан", en: "Pink", hex: "#f06292" },
  orange: { mn: "Улбар шар", en: "Orange", hex: "#fb8c00" },
  yellow: { mn: "Шар", en: "Yellow", hex: "#fdd835" },
  green: { mn: "Ногоон", en: "Green", hex: "#43a047" },
  blue: { mn: "Цэнхэр", en: "Blue", hex: "#1e88e5" },
  purple: { mn: "Нил ягаан", en: "Purple", hex: "#8e24aa" },
  white: { mn: "Цагаан", en: "White", hex: "#eeeeee" },
  multi: {
    mn: "Холимог",
    en: "Mixed",
    hex: "conic-gradient(#e53935, #fb8c00, #fdd835, #43a047, #1e88e5, #8e24aa, #e53935)",
  },
};

var DB = {
  read: function (key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key));
      return v === null || v === undefined ? fallback : v;
    } catch (e) {
      return fallback;
    }
  },
  write: function (key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
};

/* ---------- JWT Session удирдлага ---------- */
var Session = {
  token: function () {
    return localStorage.getItem("fs_token");
  },
  user: function () {
    return DB.read("fs_user", null);
  },
  customer: function () {
    var u = this.user();
    return u && u.role === "user" ? u : null;
  },
  admin: function () {
    var u = this.user();
    return u && u.role === "admin" ? u : null;
  },
  save: function (token, user) {
    localStorage.setItem("fs_token", token);
    DB.write("fs_user", user);
  },
  clear: function () {
    localStorage.removeItem("fs_token");
    localStorage.removeItem("fs_user");
  },
  clearCustomer: function () {
    this.clear();
  },
  clearAdmin: function () {
    this.clear();
  },
};

/* ---------- Ерөнхий API хүсэлт илгээгч ---------- */
async function api(path, options) {
  options = options || {};
  var headers = Object.assign(
    { "Content-Type": "application/json" },
    options.headers || {},
  );
  var token = Session.token();
  if (token) headers["Authorization"] = "Bearer " + token;

  var res = await fetch(
    API_BASE + path,
    Object.assign({}, options, { headers: headers }),
  );
  var data = {};
  try {
    data = await res.json();
  } catch (e) {}

  if (!res.ok) {
    if (res.status === 401 && token) Session.clear();
    throw new Error(
      data.error || "Серверийн алдаа гарлаа (" + res.status + ")",
    );
  }
  return data;
}

/* ---------- Backend API Холболтууд ---------- */
var Auth = {
  login: function (username, password) {
    return api("/login", {
      method: "POST",
      body: JSON.stringify({ username: username, password: password }),
    });
  },
  register: function (payload) {
    return api("/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  me: function () {
    return api("/me");
  },
  updateMe: function (phone, address) {
    return api("/me", {
      method: "PUT",
      body: JSON.stringify({ phone: phone, address: address }),
    });
  },
};

var Categories = {
  all: function () {
    return api("/categories");
  },
  add: function (data) {
    return api("/categories", {
      method: "POST",
      body: JSON.stringify({ name: data.name }),
    });
  },
  update: function (id, data) {
    return api("/categories/" + id, {
      method: "PUT",
      body: JSON.stringify({ name: data.name }),
    });
  },
  remove: function (id) {
    return api("/categories/" + id, { method: "DELETE" });
  },
};

var Products = {
  _cache: [],
  all: async function (query) {
    var rows = await api("/products" + (query || ""));
    this._cache = rows;
    return rows;
  },
  find: function (id) {
    return (
      this._cache.filter(function (x) {
        return x.id == id;
      })[0] || null
    );
  },
  getOne: function (id) {
    return api("/products/" + id);
  },
  add: function (data) {
    return api("/products", { method: "POST", body: JSON.stringify(data) });
  },
  update: function (id, data) {
    return api("/products/" + id, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
  remove: function (id) {
    return api("/products/" + id, { method: "DELETE" });
  },
};

var Users = {
  all: function (q) {
    return api("/customers" + (q ? "?q=" + encodeURIComponent(q) : ""));
  },
  update: function (id, changes) {
    return api("/customers/" + id, {
      method: "PUT",
      body: JSON.stringify({
        customer_type: changes.customer_type || changes.type,
      }),
    });
  },
  remove: function (id) {
    return api("/customers/" + id, { method: "DELETE" });
  },
};

var Stats = {
  get: function () {
    return api("/stats");
  },
};

var Upload = {
  image: function (data_url) {
    return api("/upload", {
      method: "POST",
      body: JSON.stringify({ data_url: data_url }),
    });
  },
};

/* ---------- Сагс (LocalStorage дээр) ---------- */
var Cart = {
  raw: function () {
    return DB.read("fs_cart", []);
  },
  items: function () {
    var out = [];
    this.raw().forEach(function (c) {
      var p = c.product || Products.find(c.productId);
      if (!p) return;
      var qty = Math.min(c.qty, p.stock || 99);
      if (qty > 0) out.push({ product: p, qty: qty });
    });
    return out;
  },
  add: function (productId) {
    var p = Products.find(productId);
    if (!p || !p.active || p.stock < 1) return false;
    var cart = this.raw();
    var line = cart.filter(function (c) {
      return c.productId == productId;
    })[0];
    if (line) {
      if (line.qty >= p.stock) return false;
      line.qty++;
      line.product = p;
    } else {
      cart.push({ productId: p.id, qty: 1, product: p });
    }
    DB.write("fs_cart", cart);
    return true;
  },
  setQty: function (productId, qty) {
    var cart = this.raw();
    var existing = cart.filter(function (c) {
      return c.productId == productId;
    })[0];
    var p = (existing && existing.product) || Products.find(productId);
    var max = p ? p.stock : 99;
    var nextCart = cart.filter(function (c) {
      return c.productId != productId;
    });
    if (qty > 0) {
      nextCart.push({
        productId: Number(productId),
        qty: Math.min(qty, max),
        product: p,
      });
    }
    DB.write("fs_cart", nextCart);
  },
  clear: function () {
    DB.write("fs_cart", []);
  },
  count: function () {
    return this.items().reduce(function (s, i) {
      return s + i.qty;
    }, 0);
  },
  total: function () {
    return this.items().reduce(function (s, i) {
      return s + i.qty * i.product.price;
    }, 0);
  },
};

/* ---------- Формат ба Туслах функцүүд ---------- */
function orderNumber(order) {
  return "#" + (1000 + Number(order.id));
}
function money(n) {
  return Number(n).toLocaleString("en-US") + "₮";
}
function fmtDate(iso) {
  if (!iso) return "-";
  var d = new Date(iso);
  function p(n) {
    return String(n).padStart(2, "0");
  }
  return (
    d.getFullYear() +
    "-" +
    p(d.getMonth() + 1) +
    "-" +
    p(d.getDate()) +
    " " +
    p(d.getHours()) +
    ":" +
    p(d.getMinutes())
  );
}
function esc(text) {
  return String(text === undefined || text === null ? "" : text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function imgUrl(path, base) {
  if (!path) return placeholder();
  if (/^(data:|https?:|\/)/.test(path)) return path;
  return (base || "") + path;
}
function placeholder() {
  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0fa"/><stop offset="1" stop-color="#ffbbed"/></linearGradient></defs>' +
    '<rect width="400" height="400" fill="url(#g)"/>' +
    '<path d="M200 230 C200 290 195 330 190 380" stroke="#7cb342" stroke-width="7" fill="none"/>' +
    '<ellipse cx="170" cy="310" rx="30" ry="12" fill="#9ccc65" transform="rotate(-30 170 310)"/>' +
    '<g fill="#fff" stroke="#e91e63" stroke-width="3" opacity=".95">' +
    '<circle cx="200" cy="150" r="42"/><circle cx="245" cy="182" r="42"/><circle cx="228" cy="232" r="42"/>' +
    '<circle cx="172" cy="232" r="42"/><circle cx="155" cy="182" r="42"/></g>' +
    '<circle cx="200" cy="198" r="30" fill="#e91e63"/></svg>';
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}
/* ---------- Захиалга (Backend API-тай холбогдсон) ---------- */
var Orders = {
  all: function (query) {
    return api("/orders" + (query || ""));
  },
  getAll: function (query) {
    return api("/orders" + (query || ""));
  },
  find: function (id) {
    return api("/orders/" + id);
  },
  create: function (orderData) {
    return api("/orders", {
      method: "POST",
      body: JSON.stringify(orderData),
    });
  },
  add: function (orderData) {
    return api("/orders", {
      method: "POST",
      body: JSON.stringify(orderData),
    });
  },
  update: function (id, data) {
    return api("/orders/" + id, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },
  remove: function (id) {
    return api("/orders/" + id, { method: "DELETE" });
  },
};
window.Orders = Orders;
