import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { createImageUpload } from '../middleware/upload.js';
import {
  listMedia,
  getMedia,
  createMedia,
  updateMedia,
  deleteMedia,
  uploadPoster,
  getMediaStats,
  patchMedia,
  changeProgress,
} from '../controllers/mediaController.js';
import { addLink, removeLink } from '../controllers/linkController.js';

/** УСІ маршрути вимагають авторизації (router.use(requireAuth)). */
const router = Router();

router.use(requireAuth);

router.get('/', listMedia);
router.post('/', createMedia);
// Маршрути /stats і /poster оголошені до /:id, інакше Express прийняв би слова "stats"/"poster" за id
router.get('/stats', getMediaStats);
router.post('/poster', createImageUpload('posters'), uploadPoster);
router.get('/:id', getMedia);
router.put('/:id', updateMedia);
router.patch('/:id', patchMedia);
router.delete('/:id', deleteMedia);
router.post('/:id/progress', changeProgress);
router.post('/:id/links', addLink);
router.delete('/:id/links/:targetId', removeLink);

export default router;
