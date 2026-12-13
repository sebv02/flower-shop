const express = require("express");
const pool = require("../db");
const { auth, requireAdmin } = require("../middleware/auth");
const { wrap, HttpError } = require("../middleware/http");

const router = express.Router();

function cleanBody(body) {
  const name = String(body.name || "").trim();
  if (!name || name.length > 100)
    throw new HttpError(400, "Ангилалын нэр 1-100 тэмдэгт байна");
  return { name };
}

router.get(
  "/",
  wrap(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT c.id, c.name, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.active = 1
      GROUP BY c.id, c.name
      ORDER BY c.id`,
    );
    res.json(rows);
  }),
);
router.post(
  "/",
  auth,
  requireAdmin,
  wrap(async (req, res) => {
    const { name } = cleanBody(req.body);
    try {
      const [result] = await pool.query(
        "INSERT INTO categories (name) VALUES (?)",
        [name],
      );
      res.status(201).json({ id: result.insertId, name });
    } catch (err) {
      if (err.code === "ER_DUP_ENTRY")
        throw new HttpError(409, "Ийм ангилал байна");
      throw err;
    }
  }),
);
router.put(
  "/:id",
  auth,
  requireAdmin,
  wrap(async (req, res) => {
    const { name } = cleanBody(req.body);
    try {
      const [result] = await pool.query(
        "UPDATE categories SET name = ? WHERE id = ?",
        [name, req.params.id],
      );
      if (result.affectedRows === 0)
        throw new HttpError(404, "Ангилал олдсонгүй");
      res.json({ id: Number(req.params.id), name });
    } catch (err) {
      if (err.code === "ER_DUP_ENTRY")
        throw new HttpError(409, "Ийм ангилал байна");
      throw err;
    }
  }),
);
router.delete(
  "/:id",
  auth,
  requireAdmin,
  wrap(async (req, res) => {
    try {
      const [result] = await pool.query("DELETE FROM categories WHERE id = ?", [
        req.params.id,
      ]);
      if (result.affectedRows === 0)
        throw new HttpError(404, "Ангилал олдсонгүй");
      res.json({ message: "Устгагдлаа" });
    } catch (err) {
      if (err.code === "ER_ROW_IS_REFERENCED_2") {
        throw new HttpError(
          409,
          "Энэ ангилалд бүтээгдэхүүн байна. Эхлээд тэдгээрийг шилжүүлэх эсвэл устгана уу",
        );
      }
      throw err;
    }
  }),
);

module.exports = router;
