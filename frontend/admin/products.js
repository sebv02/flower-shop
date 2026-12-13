/* admin/products.js - Админ Бүтээгдэхүүн: REST API-аар нэмэх, засах, устгах */

var search = "";
var catFilter = "";
var productList = [];
var categoryList = [];

async function renderProducts() {
  $("#page").innerHTML = '<div class="empty">Ачаалж байна...</div>';
  try {
    var results = await Promise.all([Products.all(), Categories.all()]);
    productList = results[0];
    categoryList = results[1];
  } catch (err) {
    $("#page").innerHTML =
      '<div class="empty">Алдаа гарлаа: ' + esc(err.message) + "</div>";
    return;
  }

  var list = productList
    .filter(function (p) {
      var cid = p.category_id || p.categoryId;
      if (catFilter && cid != catFilter) return false;
      return p.name.toLowerCase().indexOf(search) > -1;
    })
    .sort(function (a, b) {
      return b.id - a.id;
    });

  var rows = list
    .map(function (p) {
      var cid = p.category_id || p.categoryId;
      var cat = categoryList.filter(function (c) {
        return c.id == cid;
      })[0];
      var color = COLORS[p.color];
      return (
        '<tr data-id="' +
        p.id +
        '">' +
        '<td><div class="cell-product"><img class="thumb" src="' +
        esc(adminImg(p.image)) +
        '" alt="">' +
        esc(p.name) +
        "</div></td>" +
        "<td>" +
        (cat ? esc(cat.name) : '<span class="muted">-</span>') +
        "</td>" +
        "<td>" +
        (color ?
          '<span class="dot" style="background:' +
          color.hex +
          '"></span>' +
          color.mn
        : "") +
        "</td>" +
        "<td>" +
        money(p.price) +
        "</td>" +
        "<td>" +
        (p.stock <= 5 ?
          '<span class="badge low">' + p.stock + "</span>"
        : p.stock) +
        "</td>" +
        '<td><button class="badge ' +
        (p.active ? "on" : "off") +
        '" data-act="toggle" style="border:0;cursor:pointer" title="Солихын тулд дарна уу">' +
        (p.active ? "Идэвхтэй" : "Идэвхгүй") +
        "</button></td>" +
        '<td class="actions"><button class="btn btn-sm btn-ghost" data-act="edit">Засах</button>' +
        '<button class="btn btn-sm btn-danger" data-act="delete">Устгах</button></td></tr>'
      );
    })
    .join("");

  $("#page").innerHTML =
    '<div class="toolbar"><div class="filters">' +
    '<input type="search" id="search" placeholder="Хайх..." value="' +
    esc(search) +
    '">' +
    '<select id="catFilter"><option value="">Бүх төрөл</option>' +
    categoryList
      .map(function (c) {
        return (
          '<option value="' +
          c.id +
          '"' +
          (catFilter == c.id ? " selected" : "") +
          ">" +
          esc(c.name) +
          "</option>"
        );
      })
      .join("") +
    "</select></div>" +
    '<button class="btn" id="addBtn" type="button">+ Бүтээгдэхүүн нэмэх</button></div>' +
    '<div class="card table-wrap">' +
    (list.length ?
      '<table><thead><tr><th>Бүтээгдэхүүн</th><th>Төрөл</th><th>Өнгө</th><th>Үнэ</th><th>Үлдэгдэл</th><th>Дэлгүүр</th><th></th></tr></thead><tbody id="rows">' +
      rows +
      "</tbody></table>"
    : '<div class="empty">Бүтээгдэхүүн олдсонгүй.</div>') +
    "</div>";

  var box = $("#search");
  box.addEventListener("input", function () {
    search = this.value.toLowerCase();
    var pos = this.selectionStart;
    renderProducts().then(function () {
      var again = $("#search");
      if (again) {
        again.focus();
        again.setSelectionRange(pos, pos);
      }
    });
  });
  $("#catFilter").addEventListener("change", function () {
    catFilter = this.value;
    renderProducts();
  });
  $("#addBtn").addEventListener("click", function () {
    openForm(null);
  });
}

