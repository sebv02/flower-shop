/* js/shop.js - Backend API-аар хайх, шүүх, эрэмбэлэх */

var allProducts = [];
var categories = [];
var filter = { cats: [], color: "", search: "", sort: "color", min: 0, max: 0 };
var lowest = 0;
var highest = 200000;

var params = new URLSearchParams(location.search);
if (params.get("cat")) filter.cats.push(Number(params.get("cat")));
if (COLORS[params.get("color")]) filter.color = params.get("color");

var viewMode = "grid";
try {
  viewMode = localStorage.getItem("fs_view") || "grid";
} catch (e) {}

function buildColorBar() {
  var html =
    '<button type="button" class="color-pill' +
    (filter.color === "" ? " on" : "") +
    '" data-color="">Бүгд <small>' +
    allProducts.length +
    "</small></button>";
  Object.keys(COLORS).forEach(function (key) {
    var count = allProducts.filter(function (p) {
      return p.color === key;
    }).length;
    if (!count) return;
    html +=
      '<button type="button" class="color-pill' +
      (filter.color === key ? " on" : "") +
      '" data-color="' +
      key +
      '">' +
      '<span class="dot" style="background:' +
      COLORS[key].hex +
      '"></span>' +
      COLORS[key].mn +
      " <small>" +
      count +
      "</small></button>";
  });
  $("#colorBar").innerHTML = html;
}

function buildFilters() {
  $("#categoryFilter").innerHTML = categories
    .map(function (c) {
      return (
        '<label class="check"><input type="checkbox" value="' +
        c.id +
        '"' +
        (filter.cats.indexOf(c.id) > -1 ? " checked" : "") +
        "> " +
        esc(c.name) +
        "<small>" +
        c.product_count +
        "</small></label>"
      );
    })
    .join("");

  ["minRange", "maxRange"].forEach(function (id) {
    var input = $("#" + id);
    input.min = lowest;
    input.max = highest;
    input.step = 1000;
  });
  $("#minRange").value = filter.min;
  $("#maxRange").value = filter.max;
  updateRangeLabels();
}

function updateRangeLabels() {
  $("#minLabel").textContent = money(filter.min);
  $("#maxLabel").textContent = money(filter.max);
  var span = highest - lowest || 1;
  $("#rangeFill").style.left = ((filter.min - lowest) / span) * 100 + "%";
  $("#rangeFill").style.right = 100 - ((filter.max - lowest) / span) * 100 + "%";
}

async function render() {
  var box = $("#productList");
  box.innerHTML = '<div class="empty">Ачаалж байна...</div>';
  box.className = "view-" + viewMode;
  $$("#viewToggle button").forEach(function (b) {
    b.classList.toggle("on", b.dataset.viewMode === viewMode);
  });

  try {
    var q = new URLSearchParams();
    if (filter.color) q.set("color", filter.color);
    if (filter.search) q.set("q", filter.search);
    if (filter.sort) q.set("sort", filter.sort);
    if (filter.min > lowest) q.set("min", filter.min);
    if (filter.max < highest) q.set("max", filter.max);
    if (filter.cats.length === 1) q.set("category", filter.cats[0]);

    var list = await Products.all("?" + q.toString());

    if (filter.cats.length > 1) {
      list = list.filter(function (p) {
        return filter.cats.indexOf(p.category_id) > -1;
      });
    }

    $("#resultCount").textContent = list.length + " бүтээгдэхүүн";

    if (!list.length) {
      box.innerHTML = '<div class="empty">Тохирох бүтээгдэхүүн олдсонгүй.</div>';
      return;
    }

    if (filter.sort === "color") {
      box.innerHTML = Object.keys(COLORS)
        .map(function (key) {
          var group = list.filter(function (p) {
            return p.color === key;
          });
          if (!group.length) return "";
          return (
            '<section class="color-group">' +
            '<h3 class="group-title"><span class="dot" style="background:' +
            COLORS[key].hex +
            '"></span>' +
            COLORS[key].mn +
            " <small>" +
            group.length +
            "</small></h3>" +
            '<div class="product-grid">' +
            group.map(productCard).join("") +
            "</div></section>"
          );
        })
        .join("");
    } else {
      box.innerHTML =
        '<div class="product-grid">' + list.map(productCard).join("") + "</div>";
    }
    startReveal();
  } catch (err) {
    box.innerHTML = '<div class="empty">Алдаа гарлаа: ' + esc(err.message) + "</div>";
  }
}

$("#colorBar").addEventListener("click", function (e) {
  var pill = e.target.closest(".color-pill");
  if (!pill) return;
  filter.color = pill.dataset.color;
  buildColorBar();
  render();
});
$("#categoryFilter").addEventListener("change", function () {
  filter.cats = $$("#categoryFilter input:checked").map(function (i) {
    return Number(i.value);
  });
  render();
});
$("#minRange").addEventListener("input", function () {
  filter.min = Math.min(Number(this.value), filter.max - 1000);
  this.value = filter.min;
  updateRangeLabels();
  render();
});
$("#maxRange").addEventListener("input", function () {
  filter.max = Math.max(Number(this.value), filter.min + 1000);
  this.value = filter.max;
  updateRangeLabels();
  render();
});
$("#search").addEventListener("input", function () {
  filter.search = this.value.trim();
  render();
});
$("#sort").addEventListener("change", function () {
  filter.sort = this.value;
  render();
});
$("#viewToggle").addEventListener("click", function (e) {
  var button = e.target.closest("button");
  if (!button) return;
  viewMode = button.dataset.viewMode;
  try {
    localStorage.setItem("fs_view", viewMode);
  } catch (err) {}
  render();
});
$("#clearFilters").addEventListener("click", function () {
  filter = {
    cats: [],
    color: "",
    search: "",
    sort: filter.sort,
    min: lowest,
    max: highest,
  };
  $("#search").value = "";
  buildColorBar();
  buildFilters();
  render();
});

async function initShop() {
  try {
    var results = await Promise.all([Products.all(), Categories.all()]);
    allProducts = results[0];
    categories = results[1];

    var prices = allProducts.map(function (p) {
      return p.price;
    });
    lowest = prices.length
      ? Math.floor(Math.min.apply(null, prices) / 1000) * 1000
      : 0;
    highest = prices.length
      ? Math.ceil(Math.max.apply(null, prices) / 1000) * 1000
      : 200000;
    if (highest === lowest) highest = lowest + 1000;
    filter.min = lowest;
    filter.max = highest;

    buildColorBar();
    buildFilters();
    render();
  } catch (err) {
    $("#productList").innerHTML =
      '<div class="empty">Сервертэй холбогдож чадсангүй: ' + esc(err.message) + "</div>";
  }
}

initShop();
if (window.innerWidth <= 900) $("#filterBox").removeAttribute("open");