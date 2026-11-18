import { Router } from "express";
import { getMovies, getMovie, removeMovie } from "../controllers/movie-controller.js";

const router = Router();

router.get('/', getMovies);
router.get('/:id', getMovie);
router.delete('/:id', removeMovie);

export default router;