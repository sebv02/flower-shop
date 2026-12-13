/* cart.js - Cart page: change quantities, then place the order via REST API */

var TRASH =
  '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';

/* Нэвтэрсэн хэрэглэгчийг Session (fs_user / fs_token)-оос унших */
function getLoggedInUser() {
  if (typeof Session !== "undefined") {
    if (typeof Session.user === "function" && Session.user())
      return Session.user();
    if (typeof Session.customer === "function" && Session.customer())
      return Session.customer();
  }
  try {
    var u = JSON.parse(
      localStorage.getItem("fs_user") || localStorage.getItem("user") || "null",
    );
    var token =
      localStorage.getItem("fs_token") || localStorage.getItem("token");
    if (u && token) return u;
  } catch (e) {}
  return null;
}

function getAuthToken() {
  if (
    typeof Session !== "undefined" &&
    typeof Session.token === "function" &&
    Session.token()
  ) {
    return Session.token();
  }
  return (
    localStorage.getItem("fs_token") || localStorage.getItem("token") || ""
  );
}

function renderCart() {
  var items = Cart.items();
  var panel = $("#cartPanel");
  var checkout = $("#checkoutPanel");

  if (!items.length) {
    panel.innerHTML =
      '<div class="empty-state"><div class="big">🌸</div><h3>Таны сагс хоосон байна</h3>' +
      '<p class="muted">Дэлгүүрээс цэцэг сонгоорой.</p><a class="btn" href="shop.html">Дэлгүүр үзэх</a></div>';
    checkout.hidden = true;
    if (typeof updateHeader === "function") updateHeader();
    return;
  }

  panel.innerHTML =
    items
      .map(function (i) {
        var p = i.product;
        return (
          '<div class="cart-item" data-id="' +
          p.id +
          '">' +
          '<img src="' +
          esc(imgUrl(p.image)) +
          '" alt="' +
          esc(p.name) +
          '">' +
          '<div class="cart-info"><h3>' +
          esc(p.name) +
          '</h3><span class="muted">' +
          money(p.price) +
          "</span></div>" +
          '<div class="qty"><button type="button" data-act="dec" aria-label="Цөөлөх">−</button><span>' +
          i.qty +
          '</span><button type="button" data-act="inc" aria-label="Нэмэх">+</button></div>' +
          '<strong class="line-total">' +
          money(p.price * i.qty) +
          "</strong>" +
          '<button type="button" class="icon-btn" data-act="del" aria-label="Устгах">' +
          TRASH +
          "</button>" +
          "</div>"
        );
      })
      .join("") +
    '<div class="cart-total"><span>Нийт</span><strong>' +
    money(Cart.total()) +
    "</strong></div>";

  renderCheckout();
  if (typeof updateHeader === "function") updateHeader();
}

/* Хүргэлтийн мэдээллийн форм зурах */
function renderCheckout() {
  var checkout = $("#checkoutPanel");
  checkout.hidden = false;
  var user = getLoggedInUser();

  if (!user) {
    checkout.innerHTML =
      '<div class="notice"><p>Захиалга хийхийн тулд нэвтэрнэ үү.</p>' +
      '<a class="btn" href="login.html?next=cart.html">Нэвтрэх</a> ' +
      '<a class="btn btn-outline" href="login.html?next=cart.html#register">Бүртгүүлэх</a></div>';
    return;
  }

  var tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  var defaultName = user.username || user.name || "";
  checkout.innerHTML =
    "<h3>Хүргэлтийн мэдээлэл</h3>" +
    '<form id="orderForm">' +
    '<div class="field-row">' +
    '<div class="field"><label for="receiverName">Хүлээн авагчийн нэр</label><input id="receiverName" type="text" required value="' +
    esc(defaultName) +
    '"></div>' +
    '<div class="field"><label for="phone">Утасны дугаар</label><input id="phone" type="tel" required value="' +
    esc(user.phone || "") +
    '"></div>' +
    "</div>" +
    '<div class="field-row">' +
    '<div class="field"><label for="date">Хүргэх өдөр</label><input id="date" type="date" required min="' +
    tomorrow +
    '" value="' +
    tomorrow +
    '"></div>' +
    '<div class="field"><label for="note">Нэмэлт тайлбар (заавал биш)</label><input id="note" type="text"></div>' +
    "</div>" +
    '<div class="field"><label for="address">Хаяг</label><textarea id="address" rows="2" required>' +
    esc(user.address || "") +
    "</textarea></div>" +
    '<button class="btn buy-btn" type="submit">Худалдаж авах</button>' +
    "</form>";
}

/* + / - / устгах товчлуурууд */
$("#cartPanel").addEventListener("click", function (e) {
  var button = e.target.closest("[data-act]");
  if (!button) return;
  var id = button.closest(".cart-item").dataset.id;
  var line = Cart.items().filter(function (i) {
    return i.product.id == id;
  })[0];
  if (!line) return;

  if (button.dataset.act === "inc") {
    if (line.qty >= line.product.stock) toast("Үлдэгдэл хүрэлцэхгүй байна");
    else Cart.setQty(id, line.qty + 1);
  }
  if (button.dataset.act === "dec") Cart.setQty(id, line.qty - 1);
  if (button.dataset.act === "del") Cart.setQty(id, 0);
  renderCart();
});

/* Захиалгыг POST /api/orders руу илгээх */
$("#checkoutPanel").addEventListener("submit", async function (e) {
  e.preventDefault();
  var user = getLoggedInUser();
  var token = getAuthToken();

  if (!user || !token) {
    location.href = "login.html?next=cart.html";
    return;
  }

  var items = Cart.items();
  if (!items.length) return;

  var btn = $(".buy-btn", e.target);
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Илгээж байна...";
  }

  var payload = {
    user_id: user.id,
    receiver_name: $("#receiverName").value.trim(),
    phone: $("#phone").value.trim(),
    address: $("#address").value.trim(),
    delivery_date: $("#date").value,
    note: $("#note").value.trim(),
    total: Cart.total(),
    items: items.map(function (i) {
      return {
        product_id: i.product.id,
        product_name: i.product.name,
        product_image: i.product.image,
        price: i.product.price,
        quantity: i.qty,
      };
    }),
  };

  try {
    var data;
    if (typeof Orders !== "undefined" && typeof Orders.create === "function") {
      data = await Orders.create(payload);
    } else {
      var apiBase = typeof API_BASE !== "undefined" ? API_BASE : "/api";
      var res = await fetch(apiBase + "/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify(payload),
      });
      data = await res.json().catch(function () {
        return {};
      });
      if (!res.ok)
        throw new Error(
          data.error || data.message || "Захиалга үүсгэхэд алдаа гарлаа",
        );
    }

    /* Сагсыг хоослох */
    if (typeof Cart.clear === "function") {
      Cart.clear();
    } else {
      items.forEach(function (i) {
        Cart.setQty(i.product.id, 0);
      });
    }

    var orderId = data.id || (data.order && data.order.id) || "";
    var orderCode =
      typeof orderNumber === "function" && orderId ?
        orderNumber({ id: orderId })
      : "#" + orderId;

    $("#cartView").hidden = true;
    $("#successView").hidden = false;
    $("#successText").textContent =
      "Таны захиалга " +
      orderCode +
      " (" +
      money(payload.total) +
      ") амжилттай хүлээн авагдлаа.";
    if (typeof updateHeader === "function") updateHeader();
    window.scrollTo(0, 0);
  } catch (err) {
    toast(err.message);
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Худалдаж авах";
    }
  }
});

renderCart();
