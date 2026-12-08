import path from 'path';
import { fileURLToPath } from 'url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

/** Тести підміняють теку через UPLOADS_DIR, щоб тестові файли не змішувалися зі справжніми. */
export const UPLOADS_ROOT = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(currentDir, '..', '..', 'uploads');

export function getClientDistDir() {
  return process.env.CLIENT_DIST_DIR
    ? path.resolve(process.env.CLIENT_DIST_DIR)
    : path.join(currentDir, '..', '..', '..', 'client', 'dist');
}
