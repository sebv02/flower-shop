require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const pool = require("./db");

if (!process.env.JWT_SECRET) {
  console.error(
    "JWT_SECRET is missing. Copy .env.example to .env and fill it in.",
  );
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "6mb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api", require("./routes/auth")); // /api/register /api/login /api/me
app.use("/api/products", require("./routes/products"));
app.use("/api/customers", require("./routes/customers"));
app.use("/api/categories", require("./routes/categories"));
app.use("/api/stats", require("./routes/stats"));
app.use("/api/upload", require("./routes/upload"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api", (req, res) =>
  res
    .status(404)
    .json({ error: "Ийм API байхгүй: " + req.method + " " + req.originalUrl }),
);
app.use(express.static(path.join(__dirname, "..", "frontend")));

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed")
    return res.status(400).json({ error: "JSON буруу байна" });
  if (err.type === "entity.too.large")
    return res.status(413).json({ error: "Хүсэлт хэт том байна" });
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: "Серверийн алдаа" });
});

const port = process.env.PORT || 3000;
app.listen(port, async () => {
  console.log("Flower Shop:  http://localhost:" + port);
  try {
    await pool.query("SELECT 1");
    console.log("MySQL: connected");
  } catch (err) {
    console.error(
      "MySQL: NOT connected -> " +
        err.code +
        ". Check DB_HOST, DB_USER, DB_PASSWORD, DB_NAME in .env",
    );
  }
});
