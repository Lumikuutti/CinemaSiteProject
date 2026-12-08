import mysql from 'mysql2/promise';

// Create a promise-based MySQL connection pool configured via environment variables
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Queue incoming queries instead of failing immediately when all 5 pooled connections are busy
  waitForConnections: true,
  connectionLimit: 5,
});

export default pool;