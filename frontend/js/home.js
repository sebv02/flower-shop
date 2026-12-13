/* js/home.js - Нэг API алдаа заасан ч бусад хэсэг нь хэвийн ажиллах хувилбар */

async function loadHome() {
  var products = [];
  var categories = [];

  try {
    products = await Products.all();
  } catch (err) {
    console.error("Products алдаа:", err);
    $("#newProducts").innerHTML =
      '<p class="muted">Бүтээгдэхүүн ачаалж чадсангүй: ' +
      esc(err.message) +
      "</p>";
  }

  try {
    categories = await Categories.all();
  } catch (err) {
    console.error("Categories алдаа:", err);
  }

  // 1. Өнгөөр сонгох
  if ($("#colorTiles")) {
    $("#colorTiles").innerHTML =
      Object.keys(COLORS)
        .map(function (key) {
          var group = products.filter(function (p) {
            return p.color === key;
          });
          if (!group.length) return "";
          var c = COLORS[key];
          var tint = /^#/.test(c.hex) ? c.hex + "e6" : "rgba(60,20,50,0.8)";
          return (
            '<a class="color-tile reveal" href="shop.html?color=' +
            key +
            '" style="background-image:url(\'' +
            esc(imgUrl(group[0].image)) +
            "');--tint:" +
            tint +
            '">' +
            '<strong><span class="dot" style="background:' +
            c.hex +
            '"></span>' +
            c.mn +
            "</strong>" +
            "<small>" +
            group.length +
            " бүтээгдэхүүн</small></a>"
          );
        })
        .join("") || '<p class="muted">Бүтээгдэхүүн алга.</p>';
  }

  // 2. Ангилал
  if ($("#categoryList")) {
    $("#categoryList").innerHTML =
      categories
        .map(function (c) {
          var inCat = products.filter(function (p) {
            return p.category_id == c.id;
          });
          var image = inCat[0] ? inCat[0].image : "";
          return (
            '<div class="product reveal">' +
            "<h3>" +
            esc(c.name) +
            "</h3>" +
            '<p><a href="shop.html?cat=' +
            c.id +
            '"><img src="' +
            esc(imgUrl(image)) +
            '" alt="' +
            esc(c.name) +
            '"></a></p>' +
            '<p class="count">' +
            (c.product_count || inCat.length) +
            " бүтээгдэхүүн</p>" +
            "</div>"
          );
        })
        .join("") || '<p class="muted">Ангилал алга.</p>';
  }

  // 3. Шинэ бүтээгдэхүүн
  if ($("#newProducts")) {
    $("#newProducts").innerHTML =
      products.slice(0, 4).map(productCard).join("") ||
      '<p class="muted">Бүтээгдэхүүн алга.</p>';
  }

  if (typeof startReveal === "function") startReveal();
}

loadHome();
