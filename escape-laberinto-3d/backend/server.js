import express from "express";
import mysql from "mysql2/promise";
import { createServer } from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";

dotenv.config();
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

app.use(express.json());

// CORS para permitir conexiones desde el frontend
app.use(cors({
  origin: ["http://localhost", "http://127.0.0.1", "file://"],
  credentials: true
}));

// Resolver __dirname en módulos ES
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Conexión MySQL inicial SIN database para crearla si no existe
const db = await mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  multipleStatements: true
});

// Ejecutar schema.sql al levantar para asegurar BD y tablas
try {
  const schemaPath = path.resolve(__dirname, "../database/schema.sql");
  const schemaSql = await fs.readFile(schemaPath, "utf8");
  await db.query(schemaSql);
  // Cambiar al esquema configurado
  await db.changeUser({ database: process.env.DB_NAME });
  console.log("Esquema verificado/aplicado y base de datos seleccionada");
} catch (error) {
  console.error("Error aplicando schema.sql:", error.message);
}

// Seed de datos de prueba si no existen usuarios
try {
  const [countRows] = await db.query("SELECT COUNT(*) AS c FROM users");
  if ((countRows?.[0]?.c ?? 0) === 0) {
    console.log("Sembrando datos de prueba...");
    const [u1] = await db.query(
      "INSERT INTO users (username, password) VALUES (?, ?)",
      ["player1", ""]
    );
    const [u2] = await db.query(
      "INSERT INTO users (username, password) VALUES (?, ?)",
      ["player2", ""]
    );
    await db.query(
      "INSERT INTO scores (user_id, level, time_taken, score) VALUES (?, ?, ?, ?), (?, ?, ?, ?)",
      [
        u1.insertId, "1-1", 42.5, 9000,
        u2.insertId, "1-2", 37.2, 12345
      ]
    );
    console.log("Datos de prueba insertados");
  }
} catch (error) {
  console.error("Error en seed de datos:", error.message);
}

// Ruta básica
app.get("/", (req, res) => res.send("Escape 3D API funcionando 🚀"));

// CRUD básico de usuarios para prueba
app.get("/users", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, username, created_at FROM users ORDER BY id DESC"
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/users", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res
        .status(400)
        .json({ error: "username y password requeridos" });
    }
    await db.query("INSERT INTO users (username, password) VALUES (?, ?)", [
      username,
      password
    ]);
    res.status(201).json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Ruta de prueba: scores
app.get("/scores", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.id, u.username, s.level, s.time_taken, s.score, s.created_at
       FROM scores s
       LEFT JOIN users u ON u.id = s.user_id
       ORDER BY s.created_at DESC
       LIMIT 50`
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Registrar puntuaciones
app.post("/scores", async (req, res) => {
  try {
    const { username, level, time_taken, score } = req.body;
    if (!username || !level || time_taken == null || score == null) {
      return res.status(400).json({
        error: "username, level, time_taken y score son requeridos"
      });
    }
    // Asegurar usuario
    const [users] = await db.query("SELECT id FROM users WHERE username = ?", [
      username
    ]);
    let userId = users[0]?.id;
    if (!userId) {
      const [result] = await db.query(
        "INSERT INTO users (username, password) VALUES (?, ?)",
        [username, ""]
      );
      userId = result.insertId;
    }
    // Insertar score
    await db.query(
      "INSERT INTO scores (user_id, level, time_taken, score) VALUES (?, ?, ?, ?)",
      [userId, level, time_taken, score]
    );
    res.status(201).json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Sockets multijugador
io.on("connection", (socket) => {
  console.log("Jugador conectado:", socket.id);
  
  // Manejar movimiento del jugador
  socket.on("playerMove", (data) => {
    // Reenviar a todos los otros jugadores
    socket.broadcast.emit("playerData", {
      id: socket.id,
      position: data.position,
      rotation: data.rotation,
      timestamp: data.timestamp
    });
    
    // Confirmar movimiento al jugador que lo envió
    socket.emit("movementConfirmed", data);
  });
  
  // Manejar desconexión
  socket.on("disconnect", () => {
    console.log("Jugador desconectado:", socket.id);
    // Notificar a otros jugadores
    socket.broadcast.emit("playerDisconnected", socket.id);
  });
});

// Iniciar servidor
httpServer.listen(process.env.PORT || 3000, () => {
  console.log("Servidor corriendo en puerto 3000");
});
