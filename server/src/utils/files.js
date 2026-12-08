import fs from 'fs/promises';
import path from 'path';
import { UPLOADS_ROOT } from '../config/paths.js';

/**
 * Видаляє файл за публічною адресою, щоб не накопичувалися «сироти». Зовнішні посилання ігноруються;
 * помилка не ламає запит.
 */
export async function deleteUploadedFile(url) {
  if (!url || !url.startsWith('/uploads/')) {
    return;
  }

  const relativePath = url.slice('/uploads/'.length);
  const filePath = path.resolve(UPLOADS_ROOT, relativePath);

  // Захист: видаляти дозволено лише всередині теки uploads (жодних "../")
  if (!filePath.startsWith(path.resolve(UPLOADS_ROOT) + path.sep)) {
    return;
  }

  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('Не вдалося видалити файл', filePath, error.message);
    }
  }
}
