import { Router } from 'express';
import { getMovies, getMovie, removeMovie, addMovie, editMovie } from '../controllers/movie-controller.js';
import { posterUpload } from '../middlewares/upload.js';
import { requireAdmin } from '../middlewares/auth.js';

const router = Router();

router.get('/', getMovies);
router.get('/:id', getMovie);
router.post('/', requireAdmin, posterUpload, addMovie);
router.put('/:id', requireAdmin, posterUpload, editMovie);
router.delete('/:id', requireAdmin, removeMovie);

export default router;