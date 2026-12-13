/* admin/orders.js - Админ Захиалга: REST API-аас захиалга харах, статус солих, устгах */

var statusFilter = "";
var search = "";
var orderList = [];

async function renderOrders() {
  $("#page").innerHTML = '<div class="empty">Ачаалж байна...</div>';
  try {
    orderList = await Orders.all();
  } catch (err) {
    $("#page").innerHTML =
      '<div class="empty">Захиалга татахад алдаа гарлаа: ' +
      esc(err.message) +
      "</div>";
    return;
  }

  var list = orderList
    .filter(function (o) {
      if (statusFilter && o.status !== statusFilter) return false;
      var name = o.receiver_name || o.customer_name || o.customerName || "";
      return (
        (orderNumber(o) + " " + name + " " + (o.phone || ""))
          .toLowerCase()
          .indexOf(search) > -1
      );
    })
    .sort(function (a, b) {
      return b.id - a.id;
    });

  var rows = list
    .map(function (o) {
      var items = o.items || [];
      var qty = items.reduce(function (s, i) {
        return s + (i.quantity || i.qty || 0);
      }, 0);
      var name = o.receiver_name || o.customer_name || o.customerName || "-";
      var options = Object.keys(STATUS)
        .map(function (s) {
          return (
            '<option value="' +
            s +
            '"' +
            (o.status === s ? " selected" : "") +
            ">" +
            STATUS[s].mn +
            "</option>"
          );
        })
        .join("");

      return (
        '<tr data-id="' +
        o.id +
        '">' +
        "<td><b>" +
        orderNumber(o) +
        "</b></td>" +
        "<td>" +
        esc(name) +
        '<br><small class="muted">' +
        esc(o.phone || "") +
        "</small></td>" +
        "<td>" +
        fmtDate(o.created_at || o.createdAt) +
        "</td>" +
        "<td>" +
        qty +
        " ширхэг</td>" +
        "<td>" +
        money(o.total) +
        "</td>" +
        '<td><select data-act="status">' +
        options +
        "</select></td>" +
        '<td class="actions"><button class="btn btn-sm btn-ghost" data-act="view">Харах</button>' +
        '<button class="btn btn-sm btn-danger" data-act="delete">Устгах</button></td></tr>'
      );
    })
    .join("");

  $("#page").innerHTML =
    '<div class="toolbar"><div class="filters">' +
    '<input type="search" id="search" placeholder="Захиалга эсвэл хэрэглэгч хайх..." value="' +
    esc(search) +
    '">' +
    '<select id="statusFilter"><option value="">Бүх статус</option>' +
    Object.keys(STATUS)
      .map(function (s) {
        return (
          '<option value="' +
          s +
          '"' +
          (statusFilter === s ? " selected" : "") +
          ">" +
          STATUS[s].mn +
          "</option>"
        );
      })
      .join("") +
    '</select></div><span class="muted">' +
    list.length +
    " захиалга</span></div>" +
    '<div class="card table-wrap">' +
    (list.length ?
      "<table><thead><tr><th>Захиалга</th><th>Хэрэглэгч</th><th>Огноо</th><th>Бараа</th><th>Нийт</th><th>Статус</th><th></th></tr></thead><tbody>" +
      rows +
      "</tbody></table>"
    : '<div class="empty">Захиалга олдсонгүй.</div>') +
    "</div>";

  $("#search").addEventListener("input", function () {
    search = this.value.toLowerCase();
    var pos = this.selectionStart;
    renderOrders().then(function () {
      var again = $("#search");
      if (again) {
        again.focus();
        again.setSelectionRange(pos, pos);
      }
    });
  });
  $("#statusFilter").addEventListener("change", function () {
    statusFilter = this.value;
    renderOrders();
  });
}

/* Статус солих */
$("#page").addEventListener("change", async function (e) {
  if (e.target.dataset.act !== "status") return;
  var id = e.target.closest("tr").dataset.id;
  try {
    await Orders.update(id, { status: e.target.value });
    await renderOrders();
    if (typeof buildLayout === "function") buildLayout();
    toast("Статус шинэчлэгдлээ");
  } catch (err) {
    toast(err.message);
  }
});

$("#page").addEventListener("click", async function (e) {
  var button = e.target.closest("button[data-act]");
  if (!button) return;
  var id = button.closest("tr").dataset.id;
  var order = orderList.filter(function (o) {
    return o.id == id;
  })[0];
  if (!order) return;

  if (button.dataset.act === "view") showOrder(order);
  if (
    button.dataset.act === "delete" &&
    confirm(orderNumber(order) + " захиалгыг устгах уу?")
  ) {
    try {
      await Orders.remove(id);
      await renderOrders();
      if (typeof buildLayout === "function") buildLayout();
      toast("Захиалга устгагдлаа");
    } catch (err) {
      alert(err.message);
    }
  }
});

function showOrder(o) {
  var name = o.receiver_name || o.customer_name || o.customerName || "-";
  var items = o.items || [];
  var lines = items
    .map(function (i) {
      var img = i.product_image || i.image;
      var nm = i.product_name || i.name;
      var q = i.quantity || i.qty || 1;
      return (
        '<tr><td><div class="cell-product"><img class="thumb" src="' +
        esc(adminImg(img)) +
        '" alt="">' +
        esc(nm) +
        "</div></td>" +
        "<td>" +
        q +
        " × " +
        money(i.price) +
        "</td><td>" +
        money(q * i.price) +
        "</td></tr>"
      );
    })
    .join("");

  openDialog(
    "Захиалга " + orderNumber(o),
    '<div class="detail"><dl>' +
      "<dt>Статус</dt><dd>" +
      statusBadge(o.status) +
      "</dd>" +
      "<dt>Захиалсан</dt><dd>" +
      fmtDate(o.created_at || o.createdAt) +
      "</dd>" +
      "<dt>Хүлээн авагч</dt><dd>" +
      esc(name) +
      "</dd>" +
      "<dt>Утас</dt><dd>" +
      esc(o.phone || "-") +
      "</dd>" +
      "<dt>Хаяг</dt><dd>" +
      esc(o.address || "-") +
      "</dd>" +
      "<dt>Хүргэх өдөр</dt><dd>" +
      esc(o.delivery_date || o.deliveryDate || "-") +
      "</dd>" +
      (o.note ? "<dt>Тайлбар</dt><dd>" + esc(o.note) + "</dd>" : "") +
      "</dl><table><tbody>" +
      lines +
      "</tbody></table>" +
      '<p style="text-align:right;font-size:1.2rem;margin:14px 0 0">Нийт: <b style="color:var(--accent)">' +
      money(o.total) +
      "</b></p></div>",
    null,
  );
}

renderOrders();
