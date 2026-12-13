var search = "";
var userList = [];

async function renderCustomers() {
  try {
    userList = await Users.all(search);
    var rows = userList
      .map(function (u) {
        return (
          '<tr data-id="' +
          u.id +
          '">' +
          "<td><b>" +
          esc(u.username) +
          "</b></td>" +
          "<td>" +
          esc(u.phone || "-") +
          "</td>" +
          '<td><select data-act="type">' +
          '<option value="regular"' +
          (u.customer_type === "regular" ? " selected" : "") +
          ">Энгийн</option>" +
          '<option value="frequent"' +
          (u.customer_type === "frequent" ? " selected" : "") +
          ">Байнгын</option></select></td>" +
          "<td>" +
          (u.notify
            ? '<span class="badge on">Тийм</span>'
            : '<span class="badge off">Үгүй</span>') +
          "</td>" +
          "<td>" +
          u.orders_count +
          "</td>" +
          "<td>" +
          money(u.spent) +
          "</td>" +
          "<td>" +
          fmtDate(u.created_at).slice(0, 10) +
          "</td>" +
          '<td class="actions"><button class="btn btn-sm btn-danger" data-act="delete">Устгах</button></td></tr>'
        );
      })
      .join("");

    $("#page").innerHTML =
      '<div class="toolbar"><div class="filters"><input type="search" id="search" placeholder="Хэрэглэгч хайх..." value="' +
      esc(search) +
      '"></div>' +
      '<span class="muted">' +
      userList.length +
      " хэрэглэгч</span></div>" +
      '<div class="card table-wrap">' +
      (userList.length
        ? "<table><thead><tr><th>Нэвтрэх нэр</th><th>Утас</th><th>Төрөл</th><th>Мэдэгдэл</th><th>Захиалга</th><th>Зарцуулсан</th><th>Бүртгүүлсэн</th><th></th></tr></thead><tbody>" +
          rows +
          "</tbody></table>"
        : '<div class="empty">Хэрэглэгч олдсонгүй.</div>') +
      "</div>";

    $("#search").addEventListener("input", function () {
      search = this.value.trim();
      var pos = this.selectionStart;
      renderCustomers().then(function () {
        var again = $("#search");
        if (again) {
          again.focus();
          again.setSelectionRange(pos, pos);
        }
      });
    });
  } catch (err) {
    $("#page").innerHTML = '<div class="empty">Алдаа: ' + esc(err.message) + "</div>";
  }
}

$("#page").addEventListener("change", async function (e) {
  if (e.target.dataset.act !== "type") return;
  try {
    await Users.update(e.target.closest("tr").dataset.id, {
      customer_type: e.target.value,
    });
    toast("Хэрэглэгчийн төрөл шинэчлэгдлээ");
  } catch (err) {
    toast(err.message);
  }
});

$("#page").addEventListener("click", async function (e) {
  var button = e.target.closest("button[data-act]");
  if (!button) return;
  var id = button.closest("tr").dataset.id;
  var user = userList.filter(function (u) {
    return u.id == id;
  })[0];

  if (
    button.dataset.act === "delete" &&
    confirm('"' + user.username + '" хэрэглэгчийг устгах уу?')
  ) {
    try {
      await Users.remove(id);
      renderCustomers();
      toast("Хэрэглэгч устгагдлаа");
    } catch (err) {
      alert(err.message);
    }
  }
});

renderCustomers();