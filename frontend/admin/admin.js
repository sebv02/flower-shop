// 1. Админ эрх шалгах (хуучин Session.admin() эсвэл шинэ JWT user хоёуланг нь шалгана)
(function checkAdminAuth() {
  if (typeof Session !== "undefined" && typeof Session.admin === "function") {
    if (!Session.admin()) location.replace("../login.html");
    return;
  }
  try {
    var u = JSON.parse(localStorage.getItem("user") || "null");
    if (!u || u.role !== "admin") location.replace("../login.html");
  } catch (e) {
    location.replace("../login.html");
  }
})();

function $(selector, root) {
  return (root || document).querySelector(selector);
}
function $$(selector, root) {
  return Array.prototype.slice.call(
    (root || document).querySelectorAll(selector),
  );
}
function adminImg(path) {
  return typeof imgUrl === "function" ? imgUrl(path, "../") : "../" + path;
}

document.addEventListener(
  "error",
  function (e) {
    if (e.target.tagName === "IMG" && !e.target.dataset.failed) {
      e.target.dataset.failed = "1";
      e.target.src = typeof placeholder === "function" ? placeholder() : "";
    }
  },
  true,
);

function toast(message) {
  var box = $("#toast");
  if (!box) {
    box = document.createElement("div");
    box.id = "toast";
    document.body.appendChild(box);
  }
  box.textContent = message;
  box.classList.add("show");
  clearTimeout(box.timer);
  box.timer = setTimeout(function () {
    box.classList.remove("show");
  }, 2000);
}

function statusBadge(status) {
  var map =
    typeof STATUS !== "undefined" ? STATUS : (
      {
        pending: { mn: "Хүлээгдэж буй" },
        packing: { mn: "Бэлтгэж буй" },
        delivering: { mn: "Хүргэлтэнд" },
        delivered: { mn: "Хүргэгдсэн" },
        cancelled: { mn: "Цуцлагдсан" },
      }
    );
  var label = map[status] ? map[status].mn : status;
  return '<span class="badge ' + status + '">' + label + "</span>";
}

var ICONS = {
  dashboard:
    '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  products:
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="3"/><path d="M12 12v9M12 17c-3 0-5-2-5-4M12 15c3 0 5-2 5-4M9 6C6 5 5 3 5 3s3-1 4 3zM15 6c3-1 4-3 4-3s-3-1-4 3z"/></svg>',
  categories:
    '<svg viewBox="0 0 24 24"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>',
  orders:
    '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  customers:
    '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2.5.6 4 2.5 4 5"/></svg>',
  shop: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  logout:
    '<svg viewBox="0 0 24 24"><path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 8l4 4-4 4M20 12H9"/></svg>',
};

var NAV = [
  ["index.html", "Хяналтын самбар", "dashboard"],
  ["products.html", "Бүтээгдэхүүн", "products"],
  ["categories.html", "Ангилал", "categories"],
  ["orders.html", "Захиалгууд", "orders"],
  ["customers.html", "Хэрэглэгчид", "customers"],
];

// 2. ЗАСАГДСАН ХЭСЭГ (70-р мөр): Async болгож API болон хуучин Orders хоёуланг нь дэмжинэ
async function buildLayout() {
  var current = location.pathname.split("/").pop() || "index.html";
  var waiting = 0;

  try {
    var allOrders = [];
    if (typeof Orders !== "undefined" && typeof Orders.all === "function") {
      allOrders = await Orders.all();
    } else if (typeof api === "function") {
      allOrders = await api("/orders");
    } else {
      var res = await fetch("http://localhost:3000/api/orders", {
        headers: {
          Authorization: "Bearer " + (localStorage.getItem("token") || ""),
        },
      });
      if (res.ok) allOrders = await res.json();
    }
    if (Array.isArray(allOrders)) {
      waiting = allOrders.filter(function (o) {
        return o.status === "packing" || o.status === "pending";
      }).length;
    }
  } catch (err) {
    console.warn("Захиалгын тоо татахад алдаа гарлаа:", err);
  }

  var sidebar = $("#sidebar");
  if (sidebar) {
    sidebar.innerHTML =
      '<a class="brand" href="index.html"><img class="logo-img" src="../img/logo.jpg" alt="лого">' +
      '<div><span class="logo-text" style="display:none">Цэцгийн дэлгүүр</span><small>Админ</small></div></a>' +
      '<nav class="nav">' +
      NAV.map(function (n) {
        var badge =
          n[0] === "orders.html" && waiting ?
            '<span class="count">' + waiting + "</span>"
          : "";
        return (
          '<a href="' +
          n[0] +
          '"' +
          (n[0] === current ? ' class="active"' : "") +
          ">" +
          ICONS[n[2]] +
          n[1] +
          badge +
          "</a>"
        );
      }).join("") +
      "</nav>" +
      '<div class="nav-bottom nav">' +
      '<a href="../index.html" target="_blank">' +
      ICONS.shop +
      "Дэлгүүр үзэх</a>" +
      '<a href="#" id="logout">' +
      ICONS.logout +
      "Гарах</a>" +
      "</div>";

    var logoImg = $("#sidebar .logo-img");
    if (logoImg) {
      logoImg.addEventListener("error", function () {
        this.style.display = "none";
        $("#sidebar .logo-text").style.display = "inline";
      });
    }
  }

  var topbar = $("#topbar");
  if (topbar) {
    topbar.innerHTML =
      '<div><button id="navToggle" type="button" aria-label="Цэс">☰</button><h1>' +
      (document.body.dataset.title || "Админ") +
      "</h1></div>" +
      '<div class="topbar-right"><span class="name">Админ</span><div class="avatar">А</div></div>';

    $("#navToggle").addEventListener("click", function () {
      $("#sidebar").classList.toggle("open");
    });
  }

  var logoutBtn = $("#logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", function (e) {
      e.preventDefault();
      if (
        typeof Session !== "undefined" &&
        typeof Session.clearAdmin === "function"
      ) {
        Session.clearAdmin();
      }
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      location.href = "../login.html";
    });
  }
}

