var catList = [];

async function renderCategories() {
  $("#page").innerHTML = '<div class="empty">Ачаалж байна...</div>';
  try {
    catList = await Categories.all();
    var rows = catList
      .map(function (c) {
        return (
          '<tr data-id="' +
          c.id +
          '">' +
          "<td><b>" +
          esc(c.name) +
          "</b></td>" +
          "<td>" +
          c.product_count +
          "</td>" +
          '<td class="actions"><button class="btn btn-sm btn-ghost" data-act="edit">Засах</button>' +
          '<button class="btn btn-sm btn-danger" data-act="delete">Устгах</button></td></tr>'
        );
      })
      .join("");

    $("#page").innerHTML =
      '<div class="toolbar"><span class="muted">' +
      catList.length +
      " төрөл</span>" +
      '<button class="btn" id="addBtn" type="button">+ Төрөл нэмэх</button></div>' +
      '<div class="card table-wrap">' +
      (rows
        ? "<table><thead><tr><th>Төрөл</th><th>Бүтээгдэхүүн</th><th></th></tr></thead><tbody>" +
          rows +
          "</tbody></table>"
        : '<div class="empty">Төрөл одоогоор байхгүй.</div>') +
      "</div>";

    $("#addBtn").addEventListener("click", function () {
      openForm(null);
    });
  } catch (err) {
    $("#page").innerHTML = '<div class="empty">Алдаа: ' + esc(err.message) + "</div>";
  }
}

$("#page").addEventListener("click", async function (e) {
  var button = e.target.closest("[data-act]");
  if (!button) return;
  var id = button.closest("tr").dataset.id;
  var category = catList.filter(function (c) {
    return c.id == id;
  })[0];

  if (button.dataset.act === "edit") openForm(category);
  if (button.dataset.act === "delete") {
    if (confirm('"' + category.name + '" төрлийг устгах уу?')) {
      try {
        await Categories.remove(id);
        renderCategories();
        toast("Төрөл устгагдлаа");
      } catch (err) {
        alert(err.message);
      }
    }
  }
});

function openForm(category) {
  var c = category || { name: "" };
  openDialog(
    category ? "Төрөл засах" : "Төрөл нэмэх",
    '<div class="field"><label>Нэр</label><input type="text" name="name" required value="' +
      esc(c.name) +
      '"></div>',
    function (fd, form) {
      var name = fd.get("name").trim();
      if (!name) return formError(form, "Нэрээ оруулна уу.");

      (category ? Categories.update(category.id, { name: name }) : Categories.add({ name: name }))
        .then(function () {
          document.querySelector("dialog").close();
          renderCategories();
          toast(category ? "Төрөл хадгалагдлаа" : "Төрөл нэмэгдлээ");
        })
        .catch(function (err) {
          formError(form, err.message);
        });
      return false;
    },
  );
}

renderCategories();