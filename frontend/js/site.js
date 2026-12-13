function updateHeader() {
  var user = typeof Session !== "undefined" ? Session.user() : null;
  var count = typeof Cart !== "undefined" ? Cart.count() : 0;
  var total = typeof Cart !== "undefined" ? Cart.total() : 0;

  /* Сагсны тоо болон нийт дүнг шинэчлэх */
  $$(".cart-count, #cartCount").forEach(function (el) {
    el.textContent = count;
  });
  $$(".cart-total-header, #cartTotal").forEach(function (el) {
    el.textContent = money(total);
  });

  /* Дээд талын 2 холбоосыг дарааллаар нь ялгаж шинэчлэх */
  var authLinks = $$(
    'a[href="login.html"], a[href="./login.html"], a[href="account.html"], a[href="admin/index.html"], #loginLink',
  );

  authLinks.forEach(function (link, index) {
    if (user) {
      link.href = user.role === "admin" ? "admin/index.html" : "account.html";
      if (index === 0) {
        /* 1. Баруун дээд талын (сагсны хажуугийн) товч: хэрэглэгчийн нэрээр */
        link.textContent = user.username;
      } else {
        /* 2. Ягаан цэсэн доторх холбоос: "Миний бүртгэл" гэж харагдана */
        link.textContent =
          user.role === "admin" ? "Админ самбар" : "Миний бүртгэл";
      }
    } else {
      link.textContent = "Нэвтрэх";
      link.href = "login.html";
    }
  });
}

function productCard(p) {
  var color = COLORS[p.color];
  var soldOut = p.stock < 1;
  return (
    '<div class="shop-card reveal">' +
    '<div class="image-container" data-view="' +
    p.id +
    '" title="Дэлгэрэнгүй">' +
    '<img src="' +
    esc(imgUrl(p.image)) +
    '" alt="' +
    esc(p.name) +
    '" loading="lazy">' +
    (color ?
      '<span class="color-chip"><i style="background:' +
      color.hex +
      '"></i>' +
      color.mn +
      "</span>"
    : "") +
    (soldOut ? '<span class="sold-out">Дууссан</span>' : "") +
    '<div class="caption">' +
    esc(p.name) +
    "</div>" +
    "</div>" +
    '<div class="shop-card-foot">' +
    '<div><h4 class="card-name">' +
    esc(p.name) +
    "</h4>" +
    '<p class="card-desc">' +
    esc(p.description || "") +
    "</p>" +
    '<span class="price">' +
    money(p.price) +
    "</span>" +
    (p.category_name ?
      '<small class="muted">' + esc(p.category_name) + "</small>"
    : "") +
    "</div>" +
    '<button class="btn btn-small" data-add="' +
    p.id +
    '"' +
    (soldOut ? " disabled" : "") +
    ">" +
    (soldOut ? "Дууссан" : "Сагсанд нэмэх") +
    "</button>" +
    "</div></div>"
  );
}

async function openQuickView(id) {
  var p = Products.find(id);
  if (!p) {
    try {
      p = await Products.getOne(id);
    } catch (e) {
      return;
    }
  }
  var dialog = document.createElement("dialog");
  dialog.className = "modal";
  var color = COLORS[p.color];
  dialog.innerHTML =
    '<button class="modal-close" aria-label="Хаах">&times;</button>' +
    '<div class="quick">' +
    '<img src="' +
    esc(imgUrl(p.image)) +
    '" alt="' +
    esc(p.name) +
    '">' +
    '<div class="quick-info">' +
    "<h3>" +
    esc(p.name) +
    "</h3>" +
    '<p class="price big">' +
    money(p.price) +
    "</p>" +
    "<p>" +
    esc(p.description || "") +
    "</p>" +
    (color ?
      '<p class="muted"><span class="dot" style="background:' +
      color.hex +
      '"></span> ' +
      color.mn +
      "</p>"
    : "") +
    '<p class="muted">' +
    (p.stock > 0 ? "Үлдэгдэл: " + p.stock + " ширхэг" : "Дууссан") +
    "</p>" +
    '<button class="btn" data-add="' +
    p.id +
    '"' +
    (p.stock < 1 ? " disabled" : "") +
    ">Сагсанд нэмэх</button>" +
    "</div>" +
    "</div>";
  document.body.appendChild(dialog);
  dialog.addEventListener("close", function () {
    dialog.remove();
  });
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog || e.target.classList.contains("modal-close"))
      dialog.close();
  });
  dialog.showModal();
}

/* Бүх хуудас дээр "Сагсанд нэмэх" болон зураг дээр дарж дэлгэрэнгүй үзэх үйлдэл */
document.addEventListener("click", async function (e) {
  var addBtn = e.target.closest("[data-add]");
  if (addBtn) {
    var id = addBtn.dataset.add;
    if (!Products.find(id)) {
      try {
        var one = await Products.getOne(id);
        if (one) Products._cache.push(one);
      } catch (err) {}
    }
    if (Cart.add(id)) {
      updateHeader();
      var old = addBtn.textContent;
      addBtn.textContent = "Нэмэгдлээ ✓";
      setTimeout(function () {
        addBtn.textContent = old;
      }, 1000);
    } else {
      alert("Үлдэгдэл хүрэлцэхгүй байна.");
    }
    return;
  }

  var viewBox = e.target.closest("[data-view]");
  if (viewBox) {
    openQuickView(viewBox.dataset.view);
  }
});

document.addEventListener("DOMContentLoaded", updateHeader);
if (document.readyState !== "loading") updateHeader();
