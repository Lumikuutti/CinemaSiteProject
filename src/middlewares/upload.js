import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

export const UPLOAD_DIR = 'uploads';
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomUUID() + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    cb(ok ? null : new Error('Only JPEG, PNG or WebP images are allowed'), ok);
  },
});

export const posterUpload = (req, res, next) => {
  upload.single('movie_poster')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
};

export const avatarUpload = (req, res, next) => {
  upload.single('user_avatar')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
};