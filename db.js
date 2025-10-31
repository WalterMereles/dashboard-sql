// db.js
import pg from "pg";
const { Pool } = pg;

// Configura con tus datos
export const pool = new Pool({
  host: "localhost",
  user: "postgres",
  password: "postgres",
  database: "control",
  port: 5432,
});
