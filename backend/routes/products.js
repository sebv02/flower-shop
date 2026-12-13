
const express = require('express');
const pool = require('../db');
const { auth, optionalAuth, requireAdmin } = require('../middleware/auth');
const { wrap, HttpError, toInt, COLORS } = require('../middleware/http');

const router = express.Router();

const SORTS = {
  new:   'p.created_at DESC, p.id DESC',
  low:   'p.price ASC, p.id ASC',
  high:  'p.price DESC, p.id ASC',
  name:  'p.name ASC',
  color: 'p.color ASC, p.id ASC'
};

const SELECT = `SELECT p.*, c.name AS category_name
                  FROM products p JOIN categories c ON c.id = p.category_id`;

// Check the body of POST / PUT. Returns clean values or throws 400.
function cleanProduct(body) {
  const name = String(body.name || '').trim();
  const price = toInt(body.price);
  const stock = toInt(body.stock);
  const category_id = toInt(body.category_id);
  const color = String(body.color || 'pink');
  const image = String(body.image || '').trim();
  const description = String(body.description || '').trim();

  if (!name || name.length > 200) throw new HttpError(400, 'Нэр 1-200 тэмдэгт байна');
  if (price === null || price < 0) throw new HttpError(400, 'Үнэ 0 эсвэл түүнээс их бүхэл тоо байна');
  if (stock === null || stock < 0) throw new HttpError(400, 'Үлдэгдэл 0 эсвэл түүнээс их бүхэл тоо байна');
  if (category_id === null) throw new HttpError(400, 'Ангилал сонгоно уу');
  if (!COLORS.includes(color)) throw new HttpError(400, 'Өнгө буруу байна');
  if (image.length > 255) throw new HttpError(400, 'Зургийн зам хэт урт байна');

  return { name, price, stock, category_id, color, image, description, active: body.active === false || body.active === 0 ? 0 : 1 };
}

// GET /api/products?q=&category=&color=&min=&max=&sort=&ids=1,2,3&all=1
router.get('/', optionalAuth, wrap(async (req, res) => {
  const where = [];
  const params = [];

  // Customers see only visible products. Admin can ask for everything with ?all=1
  const isAdmin = req.user && req.user.role === 'admin';
  if (!(isAdmin && req.query.all === '1')) where.push('p.active = 1');

  if (req.query.q) {
    where.push('(p.name LIKE ? OR p.description LIKE ?)');
    params.push('%' + req.query.q + '%', '%' + req.query.q + '%');
  }
  if (req.query.category) {
    where.push('p.category_id = ?');
    params.push(Number(req.query.category));
  }
  if (req.query.color) {
    if (!COLORS.includes(req.query.color)) throw new HttpError(400, 'Өнгө буруу байна');
    where.push('p.color = ?');
    params.push(req.query.color);
  }
  if (req.query.min !== undefined && req.query.min !== '') { where.push('p.price >= ?'); params.push(Number(req.query.min)); }
  if (req.query.max !== undefined && req.query.max !== '') { where.push('p.price <= ?'); params.push(Number(req.query.max)); }
  if (req.query.ids) {
    const ids = String(req.query.ids).split(',').map(Number).filter(Number.isInteger);
    if (!ids.length) return res.json([]);
    where.push('p.id IN (?)');
    params.push(ids);
  }

  const orderBy = SORTS[req.query.sort] || SORTS.new;
  const sql = SELECT + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY ' + orderBy;
  const [rows] = await pool.query(sql, params);
  res.json(rows);
}));

// GET /api/products/:id
router.get('/:id', wrap(async (req, res) => {
  const [rows] = await pool.query(SELECT + ' WHERE p.id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ error: 'Олдсонгүй' });
  res.json(rows[0]);
}));

// POST /api/products
router.post('/', auth, requireAdmin, wrap(async (req, res) => {
  const p = cleanProduct(req.body);
  try {
    const [result] = await pool.query(
      `INSERT INTO products (name, category_id, price, color, image, description, stock, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.name, p.category_id, p.price, p.color, p.image, p.description, p.stock, p.active]);
    const [rows] = await pool.query(SELECT + ' WHERE p.id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_NO_REFERENCED_ROW_2') throw new HttpError(400, 'Ийм ангилал байхгүй байна');
    throw err;
  }
}));

// PUT /api/products/:id
router.put('/:id', auth, requireAdmin, wrap(async (req, res) => {
  const p = cleanProduct(req.body);
  try {
    const [result] = await pool.query(
      `UPDATE products SET name = ?, category_id = ?, price = ?, color = ?, image = ?,
              description = ?, stock = ?, active = ? WHERE id = ?`,
      [p.name, p.category_id, p.price, p.color, p.image, p.description, p.stock, p.active, req.params.id]);
    if (result.affectedRows === 0) throw new HttpError(404, 'Бүтээгдэхүүн олдсонгүй');
    const [rows] = await pool.query(SELECT + ' WHERE p.id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_NO_REFERENCED_ROW_2') throw new HttpError(400, 'Ийм ангилал байхгүй байна');
    throw err;
  }
}));

// DELETE /api/products/:id   (old orders keep their copy of the name and price)
router.delete('/:id', auth, requireAdmin, wrap(async (req, res) => {
  const [result] = await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) throw new HttpError(404, 'Бүтээгдэхүүн олдсонгүй');
  res.json({ message: 'Устгагдлаа' });
}));

module.exports = router;
