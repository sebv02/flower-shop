
var loginForm = $("#loginForm");
var registerForm = $("#registerForm");
var successBox = $("#successBox");

var next = new URLSearchParams(location.search).get("next");
if (!/^[a-z_]+\.html$/.test(next || "")) next = null;

function showTab(name) {
  $$(".tab").forEach(function (t) {
    t.classList.toggle("active", t.dataset.tab === name);
  });
  loginForm.hidden = name !== "login";
  registerForm.hidden = name !== "register";
}
$$(".tab").forEach(function (t) {
  t.addEventListener("click", function () {
    showTab(t.dataset.tab);
  });
});

function showError(box, message) {
  box.textContent = message;
  box.hidden = false;
}

/* Нэвтрэх */
loginForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  var name = $("#loginUser").value.trim();
  var pass = $("#loginPass").value;
  var error = $("#loginError");
  error.hidden = true;

  try {
    var res = await Auth.login(name, pass);
    Session.save(res.token, res.user);

    if (res.user.role === "admin") {
      location.href = "admin/index.html";
    } else {
      location.href = next || "shop.html";
    }
  } catch (err) {
    showError(error, err.message);
  }
});

/* Бүртгүүлэх */
registerForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  var name = $("#username").value.trim();
  var pass = $("#pass").value;
  var error = $("#registerError");
  error.hidden = true;

  if (name.length < 3)
    return showError(error, "Хэрэглэгчийн нэр дор хаяж 3 тэмдэгт байна.");
  if (pass.length < 4)
    return showError(error, "Нууц үг дор хаяж 4 тэмдэгт байна.");

  try {
    var res = await Auth.register({
      username: name,
      password: pass,
      customer_type: $('input[name="engiin"]:checked').value,
      notify: $("#Rmail").checked,
    });
    Session.save(res.token, res.user);

    registerForm.hidden = true;
    $(".tabs").hidden = true;
    successBox.hidden = false;
    setTimeout(function () {
      location.href = next || "shop.html";
    }, 1200);
  } catch (err) {
    showError(error, err.message);
  }
});

if (location.hash === "#register") showTab("register");