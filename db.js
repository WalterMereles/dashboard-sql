// db.js
import pg from "pg";
const { Pool } = pg;

// Configura con tus datos
export const pool = new Pool({
  host: "192.168.11.120",
  user: "postgres",
  password: "postgres16",
  database: "control",
  port: 5432,
});
