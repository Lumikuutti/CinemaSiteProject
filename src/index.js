import 'dotenv/config';
import express from 'express';
import movieRouter from './routes/movie-router.js';
import userRouter from './routes/user-router.js';
import showingRouter from './routes/showing-router.js';
import orderRouter from './routes/order-router.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Parse incoming JSON payloads and serve static frontend and uploaded media files
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Mount REST API feature routers
app.use('/api/movies', movieRouter);
app.use('/api/users', userRouter);
app.use('/api/showings', showingRouter);
app.use('/api/orders', orderRouter);

// Global fallback error handler for unhandled middleware/route exceptions
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));