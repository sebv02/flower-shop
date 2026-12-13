const express = require("express");
const router = express.Router();
const pool = require("../db");
const { auth, requireAdmin } = require("../middleware/auth");
const { HttpError, wrap, STATUSES } = require("../middleware/http");

// Бүх захиалга авах
router.get(
  "/",
  auth,
  wrap(async (req, res) => {
    let orders;
    if (req.user.role === "admin") {
      [orders] = await pool.query(
        "SELECT * FROM orders ORDER BY created_at DESC",
      );
    } else {
      [orders] = await pool.query(
        "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC",
        [req.user.id],
      );
    }
    const [items] = await pool.query("SELECT * FROM order_items");
    const result = orders.map((o) => ({
      ...o,
      receiver_name: o.receiver_name || o.customer_name || "",
      items: items.filter((it) => it.order_id === o.id),
    }));
    res.json(result);
  }),
);

// Шинэ захиалга үүсгэх (orders болон order_items хүснэгтийн багануудыг шалгаж хадгална)
router.post(
  "/",
  auth,
  wrap(async (req, res) => {
    const {
      receiver_name,
      customer_name,
      phone,
      address,
      delivery_date,
      note,
      total,
      items,
    } = req.body;
    if (!items || !items.length) {
      throw new HttpError(400, "Сагс хоосон байна");
    }

    const nameVal = receiver_name || customer_name || req.user.username || "";

    // orders хүснэгтийн багануудыг шалгах
    const [orderCols] = await pool.query("SHOW COLUMNS FROM orders");
    const oFields = orderCols.map((c) => c.Field);
    const nameCol =
      oFields.includes("receiver_name") ? "receiver_name" : "customer_name";

    const [orderRes] = await pool.query(
      `INSERT INTO orders (user_id, ${nameCol}, phone, address, delivery_date, note, status, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        nameVal,
        phone,
        address,
        delivery_date,
        note || "",
        "packing",
        total,
      ],
    );
    const orderId = orderRes.insertId;

    // order_items хүснэгтийн багануудыг шалгах
    const [itemCols] = await pool.query("SHOW COLUMNS FROM order_items");
    const iFields = itemCols.map((c) => c.Field);
    const hasImage =
      iFields.includes("product_image") || iFields.includes("image");
    const imgCol =
      iFields.includes("product_image") ? "product_image" : "image";
    const nameItemCol =
      iFields.includes("product_name") ? "product_name" : "name";
    const qtyCol = iFields.includes("quantity") ? "quantity" : "qty";

    for (const item of items) {
      if (hasImage) {
        await pool.query(
          `INSERT INTO order_items (order_id, product_id, ${nameItemCol}, ${imgCol}, price, ${qtyCol}) VALUES (?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            item.product_id,
            item.product_name,
            item.product_image || "",
            item.price,
            item.quantity,
          ],
        );
      } else {
        await pool.query(
          `INSERT INTO order_items (order_id, product_id, ${nameItemCol}, price, ${qtyCol}) VALUES (?, ?, ?, ?, ?)`,
          [
            orderId,
            item.product_id,
            item.product_name,
            item.price,
            item.quantity,
          ],
        );
      }

      await pool.query(
        "UPDATE products SET stock = GREATEST(stock - ?, 0) WHERE id = ?",
        [item.quantity, item.product_id],
      );
    }

    res
      .status(201)
      .json({ id: orderId, order: { id: orderId, total, status: "packing" } });
  }),
);

// Захиалгын төлөв өөрчлөх
router.patch(
  "/:id",
  auth,
  wrap(async (req, res) => {
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
      throw new HttpError(400, "Буруу статус байна");
    }
    if (req.user.role !== "admin" && status !== "cancelled") {
      throw new HttpError(403, "Зөвхөн admin төлөв өөрчлөх эрхтэй");
    }
    await pool.query("UPDATE orders SET status = ? WHERE id = ?", [
      status,
      req.params.id,
    ]);
    res.json({ ok: true });
  }),
);

// Захиалга устгах (Зөвхөн Админ)
router.delete(
  "/:id",
  auth,
  requireAdmin,
  wrap(async (req, res) => {
    await pool.query("DELETE FROM order_items WHERE order_id = ?", [
      req.params.id,
    ]);
    await pool.query("DELETE FROM orders WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  }),
);

module.exports = router;