function openDialog(title, bodyHtml, onSubmit, saveLabel) {
  var dialog = document.createElement("dialog");
  dialog.className = "modal";
  dialog.innerHTML =
    "<form>" +
    '<div class="modal-head"><h3>' +
    title +
    '</h3><button type="button" class="close" aria-label="Хаах">&times;</button></div>' +
    '<div class="modal-body">' +
    bodyHtml +
    "</div>" +
    '<div class="modal-foot"><button type="button" class="btn btn-ghost close">' +
    (onSubmit ? "Болих" : "Хаах") +
    "</button>" +
    (onSubmit ?
      '<button type="submit" class="btn">' +
      (saveLabel || "Хадгалах") +
      "</button>"
    : "") +
    "</div>" +
    "</form>";
  document.body.appendChild(dialog);

  var form = $("form", dialog);
  $$(".close", dialog).forEach(function (b) {
    b.addEventListener("click", function () {
      dialog.close();
    });
  });
  dialog.addEventListener("close", function () {
    dialog.remove();
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!onSubmit) return;
    if (onSubmit(new FormData(form), form) !== false) dialog.close();
  });
  dialog.showModal();
  return dialog;
}

function formError(form, message) {
  var box = $(".form-error", form);
  if (!box) {
    box = document.createElement("div");
    box.className = "form-error";
    $(".modal-body", form).prepend(box);
  }
  box.textContent = message;
  return false;
}

function readImage(file, done) {
  var reader = new FileReader();
  reader.onload = function () {
    var img = new Image();
    img.onload = function () {
      var scale = Math.min(1, 700 / Math.max(img.width, img.height));
      var canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      done(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

document.addEventListener("DOMContentLoaded", buildLayout);

function imageField(current) {
  var isData = /^data:/.test(current || "");
  return (
    '<div class="field"><label>Зураг</label>' +
    '<img class="img-preview" id="preview" src="' +
    esc(adminImg(current)) +
    '" alt="">' +
    '<input type="file" id="imageFile" accept="image/*" style="margin-bottom:8px">' +
    '<input type="text" name="imageUrl" placeholder="эсвэл зам бичнэ үү, жишээ нь img/va1.png" value="' +
    esc(isData ? "" : current) +
    '">' +
    '<input type="hidden" name="imageData" value="' +
    esc(isData ? current : "") +
    '"></div>'
  );
}
function bindImageField(dialog) {
  $("#imageFile", dialog).addEventListener("change", function () {
    var file = this.files[0];
    if (!file) return;
    readImage(file, function (dataUrl) {
      $('input[name="imageData"]', dialog).value = dataUrl;
      $('input[name="imageUrl"]', dialog).value = "";
      $("#preview", dialog).src = dataUrl;
    });
  });
  $('input[name="imageUrl"]', dialog).addEventListener("input", function () {
    $('input[name="imageData"]', dialog).value = "";
    $("#preview", dialog).src = adminImg(this.value.trim());
  });
}
function pickedImage(formData) {
  return formData.get("imageData") || formData.get("imageUrl").trim();
}

window.addEventListener("storage", function () {
  if ($("#sidebar")) buildLayout();
});
