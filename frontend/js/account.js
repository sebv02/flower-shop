/* account.js - "My account": customer info and order status via API */

var user = Session.user();
if (!user || !Session.token()) location.href = "login.html?next=account.html";

async function renderAccount() {
  user = Session.user();
  if (!user) {
    Session.clear();
    location.href = "login.html";
    return;
  }

  $("#accName").textContent = user.username;
  $("#accType").textContent =
    user.customer_type === "loyal" || user.type === "frequent" ?
      "Байнгын хэрэглэгч"
    : "Энгийн хэрэглэгч";

  var orders = [];
  try {
    orders = await Orders.all();
  } catch (err) {
    $("#orderList").innerHTML =
      '<div class="panel empty-state"><p class="muted">Захиалга татахад алдаа гарлаа: ' +
      esc(err.message) +
      "</p></div>";
    return;
  }

  if (!orders.length) {
    $("#orderList").innerHTML =
      '<div class="panel empty-state"><div class="big">🌷</div><h3>Захиалга одоогоор алга</h3>' +
      '<a class="btn" href="shop.html">Дэлгүүр үзэх</a></div>';
    return;
  }

  $("#orderList").innerHTML = orders
    .map(function (o) {
      var st = o.status === "pending" ? "packing" : o.status;
      var cancelled = st === "cancelled";
      var at = STATUS_STEPS.indexOf(st);
      var statusLabel = STATUS[st] ? STATUS[st].mn : st;

      var steps = STATUS_STEPS.map(function (s, i) {
        var cls =
          i < at ? "done"
          : i === at ? "done current"
          : "";
        return '<li class="' + cls + '">' + STATUS[s].mn + "</li>";
      }).join("");

      var items = o.items || [];
      var thumbs = items
        .slice(0, 4)
        .map(function (it) {
          var img = it.product_image || it.image;
          var nm = it.product_name || it.name;
          return '<img src="' + esc(imgUrl(img)) + '" alt="' + esc(nm) + '">';
        })
        .join("");

      var names = items
        .map(function (it) {
          var nm = it.product_name || it.name;
          var q = it.quantity || it.qty;
          return esc(nm) + " × " + q;
        })
        .join(", ");

      return (
        '<article class="panel">' +
        '<div class="order-head"><div><strong>Захиалга ' +
        orderNumber(o) +
        "</strong> " +
        '<span class="muted">' +
        fmtDate(o.created_at || o.createdAt) +
        "</span></div>" +
        '<span class="badge ' +
        st +
        '">' +
        statusLabel +
        "</span></div>" +
        '<div class="order-body"><div class="thumbs">' +
        thumbs +
        "</div>" +
        '<div class="order-info"><p>' +
        names +
        "</p>" +
        '<p class="muted">Хүргэх өдөр: ' +
        esc(o.delivery_date || o.deliveryDate) +
        "</p>" +
        '<p class="muted">Хаяг: ' +
        esc(o.address) +
        "</p>" +
        '<p><strong>Нийт: <span style="color:var(--accent)">' +
        money(o.total) +
        "</span></strong></p></div></div>" +
        (cancelled ?
          '<p class="cancelled-note">Энэ захиалга цуцлагдсан.</p>'
        : '<ol class="steps">' + steps + "</ol>") +
        (st === "packing" ?
          '<button class="btn btn-outline btn-small" data-cancel="' +
          o.id +
          '" type="button">Захиалга цуцлах</button>'
        : "") +
        "</article>"
      );
    })
    .join("");
}

$("#orderList").addEventListener("click", async function (e) {
  var button = e.target.closest("[data-cancel]");
  if (!button) return;
  if (confirm("Энэ захиалгыг цуцлах уу?")) {
    try {
      await Orders.update(button.dataset.cancel, { status: "cancelled" });
      renderAccount();
    } catch (err) {
      alert(err.message);
    }
  }
});

$("#logoutBtn").addEventListener("click", function () {
  Session.clear();
  location.href = "index.html";
});

if (user) renderAccount();
