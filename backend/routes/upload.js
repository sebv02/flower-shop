const express = require("express");
const fs = require("fs");
const path = require("path");
const { auth, requireAdmin } = require("../middleware/auth");
const { wrap, HttpError } = require("../middleware/http");

const router = express.Router();
const FOLDER = path.join(__dirname, "..", "..", "frontend", "img", "uploads");

router.post(
  "/",
  auth,
  requireAdmin,
  wrap(async (req, res) => {
    const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
      String(req.body.data_url || ""),
    );
    if (!match)
      throw new HttpError(400, "Зөвхөн jpg, png, webp зураг оруулна уу");

    const bytes = Buffer.from(match[2], "base64");
    if (bytes.length > 4 * 1024 * 1024)
      throw new HttpError(400, "Зураг 4MB-аас бага байна");

    fs.mkdirSync(FOLDER, { recursive: true });
    const name =
      Date.now() +
      "-" +
      Math.random().toString(36).slice(2, 8) +
      "." +
      (match[1] === "jpeg" ? "jpg" : match[1]);
    fs.writeFileSync(path.join(FOLDER, name), bytes);
    res.status(201).json({ path: "img/uploads/" + name });
  }),
);

module.exports = router;
