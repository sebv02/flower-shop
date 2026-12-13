const jwt = require("jsonwebtoken");

function readToken(req) {
  const header = req.headers.authorization || "";
  const parts = header.split(" ");
  return parts.length === 2 && parts[0] === "Bearer" ? parts[1] : null;
}
function auth(req, res, next) {
  const token = readToken(req);
  if (!token)
    return res.status(401).json({ error: "Нэвтэрсэн байх шаардлагатай" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, username, role }
    next();
  } catch (err) {
    res.status(401).json({ error: "Token хүчингүй эсвэл хугацаа нь дууссан" });
  }
}
function optionalAuth(req, res, next) {
  const token = readToken(req);
  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      /* ignore */
    }
  }
  next();
}
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Зөвхөн admin хийх эрхтэй" });
  }
  next();
}

module.exports = { auth, optionalAuth, requireAdmin };
