function stat(icon, label, value) {
  return (
    '<div class="card stat"><div class="icon">' +
    ICONS[icon] +
    "</div><div><small>" +
    label +
    "</small><strong>" +
    value +
    "</strong></div></div>"
  );
}

async function renderDashboard() {
  $("#page").innerHTML = '<div class="empty">Ачаалж байна...</div>';
  try {
    var data = await Stats.get();

    var top =
      Math.max.apply(
        null,
        data.sales.map(function (x) {
          return x.total;
        }),
      ) || 1;
    var bars = data.sales
      .map(function (x) {
        return (
          '<div class="bar"><b>' +
          (x.total ? Math.round(x.total / 1000) + "k" : "") +
          "</b>" +
          '<div class="col" style="height:' +
          Math.round((x.total / top) * 100) +
          '%"></div>' +
          x.day.slice(5) +
          "</div>"
        );
      })
      .join("");

    var totalOrders = data.orders || 1;
    var statusRows = data.by_status
      .map(function (s) {
        var pct = Math.round((s.total / totalOrders) * 100);
        var label = STATUS[s.status] ? STATUS[s.status].mn : s.status;
        return (
          '<div class="status-row"><span style="width:92px">' +
          label +
          "</span>" +
          '<div class="track"><i style="width:' +
          pct +
          '%"></i></div><b>' +
          s.total +
          "</b></div>"
        );
      })
      .join("");

    var recent = data.recent
      .map(function (o) {
        return (
          "<tr><td><b>" +
          orderNumber(o) +
          "</b></td><td>" +
          esc(o.customer_name) +
          "</td><td>" +
          fmtDate(o.created_at) +
          "</td><td>" +
          money(o.total) +
          "</td><td>" +
          statusBadge(o.status) +
          "</td></tr>"
        );
      })
      .join("");

    var low =
      data.low_stock
        .map(function (p) {
          return (
            '<div class="list-item"><span>' +
            esc(p.name) +
            '</span><span class="badge low">' +
            p.stock +
            " үлдсэн</span></div>"
          );
        })
        .join("") || '<p class="muted">Бүх бүтээгдэхүүний үлдэгдэл хангалттай.</p>';

    $("#page").innerHTML =
      '<div class="stats">' +
      stat("orders", "Орлого", money(data.revenue)) +
      stat("orders", "Нийт захиалга", data.orders) +
      stat("dashboard", "Нээлттэй захиалга", data.open_orders) +
      stat("products", "Бүтээгдэхүүн", data.products) +
      stat("customers", "Хэрэглэгчид", data.customers) +
      "</div>" +
      '<div class="grid-2">' +
      '<div class="card"><h3>Борлуулалт - Сүүлийн 7 хоног</h3><div class="bars">' +
      (bars || '<p class="muted">Борлуулалт алга</p>') +
      "</div></div>" +
      '<div class="card"><h3>Захиалгууд статусаар</h3>' +
      (statusRows || '<p class="muted">Захиалга алга</p>') +
      "</div>" +
      "</div>" +
      '<div class="grid-2">' +
      '<div class="card table-wrap"><h3 style="padding:22px 22px 0">Сүүлийн захиалгууд</h3>' +
      (recent
        ? "<table><thead><tr><th>Захиалга</th><th>Хэрэглэгч</th><th>Огноо</th><th>Нийт</th><th>Статус</th></tr></thead><tbody>" +
          recent +
          "</tbody></table>"
        : '<div class="empty">Захиалга одоогоор байхгүй.</div>') +
      "</div>" +
      '<div class="card"><h3>Цэцгийн үлдэгдэл</h3>' +
      low +
      '<p style="margin:18px 0 0"><a class="btn btn-sm btn-ghost" href="products.html">Бүтээгдэхүүн удирдах</a></p></div>' +
      "</div>";
  } catch (err) {
    $("#page").innerHTML = '<div class="empty">Алдаа: ' + esc(err.message) + "</div>";
  }
}

renderDashboard();