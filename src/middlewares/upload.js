import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

// Ensure the local upload directory exists at startup
export const UPLOAD_DIR = 'uploads';
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Store uploaded files on disk with collision-resistant UUID filenames
const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomUUID() + ext);
  },
});

// Configure Multer with a 10 MB size cap and MIME type whitelist
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    cb(ok ? null : new Error('Only JPEG, PNG or WebP images are allowed'), ok);
  },
});

// Middleware for single movie poster upload; forwards Multer/filter errors as HTTP 400
export const posterUpload = (req, res, next) => {
  upload.single('movie_poster')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
};

// Middleware for single user avatar upload; forwards Multer/filter errors as HTTP 400
export const avatarUpload = (req, res, next) => {
  upload.single('user_avatar')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
};