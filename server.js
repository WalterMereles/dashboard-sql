import express from "express";
import { createServer } from "http";
import { Pool } from "pg";
import bodyParser from "body-parser";
import cors from "cors";

const app = express();
const http = createServer(app);
const PORT = process.env.PORT || 3000;

// 🧩 Configuración PostgreSQL
const pool = new Pool({
  user: "postgres",
  host: "192.168.11.120",
  database: "control",
  password: "postgres16",
  port: 5432
});

// Middlewares
app.use(cors());
app.use(bodyParser.json());
app.use(express.static("public"));

// 🧠 Endpoint general de consultas
app.post("/api/query", async (req, res) => {
  const { tipo, params, cliente } = req.body;

  try {
    let query = "";
    let queryParams = [];

    switch (tipo) {
      // Consulta libre
      case "custom":
        query = req.body.query;
        queryParams = req.body.params || [];
        break;

      // Conteo general
      case "count_totales":
        query = `
          SELECT 
            COUNT(*) FILTER (WHERE retornado = true) AS retornados,
            COUNT(*) FILTER (WHERE retornado = false) AS no_retor,
            COUNT(*) FILTER (WHERE roto = true) AS rotos
          FROM control_procesados.archivos;
        `;
        break;

      // Conteo por cliente
      case "count_cliente":
        if (!cliente) return res.json([]);
        query = `
          SELECT 
            COUNT(*) FILTER (WHERE retornado = true) AS retornados,
            COUNT(*) FILTER (WHERE retornado = false) AS no_retor,
            COUNT(*) FILTER (WHERE roto = true) AS rotos
          FROM control_procesados.archivos
          WHERE raiz = $1;
        `;
        queryParams = [cliente];
        break;

      // 🔹 Total de páginas por cliente
      case "paginas_por_cliente":
        query = `
          SELECT raiz AS cliente, SUM(paginas::INTEGER) AS total_paginas
          FROM control_procesados.archivos
          WHERE paginas ~ '^[0-9]+$'
          GROUP BY raiz
          ORDER BY raiz;
        `;
        break;

      // --- Búsquedas específicas ---
      case "retornado_por_fecha":
        query = `
          SELECT * FROM control_procesados.archivos 
          WHERE retornado = $1 AND carpeta_fecha = $2;
        `;
        queryParams = [params.retornado, params.carpeta_fecha];
        break;

      case "por_fecha":
        query = `SELECT * FROM control_procesados.archivos WHERE carpeta_fecha = $1;`;
        queryParams = [params.carpeta_fecha];
        break;

      case "por_uuid_pdf":
        query = `SELECT * FROM control_procesados.archivos WHERE uuid_pdf = $1;`;
        queryParams = [params.uuid_pdf];
        break;

      case "por_nombrerenombrado":
        query = `SELECT * FROM control_procesados.archivos WHERE nombrerenombrado = $1;`;
        queryParams = [params.nombrerenombrado];
        break;

      case "por_cliente":
        query = `SELECT * FROM control_procesados.archivos WHERE raiz = $1;`;
        queryParams = [params.cliente];
        break;

      case "por_formulario":
        query = `SELECT * FROM control_procesados.archivos WHERE formulario = $1;`;
        queryParams = [params.formulario];
        break;

      case "formulario_cliente":
        query = `
          SELECT * FROM control_procesados.archivos 
          WHERE formulario = $1 AND raiz = $2;
        `;
        queryParams = [params.formulario, params.cliente];
        break;

      case "formulario_cliente_fecha":
        query = `
          SELECT * FROM control_procesados.archivos 
          WHERE formulario = $1 AND raiz = $2 AND carpeta_fecha = $3;
        `;
        queryParams = [params.formulario, params.cliente, params.carpeta_fecha];
        break;

      // 🔹 NUEVO: Reporte de retornos por carpeta_fecha
      case "retornos_por_carpeta":
        query = `
          SELECT 
            raiz AS cliente,
            formulario,
            carpeta_fecha,
            COUNT(*) AS total_procesados,
            COUNT(*) FILTER (WHERE retornado = true) AS retornados,
            COUNT(*) FILTER (WHERE retornado = false OR retornado IS NULL) AS falta_retorno
          FROM control_procesados.archivos
          WHERE 1=1
        `;
        
        queryParams = [];
        let i = 0;

        if (params?.cliente) {
          i++;
          query += ` AND raiz = $${i}`;
          queryParams.push(params.cliente);
        }

        if (params?.formulario) {
          i++;
          query += ` AND formulario = $${i}`;
          queryParams.push(params.formulario);
        }

        if (params?.carpeta_fecha) {
          i++;
          query += ` AND carpeta_fecha = $${i}`;
          queryParams.push(params.carpeta_fecha);
        }

        query += `
          GROUP BY raiz, formulario, carpeta_fecha
          ORDER BY carpeta_fecha DESC, raiz, formulario;
        `;
        break;

      // 🔹 NUEVO: Catálogo de formularios y carpetas_fecha
      case "catalogos":
        const formulariosQuery = `
          SELECT DISTINCT formulario 
          FROM control_procesados.archivos 
          WHERE formulario IS NOT NULL AND formulario <> ''
          ORDER BY formulario;
        `;
        const carpetasQuery = `
          SELECT DISTINCT carpeta_fecha 
          FROM control_procesados.archivos 
          WHERE carpeta_fecha IS NOT NULL AND carpeta_fecha <> ''
          ORDER BY carpeta_fecha DESC;
        `;

        const [formResult, carpetaResult] = await Promise.all([
          pool.query(formulariosQuery),
          pool.query(carpetasQuery)
        ]);

        return res.json({
          formularios: formResult.rows.map(r => r.formulario),
          carpetas: carpetaResult.rows.map(r => r.carpeta_fecha)
        });

      default:
        return res.json([]);
    }

    const result = await pool.query(query, queryParams);
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error ejecutando query:", err);
    res.status(500).json({ error: err.message });
  }
});

// 🚀 Arrancar servidor
http.listen(PORT, () =>
  console.log(`✅ Servidor corriendo en http://localhost:${PORT}`)
);
