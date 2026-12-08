import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from '../constants/media.js';

export function getImageFileError(file) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return 'file_type_invalid';
  if (file.size > MAX_IMAGE_SIZE_BYTES) return 'file_too_large';
  return null;
}
