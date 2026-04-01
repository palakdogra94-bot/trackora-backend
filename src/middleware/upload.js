const multer = require("multer");
const path = require("path");
const fs = require("fs");

const storagePath = process.env.STORAGE_PATH || "./storage/app/public";

/**
 * Build a multer instance for a given subfolder.
 * Example: upload('attendance') → stores in storage/app/public/attendance/...
 */
const makeUpload = (subfolder = "uploads") => {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(storagePath, subfolder);
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${unique}${path.extname(file.originalname)}`);
    },
  });

  const fileFilter = (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext && mime) return cb(null, true);
    cb(new Error("Only image files are allowed"));
  };

  return multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } }); // 5 MB
};

// Default upload instance (routes use: upload.single('field'))
const upload = makeUpload("uploads");

module.exports = { makeUpload, upload };
