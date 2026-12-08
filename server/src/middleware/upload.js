import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from '../utils/constants.js';
import { httpError } from '../utils/httpError.js';
import { UPLOADS_ROOT } from '../config/paths.js';

// Розширення файлу – за MIME-типом, а не за ім’ям від користувача
const EXTENSION_BY_TYPE = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

/**
 * Випадкове ім’я файлу (32 hex-символи): не можна перезаписати чужий файл або підставити ім’я на
 * кшталт "../../server.js".
 */
export function createImageUpload(folder) {
  const targetDir = path.join(UPLOADS_ROOT, folder);
  fs.mkdirSync(targetDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: targetDir,
    filename: (req, file, callback) => {
      const randomName = crypto.randomBytes(16).toString('hex');
      callback(null, randomName + EXTENSION_BY_TYPE[file.mimetype]);
    },
  });

  function fileFilter(req, file, callback) {
    if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      callback(null, true);
    } else {
      callback(httpError(400, 'file_type_invalid', 'Допустимі лише JPEG, PNG або WebP'));
    }
  }

  const upload = multer({ storage, fileFilter, limits: { fileSize: MAX_IMAGE_SIZE_BYTES } }).single('image');

  return (req, res, next) => {
    upload(req, res, (error) => {
      if (error && error.code === 'LIMIT_FILE_SIZE') {
        return next(httpError(400, 'file_too_large', 'Файл більший за 5 МБ'));
      }
      next(error);
    });
  };
}
