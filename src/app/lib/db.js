
import mysql from 'mysql2/promise';

const poolConfig = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
};

const globalForMySQL = globalThis;

const db = globalForMySQL.mysqlPool || mysql.createPool(poolConfig);

if (process.env.NODE_ENV !== 'production') {
  globalForMySQL.mysqlPool = db;
}

export default db;
