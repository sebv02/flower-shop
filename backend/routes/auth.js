const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../db");
const { auth } = require("../middleware/auth");
const { wrap, HttpError } = require("../middleware/http");

const router = express.Router();

function makeToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );
}
function publicUser(u) {
  return {
    id: u.id,
    username: u.username,
    role: u.role,
    customer_type: u.customer_type,
  };
}

router.post(
  "/register",
  wrap(async (req, res) => {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");
    const type = req.body.customer_type === "frequent" ? "frequent" : "regular";
    const notify = req.body.notify ? 1 : 0;

    if (username.length < 3 || username.length > 50)
      throw new HttpError(400, "Хэрэглэгчийн нэр 3-50 тэмдэгт байна");
    if (password.length < 4 || password.length > 100)
      throw new HttpError(400, "Нууц үг дор хаяж 4 тэмдэгт байна");

    const hash = await bcrypt.hash(password, 10);
    try {
      const [result] = await pool.query(
        "INSERT INTO users (username, password_hash, role, customer_type, notify) VALUES (?, ?, ?, ?, ?)",
        [username, hash, "user", type, notify],
      );
      const user = {
        id: result.insertId,
        username,
        role: "user",
        customer_type: type,
      };
      res.status(201).json({ token: makeToken(user), user: publicUser(user) });
    } catch (err) {
      if (err.code === "ER_DUP_ENTRY")
        throw new HttpError(409, "Энэ нэр бүртгэлтэй байна");
      throw err;
    }
  }),
);
router.post(
  "/login",
  wrap(async (req, res) => {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");

    const [rows] = await pool.query("SELECT * FROM users WHERE username = ?", [
      username,
    ]);
    const user = rows[0];
    const ok = user && (await bcrypt.compare(password, user.password_hash));
    if (!ok)
      throw new HttpError(401, "Хэрэглэгчийн нэр эсвэл нууц үг буруу байна");

    res.json({ token: makeToken(user), user: publicUser(user) });
  }),
);
router.get(
  "/me",
  auth,
  wrap(async (req, res) => {
    const [rows] = await pool.query(
      "SELECT id, username, role, customer_type, phone, address FROM users WHERE id = ?",
      [req.user.id],
    );
    if (!rows.length) throw new HttpError(401, "Хэрэглэгч олдсонгүй");
    res.json(rows[0]);
  }),
);

router.put(
  "/me",
  auth,
  wrap(async (req, res) => {
    const phone = String(req.body.phone || "")
      .trim()
      .slice(0, 30);
    const address = String(req.body.address || "")
      .trim()
      .slice(0, 255);
    await pool.query("UPDATE users SET phone = ?, address = ? WHERE id = ?", [
      phone,
      address,
      req.user.id,
    ]);
    res.json({ phone, address });
  }),
);

module.exports = router;
