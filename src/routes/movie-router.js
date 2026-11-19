import { Router } from "express";
import { getMovies, getMovie, removeMovie, addMovie, editMovie } from "../controllers/movie-controller.js";
import { posterUpload } from "../middlewares/upload.js";

const router = Router();

router.post('/', posterUpload, addMovie);
router.put('/:id', posterUpload, editMovie);
router.get('/', getMovies);
router.get('/:id', getMovie);
router.delete('/:id', removeMovie);
router.post('/', addMovie);
router.put('/:id', editMovie)

export default router;