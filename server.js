const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' })); // untuk base64 foto
app.use(express.static('public'));

// Setup folder uploads (opsional, tapi kita pakai base64 di database)
const upload = multer({ dest: 'uploads/' });

// Inisialisasi database SQLite
const db = new sqlite3.Database('./database.sqlite');

console.log('Database:', __dirname + '/database.sqlite');
// Buat tabel laporan jika belum ada
db.run(`
  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    jenis TEXT NOT NULL,
    jenis_display TEXT NOT NULL,
    deskripsi TEXT,
    foto_base64 TEXT,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    status TEXT DEFAULT 'diproses',
    created_at TEXT NOT NULL
  )
`);

db.serialize(() => {

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      jenis TEXT NOT NULL,
      jenis_display TEXT NOT NULL,
      deskripsi TEXT,
      foto_base64 TEXT,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      status TEXT DEFAULT 'diproses',
      created_at TEXT NOT NULL
    )
  `);

});

db.run(`
INSERT OR IGNORE INTO users
(username,password,role)
VALUES
('admin','admin123','admin')
`);

// ---------- API ENDPOINTS ----------

// GET semua laporan
app.get('/api/reports', (req, res) => {
  db.all('SELECT * FROM reports ORDER BY created_at DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// POST laporan baru
app.post('/api/reports', (req, res) => {
  const { id, jenis, jenis_display, deskripsi, fotoBase64, lat, lng, status, createdAt } = req.body;
  db.run(
    `INSERT INTO reports (id, jenis, jenis_display, deskripsi, foto_base64, lat, lng, status, created_at) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, jenis, jenis_display, deskripsi, fotoBase64, lat, lng, status, createdAt],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, id });
    }
  );
});

// UPDATE status laporan
app.put('/api/reports/:id', (req, res) => {
  const { status } = req.body;
  const { id } = req.params;
  db.run(`UPDATE reports SET status = ? WHERE id = ?`, [status, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

// DELETE laporan
app.delete('/api/reports/:id', (req, res) => {
  const { id } = req.params;
  db.run(`DELETE FROM reports WHERE id = ?`, id, function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

app.post('/api/register', (req, res) => {

  const { username, password } = req.body;

  db.run(
    `
    INSERT INTO users
    (username,password)
    VALUES (?,?)
    `,
    [username, password],
    function(err){

      if(err){
        return res.status(400).json({
          success:false,
          message:'Username sudah digunakan'
        });
      }

      res.json({
        success:true
      });
    }
  );

});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`✅ Green Alert backend running at http://localhost:${PORT}`);
});

app.post('/api/login', (req, res) => {

  const { username, password } = req.body;

  db.get(
    `
    SELECT *
    FROM users
    WHERE username=?
    AND password=?
    `,
    [username,password],

    (err,row)=>{

      if(err){
        return res.status(500).json({
          success:false
        });
      }

      if(!row){
        return res.status(401).json({
          success:false,
          message:'Login gagal'
        });
      }

      res.json({
        success:true,
        username:row.username,
        role:row.role
      });

    }
  );

});

app.get('/api/users', (req,res)=>{

  db.all(
    `
    SELECT
      id,
      username,
      role,
      created_at
    FROM users
    ORDER BY id DESC
    `,
    (err,rows)=>{

      if(err){
        return res.status(500).json({
          error:err.message
        });
      }

      res.json(rows);

    }
  );

});