const express = require("express");
const pool = require("../db");
const { auth, requireAdmin } = require("../middleware/auth");
const { wrap } = require("../middleware/http");

const router = express.Router();

router.get(
  "/",
  auth,
  requireAdmin,
  wrap(async (req, res) => {
    const [[totals]] = await pool.query(
      `SELECT COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total END), 0) AS revenue,
            COUNT(*) AS orders,
            COALESCE(SUM(status IN ('packing','moving','delivering')), 0) AS open_orders
       FROM orders`,
    );
    const [[{ products }]] = await pool.query(
      "SELECT COUNT(*) AS products FROM products",
    );
    const [[{ customers }]] = await pool.query(
      "SELECT COUNT(*) AS customers FROM users WHERE role = 'user'",
    );

    const [by_status] = await pool.query(
      "SELECT status, COUNT(*) AS total FROM orders GROUP BY status",
    );

    const [categories] = await pool.query(
      `SELECT c.name AS category, COUNT(p.id) AS total
       FROM categories c LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id, c.name ORDER BY c.id`,
    );

    const [colors] = await pool.query(
      "SELECT color, COUNT(*) AS total FROM products GROUP BY color ORDER BY total DESC",
    );

    const [sales] = await pool.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, SUM(total) AS total
       FROM orders
      WHERE status <> 'cancelled' AND created_at >= CURDATE() - INTERVAL 6 DAY
      GROUP BY day ORDER BY day`,
    );

    const [low_stock] = await pool.query(
      "SELECT id, name, stock FROM products WHERE active = 1 AND stock <= 5 ORDER BY stock, id LIMIT 6",
    );

    const [recent] = await pool.query(
      "SELECT id, customer_name, total, status, created_at FROM orders ORDER BY id DESC LIMIT 6",
    );

    res.json({
      revenue: Number(totals.revenue),
      orders: totals.orders,
      open_orders: Number(totals.open_orders),
      products,
      customers,
      by_status,
      categories,
      colors,
      sales: sales.map((s) => ({ day: s.day, total: Number(s.total) })),
      low_stock,
      recent,
    });
  }),
);

module.exports = router;