$("#page").addEventListener("click", async function (e) {
  var button = e.target.closest("[data-act]");
  if (!button) return;
  var id = button.closest("tr").dataset.id;
  var product = productList.filter(function (p) {
    return p.id == id;
  })[0];
  if (!product) return;

  if (button.dataset.act === "edit") openForm(product);
  if (button.dataset.act === "toggle") {
    try {
      await Products.update(
        id,
        Object.assign({}, product, { active: !product.active }),
      );
      renderProducts();
    } catch (err) {
      toast(err.message);
    }
  }
  if (
    button.dataset.act === "delete" &&
    confirm('"' + product.name + '" бүтээгдэхүүнийг устгах уу?')
  ) {
    try {
      await Products.remove(id);
      renderProducts();
      toast("Бүтээгдэхүүн устгагдлаа.");
    } catch (err) {
      alert(err.message);
    }
  }
});

function openForm(product) {
  var p = product || {
    name: "",
    category_id: "",
    price: "",
    stock: 10,
    color: "pink",
    description: "",
    image: "",
    active: true,
  };
  var currentCat = p.category_id || p.categoryId || "";
  var catOptions = categoryList
    .map(function (c) {
      return (
        '<option value="' +
        c.id +
        '"' +
        (currentCat == c.id ? " selected" : "") +
        ">" +
        esc(c.name) +
        "</option>"
      );
    })
    .join("");
  var colorOptions = Object.keys(COLORS)
    .map(function (k) {
      return (
        '<option value="' +
        k +
        '"' +
        (p.color === k ? " selected" : "") +
        ">" +
        COLORS[k].mn +
        "</option>"
      );
    })
    .join("");

  var dialog = openDialog(
    product ? "Бүтээгдэхүүн засах" : "Бүтээгдэхүүн нэмэх",
    '<div class="field"><label>Нэр</label><input type="text" name="name" required value="' +
      esc(p.name) +
      '"></div>' +
      '<div class="field-row">' +
      '<div class="field"><label>Төрөл</label><select name="category" required>' +
      catOptions +
      "</select></div>" +
      '<div class="field"><label>Өнгө</label><select name="color">' +
      colorOptions +
      "</select></div>" +
      "</div>" +
      '<div class="field-row">' +
      '<div class="field"><label>Үнэ (₮)</label><input type="number" name="price" min="0" step="500" required value="' +
      esc(p.price) +
      '"></div>' +
      '<div class="field"><label>Үлдэгдэл</label><input type="number" name="stock" min="0" step="1" required value="' +
      esc(p.stock) +
      '"></div>' +
      "</div>" +
      '<div class="field"><label>Тайлбар</label><textarea name="description" rows="3">' +
      esc(p.description || "") +
      "</textarea></div>" +
      imageField(p.image) +
      '<label class="check-line"><input type="checkbox" name="active"' +
      (p.active ? " checked" : "") +
      ">Дэлгүүрт харуулах</label>",
    function (fd, form) {
      var name = fd.get("name").trim();
      if (!name) return formError(form, "Нэр оруулна уу.");
      if (!fd.get("category")) return formError(form, "Төрөл сонгоно уу.");
      var data = {
        name: name,
        category_id: Number(fd.get("category")),
        color: fd.get("color"),
        price: Number(fd.get("price")),
        stock: Number(fd.get("stock")),
        description: fd.get("description").trim(),
        image: pickedImage(fd),
        active: fd.get("active") === "on",
      };

      (product ? Products.update(product.id, data) : Products.add(data))
        .then(function () {
          document.querySelector("dialog").close();
          renderProducts();
          toast(
            product ? "Бүтээгдэхүүн хадгалагдлаа" : "Бүтээгдэхүүн нэмэгдлээ",
          );
        })
        .catch(function (err) {
          formError(form, err.message);
        });
      return false;
    },
  );
  bindImageField(dialog);
}

renderProducts();
