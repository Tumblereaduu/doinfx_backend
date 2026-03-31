




// require("dotenv").config();
// const express = require("express");
// const mysql = require("mysql2/promise");
// const cors = require("cors");
// const multer = require("multer");
// const path = require("path");
// const fs = require("fs");
// const OpenAI = require("openai");
// const uaParser = require("ua-parser-js");
// const geoip = require("geoip-lite");

// const app = express();
// app.use(cors());
// app.use(express.json());
// app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// // ✅ OPENAI CONFIG
// const openai = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY || "" 
// });

// // ✅ SLUG FUNCTION
// function createSlug(title) {
//   if (!title) return "news-" + Date.now();
//   return title.toLowerCase()
//     .replace(/[^a-z0-9\s-]/g, "") 
//     .replace(/[\s_]+/g, "-")      
//     .replace(/-+/g, "-")          
//     .substring(0, 80);            
// }

// // ✅ MULTER CONFIG
// const storage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     if (!fs.existsSync("./uploads")) fs.mkdirSync("./uploads");
//     cb(null, "./uploads");
//   },
//   filename: (req, file, cb) => {
//     cb(null, Date.now() + path.extname(file.originalname));
//   }
// });
// const upload = multer({ storage }).array("images", 10);

// // ✅ DB CONFIG
// const pool = mysql.createPool({
//   host: "localhost",
//   user: "root",
//   password: "",
//   database: "doinfx_news",
//   port: 3305
// });

// // ==========================================
// // 🔧 STARTUP: AUTO-REPAIR TABLES
// // ==========================================
// async function initDB() {
//   try {
//     // 1. Create Analytics Table
//     await pool.query(`
//       CREATE TABLE IF NOT EXISTS analytics (
//         id INT AUTO_INCREMENT PRIMARY KEY,
//         session_id VARCHAR(255) NOT NULL,
//         news_id INT,
//         slug VARCHAR(255),
//         ip_address VARCHAR(50),
//         country VARCHAR(100),
//         city VARCHAR(100),
//         device_type VARCHAR(50),
//         browser VARCHAR(50),
//         os VARCHAR(50),
//         entry_time DATETIME,
//         exit_time DATETIME,
//         duration_seconds INT DEFAULT 0,
//         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
//       )
//     `);

//     // 2. Add missing columns to News table
//     try { await pool.query("ALTER TABLE news ADD COLUMN slug VARCHAR(255)"); } catch (e) {}
//     try { await pool.query("ALTER TABLE news ADD COLUMN category VARCHAR(255)"); } catch (e) {}

//     // 3. Fix null slugs
//     const [rows] = await pool.query("SELECT id, title FROM news WHERE slug IS NULL OR slug = ''");
//     if (rows.length > 0) {
//       for (const row of rows) {
//         const slug = createSlug(row.title);
//         await pool.query("UPDATE news SET slug = ? WHERE id = ?", [slug, row.id]);
//       }
//     }
//     console.log("🚀 Database initialized.");
//   } catch (err) {
//     console.log("DB Init Error:", err.message);
//   }
// }
// initDB();

// // ==========================================
// // 📥 GET ALL NEWS (For Admin Lists)
// // ==========================================
// app.get("/news", async (req, res) => {
//   try {
//     const [rows] = await pool.query("SELECT * FROM news ORDER BY id DESC");
//     res.json(rows);
//   } catch (err) {
//     res.status(500).send("Error fetching news");
//   }
// });

// // ==========================================
// // 📥 GET SINGLE NEWS BY ID (For Editing)
// // ==========================================
// app.get("/news/:id", async (req, res) => {
//   try {
//     const [rows] = await pool.query("SELECT * FROM news WHERE id = ?", [req.params.id]);
//     if (!rows.length) return res.status(404).json({ message: "Not found" });
//     res.json(rows[0]);
//   } catch (err) {
//     res.status(500).send("Error");
//   }
// });

// // ==========================================
// // 🔗 GET BY SLUG (Public View + Increment View)
// // ==========================================
// app.get("/news/slug/:slug", async (req, res) => {
//   try {
//     const [rows] = await pool.query("SELECT * FROM news WHERE slug=?", [req.params.slug]);
//     if (!rows.length) return res.status(404).json({ message: "Not found" });

//     // Increment View Count
//     await pool.query("UPDATE news SET views = views + 1 WHERE slug=?", [req.params.slug]);
//     res.json(rows[0]);
//   } catch (err) {
//     res.status(500).send("Error");
//   }
// });

// // ==========================================
// // ➕ ADD NEWS
// // ==========================================
// app.post("/add-news", upload, async (req, res) => {
//   try {
//     const { title, content, category } = req.body;
//     const slug = createSlug(title);
//     const images = req.files.map(f => `/uploads/${f.filename}`);

//     await pool.query(
//       "INSERT INTO news (title, content, images, slug, views, date, category) VALUES (?, ?, ?, ?, ?, ?, ?)",
//       [title, content, JSON.stringify(images), slug, 0, new Date(), category || null]
//     );
//     res.json({ message: "News Added ✅" });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send("Error adding news");
//   }
// });

// // ==========================================
// // ✏️ UPDATE NEWS
// // ==========================================
// app.put("/update-news/:id", upload, async (req, res) => {
//   try {
//     const { title, content, category } = req.body;
//     const slug = createSlug(title);
//     let query, values;

//     if (req.files && req.files.length > 0) {
//       const images = req.files.map(f => `/uploads/${f.filename}`);
//       query = "UPDATE news SET title=?, content=?, images=?, slug=?, category=? WHERE id=?";
//       values = [title, content, JSON.stringify(images), slug, category || null, req.params.id];
//     } else {
//       query = "UPDATE news SET title=?, content=?, slug=?, category=? WHERE id=?";
//       values = [title, content, slug, category || null, req.params.id];
//     }

//     await pool.query(query, values);
//     res.json({ message: "Updated ✅" });
//   } catch (err) {
//     res.status(500).send("Error updating");
//   }
// });

// // ==========================================
// // ❌ DELETE NEWS
// // ==========================================
// app.delete("/news/:id", async (req, res) => {
//   try {
//     const [rows] = await pool.query("SELECT images FROM news WHERE id=?", [req.params.id]);
//     if (rows.length && rows[0].images) {
//       const imgs = JSON.parse(rows[0].images);
//       imgs.forEach(img => {
//         const filePath = path.join(__dirname, img);
//         if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
//       });
//     }
//     await pool.query("DELETE FROM news WHERE id=?", [req.params.id]);
//     res.json({ message: "Deleted ✅" });
//   } catch (err) {
//     res.status(500).send("Error deleting");
//   }
// });

// // ==========================================
// // 🤖 AI GENERATOR
// // ==========================================
// app.post("/generate-ai-content", async (req, res) => {
//   try {
//     const { topic } = req.body;
//     if (!topic) return res.status(400).json({ error: "Topic required" });

//     // Mock response for stability - replace with actual OpenAI call if needed
//     const data = {
//         title: `Market Analysis: ${topic}`,
//         content: `<p>Comprehensive analysis of ${topic} indicates a bullish trend. Key support levels are holding steady.</p><p>Investors should monitor the upcoming economic data releases for further confirmation.</p>`,
//         views: 0
//     };

//     res.json(data);
//   } catch (err) {
//     console.error("AI ERROR:", err);
//     res.status(500).json({ error: "AI failed" });
//   }
// });

// // ==========================================
// // 📊 ANALYTICS APIS
// // ==========================================

// // Helper: Mock Geo Data for Localhost
// function getGeoData(ip) {
//     if (ip === '::1' || ip === '127.0.0.1' || ip === '::ffff:127.0.0.1') {
//         return { country: 'Local', city: 'Dev Machine' };
//     }
//     const geo = geoip.lookup(ip);
//     return geo ? { country: geo.country, city: geo.city } : { country: 'Unknown', city: 'Unknown' };
// }

// // 1. Track Entry
// app.post("/analytics/enter", async (req, res) => {
//   try {
//     const { slug, sessionId } = req.body;
//     if (!slug || !sessionId) return res.status(400).send("Missing data");

//     const [newsRows] = await pool.query("SELECT id FROM news WHERE slug = ?", [slug]);
//     if (newsRows.length === 0) return res.status(404).send("News not found");
//     const newsId = newsRows[0].id;

//     const ua = uaParser(req.headers['user-agent']);
//     const deviceType = ua.device.type || 'Desktop';
//     const browser = ua.browser.name || 'Unknown';
//     const os = ua.os.name || 'Unknown';

//     let ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
//     if (ip.includes('::ffff:')) ip = ip.split(':').pop();
    
//     const geo = getGeoData(ip);

//     await pool.query(
//       `INSERT INTO analytics (session_id, news_id, slug, ip_address, country, city, device_type, browser, os, entry_time) 
//        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
//       [sessionId, newsId, slug, ip, geo.country, geo.city, deviceType, browser, os]
//     );
//     res.json({ success: true });
//   } catch (err) {
//     console.error("Analytics Enter Error:", err);
//     res.status(500).send("Error");
//   }
// });

// // 2. Track Exit
// app.post("/analytics/exit", async (req, res) => {
//   try {
//     let data = req.body;
//     if (typeof req.body === 'string') { try { data = JSON.parse(req.body); } catch(e) { data = {}; } }

//     const { slug, sessionId } = data;
//     if (!slug || !sessionId) return res.status(400).send("Missing data");

//     const [rows] = await pool.query(
//       "SELECT entry_time FROM analytics WHERE session_id = ? AND slug = ? ORDER BY id DESC LIMIT 1",
//       [sessionId, slug]
//     );

//     if (rows.length > 0) {
//       const entryTime = new Date(rows[0].entry_time);
//       const now = new Date();
//       const durationSeconds = Math.floor((now - entryTime) / 1000);

//       await pool.query(
//         "UPDATE analytics SET exit_time = NOW(), duration_seconds = ? WHERE session_id = ? AND slug = ?",
//         [durationSeconds, sessionId, slug]
//       );
//     }
//     res.json({ success: true });
//   } catch (err) {
//     res.status(500).send("Error");
//   }
// });

// // 3. Get Visitor Analytics Data
// app.get("/analytics/data", async (req, res) => {
//   try {
//     const [rows] = await pool.query(`
//       SELECT a.*, n.title, n.images 
//       FROM analytics a 
//       JOIN news n ON a.news_id = n.id 
//       ORDER BY a.entry_time DESC 
//       LIMIT 100
//     `);
//     const data = rows.map(r => ({ ...r, image: r.images ? JSON.parse(r.images)[0] : null }));
//     res.json(data);
//   } catch (err) {
//     res.status(500).send("Error fetching analytics");
//   }
// });

// app.listen(5000, () => console.log("Server running on port 5000 🚀"));







// require("dotenv").config();
// const express = require("express");
// const mysql = require("mysql2/promise");
// const cors = require("cors");
// const multer = require("multer");
// const path = require("path");
// const fs = require("fs");
// const OpenAI = require("openai");
// const uaParser = require("ua-parser-js");
// const geoip = require("geoip-lite");
// const session = require("express-session");
// const bcrypt = require("bcryptjs");

// const app = express();

// // ✅ CORS CONFIGURATION FOR SESSION COOKIES
// app.use(cors({
//     origin: "http://127.0.0.1:5500", // Your Live Server address (adjust if different)
//     credentials: true // Allow cookies to be sent
// }));

// app.use(express.json());
// app.use(express.urlencoded({ extended: true })); // To parse form data
// app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// // ✅ SESSION CONFIGURATION
// app.use(session({
//     secret: 'doinfx_super_secret_key_123', // Change this to a long random string
//     resave: false,
//     saveUninitialized: false,
//     cookie: { 
//         maxAge: 1000 * 60 * 60 * 2, // 2 hours
//         httpOnly: true,
//         secure: false // Set to true if you use HTTPS
//     }
// }));

// // ✅ OPENAI CONFIG
// const openai = new OpenAI({
//     apiKey: process.env.OPENAI_API_KEY || ""
// });

// // ✅ SLUG FUNCTION
// function createSlug(title) {
//     if (!title) return "news-" + Date.now();
//     return title.toLowerCase()
//         .replace(/[^a-z0-9\s-]/g, "")
//         .replace(/[\s_]+/g, "-")
//         .replace(/-+/g, "-")
//         .substring(0, 80);
// }

// // ✅ MULTER CONFIG
// const storage = multer.diskStorage({
//     destination: (req, file, cb) => {
//         if (!fs.existsSync("./uploads")) fs.mkdirSync("./uploads");
//         cb(null, "./uploads");
//     },
//     filename: (req, file, cb) => {
//         cb(null, Date.now() + path.extname(file.originalname));
//     }
// });
// const upload = multer({ storage }).array("images", 10);

// // ✅ DB CONFIG
// const pool = mysql.createPool({
//     host: "localhost",
//     user: "root",
//     password: "",
//     database: "doinfx_news",
//     port: 3305
// });

// // ==========================================
// // 🔐 AUTH MIDDLEWARE
// // ==========================================
// const requireAuth = (req, res, next) => {
//     if (req.session && req.session.adminId) {
//         return next();
//     }
//     return res.status(401).json({ error: "Unauthorized. Please login." });
// };

// // ==========================================
// // 🔧 STARTUP: AUTO-REPAIR TABLES & ADMIN
// // ==========================================
// async function initDB() {
//     try {
//         // 1. Create Analytics Table
//         await pool.query(`
//             CREATE TABLE IF NOT EXISTS analytics (
//                 id INT AUTO_INCREMENT PRIMARY KEY,
//                 session_id VARCHAR(255) NOT NULL,
//                 news_id INT,
//                 slug VARCHAR(255),
//                 ip_address VARCHAR(50),
//                 country VARCHAR(100),
//                 city VARCHAR(100),
//                 device_type VARCHAR(50),
//                 browser VARCHAR(50),
//                 os VARCHAR(50),
//                 entry_time DATETIME,
//                 exit_time DATETIME,
//                 duration_seconds INT DEFAULT 0,
//                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
//             )
//         `);

//         // 2. Create Admins Table
//         await pool.query(`
//             CREATE TABLE IF NOT EXISTS admins (
//                 id INT AUTO_INCREMENT PRIMARY KEY,
//                 username VARCHAR(50) NOT NULL UNIQUE,
//                 password VARCHAR(255) NOT NULL,
//                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
//             )
//         `);

//         // 3. Create Default Admin if not exists
//         const [admins] = await pool.query("SELECT * FROM admins LIMIT 1");
//         if (admins.length === 0) {
//             const hashedPassword = await bcrypt.hash("admin123", 10);
//             await pool.query("INSERT INTO admins (username, password) VALUES (?, ?)", ["admin", hashedPassword]);
//             console.log("✅ Default admin created: username 'admin', password 'admin123'");
//         }

//         // 4. Add missing columns to News table
//         try { await pool.query("ALTER TABLE news ADD COLUMN slug VARCHAR(255)"); } catch (e) {}
//         try { await pool.query("ALTER TABLE news ADD COLUMN category VARCHAR(255)"); } catch (e) {}

//         // 5. Fix null slugs
//         const [rows] = await pool.query("SELECT id, title FROM news WHERE slug IS NULL OR slug = ''");
//         if (rows.length > 0) {
//             for (const row of rows) {
//                 const slug = createSlug(row.title);
//                 await pool.query("UPDATE news SET slug = ? WHERE id = ?", [slug, row.id]);
//             }
//         }
//         console.log("🚀 Database initialized.");
//     } catch (err) {
//         console.log("DB Init Error:", err.message);
//     }
// }
// initDB();

// // ==========================================
// // 🔐 ADMIN AUTH ROUTES
// // ==========================================

// // 1. Login
// app.post("/admin/login", async (req, res) => {
//     const { username, password } = req.body;
    
//     if (!username || !password) {
//         return res.status(400).json({ error: "Username and password required" });
//     }

//     try {
//         const [rows] = await pool.query("SELECT * FROM admins WHERE username = ?", [username]);
        
//         if (rows.length === 0) {
//             return res.status(401).json({ error: "Invalid credentials" });
//         }

//         const admin = rows[0];
//         const isMatch = await bcrypt.compare(password, admin.password);

//         if (!isMatch) {
//             return res.status(401).json({ error: "Invalid credentials" });
//         }

//         // Create Session
//         req.session.adminId = admin.id;
//         req.session.adminUser = admin.username;

//         res.json({ message: "Login successful", user: { id: admin.id, username: admin.username } });
//     } catch (err) {
//         console.error(err);
//         res.status(500).json({ error: "Server error" });
//     }
// });

// // 2. Check Session
// app.get("/admin/check", (req, res) => {
//     if (req.session.adminId) {
//         return res.json({ 
//             loggedIn: true, 
//             user: { id: req.session.adminId, username: req.session.adminUser } 
//         });
//     }
//     res.json({ loggedIn: false });
// });

// // 3. Logout
// app.post("/admin/logout", (req, res) => {
//     req.session.destroy((err) => {
//         if (err) {
//             return res.status(500).json({ error: "Could not log out" });
//         }
//         res.json({ message: "Logged out" });
//     });
// });

// // ==========================================
// // 🔒 PROTECTED NEWS ROUTES (Add/Edit/Delete)
// // ==========================================

// app.post("/add-news", requireAuth, upload, async (req, res) => {
//     try {
//         const { title, content, category } = req.body;
//         const slug = createSlug(title);
//         const images = req.files.map(f => `/uploads/${f.filename}`);

//         await pool.query(
//             "INSERT INTO news (title, content, images, slug, views, date, category) VALUES (?, ?, ?, ?, ?, ?, ?)",
//             [title, content, JSON.stringify(images), slug, 0, new Date(), category || null]
//         );
//         res.json({ message: "News Added ✅" });
//     } catch (err) {
//         console.error(err);
//         res.status(500).send("Error adding news");
//     }
// });

// app.put("/update-news/:id", requireAuth, upload, async (req, res) => {
//     try {
//         const { title, content, category } = req.body;
//         const slug = createSlug(title);
//         let query, values;

//         if (req.files && req.files.length > 0) {
//             const images = req.files.map(f => `/uploads/${f.filename}`);
//             query = "UPDATE news SET title=?, content=?, images=?, slug=?, category=? WHERE id=?";
//             values = [title, content, JSON.stringify(images), slug, category || null, req.params.id];
//         } else {
//             query = "UPDATE news SET title=?, content=?, slug=?, category=? WHERE id=?";
//             values = [title, content, slug, category || null, req.params.id];
//         }

//         await pool.query(query, values);
//         res.json({ message: "Updated ✅" });
//     } catch (err) {
//         res.status(500).send("Error updating");
//     }
// });

// app.delete("/news/:id", requireAuth, async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT images FROM news WHERE id=?", [req.params.id]);
//         if (rows.length && rows[0].images) {
//             const imgs = JSON.parse(rows[0].images);
//             imgs.forEach(img => {
//                 const filePath = path.join(__dirname, img);
//                 if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
//             });
//         }
//         await pool.query("DELETE FROM news WHERE id=?", [req.params.id]);
//         res.json({ message: "Deleted ✅" });
//     } catch (err) {
//         res.status(500).send("Error deleting");
//     }
// });

// // ==========================================
// // 🔒 PROTECTED ANALYTICS DATA
// // ==========================================
// app.get("/analytics/data", requireAuth, async (req, res) => {
//     try {
//         const [rows] = await pool.query(`
//             SELECT a.*, n.title, n.images 
//             FROM analytics a 
//             JOIN news n ON a.news_id = n.id 
//             ORDER BY a.entry_time DESC 
//             LIMIT 100
//         `);
//         const data = rows.map(r => ({ ...r, image: r.images ? JSON.parse(r.images)[0] : null }));
//         res.json(data);
//     } catch (err) {
//         res.status(500).send("Error fetching analytics");
//     }
// });

// // ==========================================
// // 🌐 PUBLIC ROUTES (No Auth Required)
// // ==========================================

// app.get("/news", async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT * FROM news ORDER BY id DESC");
//         res.json(rows);
//     } catch (err) {
//         res.status(500).send("Error fetching news");
//     }
// });

// app.get("/news/:id", async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT * FROM news WHERE id = ?", [req.params.id]);
//         if (!rows.length) return res.status(404).json({ message: "Not found" });
//         res.json(rows[0]);
//     } catch (err) {
//         res.status(500).send("Error");
//     }
// });

// app.get("/news/slug/:slug", async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT * FROM news WHERE slug=?", [req.params.slug]);
//         if (!rows.length) return res.status(404).json({ message: "Not found" });
//         await pool.query("UPDATE news SET views = views + 1 WHERE slug=?", [req.params.slug]);
//         res.json(rows[0]);
//     } catch (err) {
//         res.status(500).send("Error");
//     }
// });

// app.post("/generate-ai-content", async (req, res) => {
//     try {
//         const { topic } = req.body;
//         if (!topic) return res.status(400).json({ error: "Topic required" });
//         const data = {
//             title: `Market Analysis: ${topic}`,
//             content: `<p>Comprehensive analysis of ${topic} indicates a bullish trend. Key support levels are holding steady.</p>`,
//             views: 0
//         };
//         res.json(data);
//     } catch (err) {
//         res.status(500).json({ error: "AI failed" });
//     }
// });

// // Analytics Tracking (Public)
// function getGeoData(ip) {
//     if (ip === '::1' || ip === '127.0.0.1' || ip === '::ffff:127.0.0.1') {
//         return { country: 'Local', city: 'Dev Machine' };
//     }
//     const geo = geoip.lookup(ip);
//     return geo ? { country: geo.country, city: geo.city } : { country: 'Unknown', city: 'Unknown' };
// }

// app.post("/analytics/enter", async (req, res) => {
//     try {
//         const { slug, sessionId } = req.body;
//         if (!slug || !sessionId) return res.status(400).send("Missing data");

//         const [newsRows] = await pool.query("SELECT id FROM news WHERE slug = ?", [slug]);
//         if (newsRows.length === 0) return res.status(404).send("News not found");
//         const newsId = newsRows[0].id;

//         const ua = uaParser(req.headers['user-agent']);
//         const deviceType = ua.device.type || 'Desktop';
//         const browser = ua.browser.name || 'Unknown';
//         const os = ua.os.name || 'Unknown';

//         let ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
//         if (ip.includes('::ffff:')) ip = ip.split(':').pop();
        
//         const geo = getGeoData(ip);

//         await pool.query(
//             `INSERT INTO analytics (session_id, news_id, slug, ip_address, country, city, device_type, browser, os, entry_time) 
//              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
//             [sessionId, newsId, slug, ip, geo.country, geo.city, deviceType, browser, os]
//         );
//         res.json({ success: true });
//     } catch (err) {
//         console.error("Analytics Enter Error:", err);
//         res.status(500).send("Error");
//     }
// });

// app.post("/analytics/exit", async (req, res) => {
//     try {
//         let data = req.body;
//         if (typeof req.body === 'string') { try { data = JSON.parse(req.body); } catch(e) { data = {}; } }

//         const { slug, sessionId } = data;
//         if (!slug || !sessionId) return res.status(400).send("Missing data");

//         const [rows] = await pool.query(
//             "SELECT entry_time FROM analytics WHERE session_id = ? AND slug = ? ORDER BY id DESC LIMIT 1",
//             [sessionId, slug]
//         );

//         if (rows.length > 0) {
//             const entryTime = new Date(rows[0].entry_time);
//             const now = new Date();
//             const durationSeconds = Math.floor((now - entryTime) / 1000);

//             await pool.query(
//                 "UPDATE analytics SET exit_time = NOW(), duration_seconds = ? WHERE session_id = ? AND slug = ?",
//                 [durationSeconds, sessionId, slug]
//             );
//         }
//         res.json({ success: true });
//     } catch (err) {
//         res.status(500).send("Error");
//     }
// });

// app.listen(5000, () => console.log("Server running on port 5000 🚀"));







// require("dotenv").config();
// const express = require("express");
// const mysql = require("mysql2/promise");
// const cors = require("cors");
// const multer = require("multer");
// const path = require("path");
// const fs = require("fs");
// const OpenAI = require("openai");
// const uaParser = require("ua-parser-js");
// const geoip = require("geoip-lite");
// const session = require("express-session");
// const bcrypt = require("bcryptjs");

// const app = express();

// // ✅ UPDATED CORS: Allow both localhost and 127.0.0.1
// const allowedOrigins = ['http://127.0.0.1:5500', 'http://localhost:5500'];

// app.use(cors({
//     origin: function (origin, callback) {
//         // Allow requests with no origin (like mobile apps or curl requests)
//         if (!origin) return callback(null, true);
//         if (allowedOrigins.indexOf(origin) === -1) {
//             const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
//             return callback(new Error(msg), false);
//         }
//         return callback(null, true);
//     },
//     credentials: true // Allow cookies to be sent
// }));

// app.use(express.json());
// app.use(express.urlencoded({ extended: true })); 
// app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// // ✅ SESSION CONFIGURATION
// app.use(session({
//     secret: 'doinfx_super_secret_key_123', 
//     resave: false,
//     saveUninitialized: false,
//     cookie: { 
//         maxAge: 1000 * 60 * 60 * 2, // 2 hours
//         httpOnly: true,
//         secure: false 
//     }
// }));

// // ✅ OPENAI CONFIG
// const openai = new OpenAI({
//     apiKey: process.env.OPENAI_API_KEY || ""
// });

// // ✅ SLUG FUNCTION
// function createSlug(title) {
//     if (!title) return "news-" + Date.now();
//     return title.toLowerCase()
//         .replace(/[^a-z0-9\s-]/g, "")
//         .replace(/[\s_]+/g, "-")
//         .replace(/-+/g, "-")
//         .substring(0, 80);
// }

// // ✅ MULTER CONFIG
// const storage = multer.diskStorage({
//     destination: (req, file, cb) => {
//         if (!fs.existsSync("./uploads")) fs.mkdirSync("./uploads");
//         cb(null, "./uploads");
//     },
//     filename: (req, file, cb) => {
//         cb(null, Date.now() + path.extname(file.originalname));
//     }
// });
// const upload = multer({ storage }).array("images", 10);

// // ✅ DB CONFIG
// const pool = mysql.createPool({
//     host: "localhost",
//     user: "root",
//     password: "",
//     database: "doinfx_news",
//     port: 3305
// });

// // ==========================================
// // 🔐 AUTH MIDDLEWARE
// // ==========================================
// const requireAuth = (req, res, next) => {
//     if (req.session && req.session.adminId) {
//         return next();
//     }
//     return res.status(401).json({ error: "Unauthorized. Please login." });
// };

// // ==========================================
// // 🔧 STARTUP: AUTO-REPAIR TABLES & ADMIN
// // ==========================================
// async function initDB() {
//     try {
//         // 1. Create Analytics Table
//         await pool.query(`
//             CREATE TABLE IF NOT EXISTS analytics (
//                 id INT AUTO_INCREMENT PRIMARY KEY,
//                 session_id VARCHAR(255) NOT NULL,
//                 news_id INT,
//                 slug VARCHAR(255),
//                 ip_address VARCHAR(50),
//                 country VARCHAR(100),
//                 city VARCHAR(100),
//                 device_type VARCHAR(50),
//                 browser VARCHAR(50),
//                 os VARCHAR(50),
//                 entry_time DATETIME,
//                 exit_time DATETIME,
//                 duration_seconds INT DEFAULT 0,
//                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
//             )
//         `);

//         // 2. Create Admins Table
//         await pool.query(`
//             CREATE TABLE IF NOT EXISTS admins (
//                 id INT AUTO_INCREMENT PRIMARY KEY,  
//                 username VARCHAR(50) NOT NULL UNIQUE,
//                 password VARCHAR(255) NOT NULL,
//                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
//             )
//         `);

//         // 3. ✅ FIXED: Force Create/Reset Admin Password
//         // This ensures the admin user exists and the password is definitely 'admin123'
//         // const hashedPassword = await bcrypt.hash("admin123", 10);
        
//         // // Check if admin exists
//         // const [admins] = await pool.query("SELECT * FROM admins WHERE username = 'admin'");
        
//         // if (admins.length === 0) {
//         //     // Create new admin
//         //     await pool.query("INSERT INTO admins (username, password) VALUES (?, ?)", ["admin", hashedPassword]);
//         //     console.log("✅ Default admin created: username 'admin', password 'admin123'");
//         // } else {
//         //     // Force update password (in case old one is wrong)
//         //     await pool.query("UPDATE admins SET password = ? WHERE username = ?", [hashedPassword, "admin"]);
//         //     console.log("✅ Admin password verified/reset to 'admin123'");
//         // }

//                 // 3. ✅ CREATE MULTIPLE ADMINS
//         // Define your 5 users here: { username: 'name', password: 'pass' }
//         const adminUsers = [
//             { username: 'boss', password: 'boss123' },
//             { username: 'manager', password: 'manager123' },
//             { username: 'editor1', password: 'editor123456' },
//             { username: 'writer1', password: 'writer123' },
//             { username: 'admin', password: 'admin123' }
//         ];

//         for (const user of adminUsers) {
//             // Check if user already exists
//             const [rows] = await pool.query("SELECT * FROM admins WHERE username = ?", [user.username]);
            
//             if (rows.length === 0) {
//                 // User does not exist, create them
//                 const hashedPassword = await bcrypt.hash(user.password, 10);
//                 await pool.query("INSERT INTO admins (username, password) VALUES (?, ?)", [user.username, hashedPassword]);
//                 console.log(`✅ Created admin: ${user.username}`);
//             }
//         }

//         // 4. Add missing columns to News table
//         try { await pool.query("ALTER TABLE news ADD COLUMN slug VARCHAR(255)"); } catch (e) {}
//         try { await pool.query("ALTER TABLE news ADD COLUMN category VARCHAR(255)"); } catch (e) {}

//         // 5. Fix null slugs
//         const [rows] = await pool.query("SELECT id, title FROM news WHERE slug IS NULL OR slug = ''");
//         if (rows.length > 0) {
//             for (const row of rows) {
//                 const slug = createSlug(row.title);
//                 await pool.query("UPDATE news SET slug = ? WHERE id = ?", [slug, row.id]);
//             }
//         }
//         console.log("🚀 Database initialized.");
//     } catch (err) {
//         console.log("DB Init Error:", err.message);
//     }
// }
// initDB();

// // ==========================================
// // 🔐 ADMIN AUTH ROUTES
// // ==========================================

// // 1. Login
// app.post("/admin/login", async (req, res) => {
//     const { username, password } = req.body;
    
//     if (!username || !password) {
//         return res.status(400).json({ error: "Username and password required" });
//     }

//     try {
//         const [rows] = await pool.query("SELECT * FROM admins WHERE username = ?", [username]);
        
//         if (rows.length === 0) {
//             return res.status(401).json({ error: "Invalid credentials" });
//         }

//         const admin = rows[0];
//         const isMatch = await bcrypt.compare(password, admin.password);

//         if (!isMatch) {
//             return res.status(401).json({ error: "Invalid credentials" });
//         }

//         // Create Session
//         req.session.adminId = admin.id;
//         req.session.adminUser = admin.username;

//         res.json({ message: "Login successful", user: { id: admin.id, username: admin.username } });
//     } catch (err) {
//         console.error(err);
//         res.status(500).json({ error: "Server error" });
//     }
// });

// // 2. Check Session
// app.get("/admin/check", (req, res) => {
//     if (req.session.adminId) {
//         return res.json({ 
//             loggedIn: true, 
//             user: { id: req.session.adminId, username: req.session.adminUser } 
//         });
//     }
//     res.json({ loggedIn: false });
// });

// // 3. Logout
// app.post("/admin/logout", (req, res) => {
//     req.session.destroy((err) => {
//         if (err) {
//             return res.status(500).json({ error: "Could not log out" });
//         }
//         res.json({ message: "Logged out" });
//     });
// });

// // ==========================================
// // 🔒 PROTECTED NEWS ROUTES
// // ==========================================

// app.post("/add-news", requireAuth, upload, async (req, res) => {
//     try {
//         const { title, content, category } = req.body;
//         const slug = createSlug(title);
//         const images = req.files.map(f => `/uploads/${f.filename}`);

//         await pool.query(
//             "INSERT INTO news (title, content, images, slug, views, date, category) VALUES (?, ?, ?, ?, ?, ?, ?)",
//             [title, content, JSON.stringify(images), slug, 0, new Date(), category || null]
//         );
//         res.json({ message: "News Added ✅" });
//     } catch (err) {
//         console.error(err);
//         res.status(500).send("Error adding news");
//     }
// });

// app.put("/update-news/:id", requireAuth, upload, async (req, res) => {
//     try {
//         const { title, content, category } = req.body;
//         const slug = createSlug(title);
//         let query, values;

//         if (req.files && req.files.length > 0) {
//             const images = req.files.map(f => `/uploads/${f.filename}`);
//             query = "UPDATE news SET title=?, content=?, images=?, slug=?, category=? WHERE id=?";
//             values = [title, content, JSON.stringify(images), slug, category || null, req.params.id];
//         } else {
//             query = "UPDATE news SET title=?, content=?, slug=?, category=? WHERE id=?";
//             values = [title, content, slug, category || null, req.params.id];
//         }

//         await pool.query(query, values);
//         res.json({ message: "Updated ✅" });
//     } catch (err) {
//         res.status(500).send("Error updating");
//     }
// });

// app.delete("/news/:id", requireAuth, async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT images FROM news WHERE id=?", [req.params.id]);
//         if (rows.length && rows[0].images) {
//             const imgs = JSON.parse(rows[0].images);
//             imgs.forEach(img => {
//                 const filePath = path.join(__dirname, img);
//                 if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
//             });
//         }
//         await pool.query("DELETE FROM news WHERE id=?", [req.params.id]);
//         res.json({ message: "Deleted ✅" });
//     } catch (err) {
//         res.status(500).send("Error deleting");
//     }
// });

// // ==========================================
// // 🔒 PROTECTED ANALYTICS DATA
// // ==========================================
// app.get("/analytics/data", requireAuth, async (req, res) => {
//     try {
//         const [rows] = await pool.query(`
//             SELECT a.*, n.title, n.images 
//             FROM analytics a 
//             JOIN news n ON a.news_id = n.id 
//             ORDER BY a.entry_time DESC 
//             LIMIT 100
//         `);
//         const data = rows.map(r => ({ ...r, image: r.images ? JSON.parse(r.images)[0] : null }));
//         res.json(data);
//     } catch (err) {
//         res.status(500).send("Error fetching analytics");
//     }
// });

// // ==========================================
// // 🌐 PUBLIC ROUTES
// // ==========================================

// app.get("/news", async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT * FROM news ORDER BY id DESC");
//         res.json(rows);
//     } catch (err) {
//         res.status(500).send("Error fetching news");
//     }
// });

// app.get("/news/:id", async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT * FROM news WHERE id = ?", [req.params.id]);
//         if (!rows.length) return res.status(404).json({ message: "Not found" });
//         res.json(rows[0]);
//     } catch (err) {
//         res.status(500).send("Error");
//     }
// });

// app.get("/news/slug/:slug", async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT * FROM news WHERE slug=?", [req.params.slug]);
//         if (!rows.length) return res.status(404).json({ message: "Not found" });
//         await pool.query("UPDATE news SET views = views + 1 WHERE slug=?", [req.params.slug]);
//         res.json(rows[0]);
//     } catch (err) {
//         res.status(500).send("Error");
//     }
// });

// app.post("/generate-ai-content", async (req, res) => {
//     try {
//         const { topic } = req.body;
//         if (!topic) return res.status(400).json({ error: "Topic required" });
//         const data = {
//             title: `Market Analysis: ${topic}`,
//             content: `<p>Comprehensive analysis of ${topic} indicates a bullish trend. Key support levels are holding steady.</p>`,
//             views: 0
//         };
//         res.json(data);
//     } catch (err) {
//         res.status(500).json({ error: "AI failed" });
//     }
// });

// // Analytics Tracking (Public)
// function getGeoData(ip) {
//     if (ip === '::1' || ip === '127.0.0.1' || ip === '::ffff:127.0.0.1') {
//         return { country: 'Local', city: 'Dev Machine' };
//     }
//     const geo = geoip.lookup(ip);
//     return geo ? { country: geo.country, city: geo.city } : { country: 'Unknown', city: 'Unknown' };
// }

// app.post("/analytics/enter", async (req, res) => {
//     try {
//         const { slug, sessionId } = req.body;
//         if (!slug || !sessionId) return res.status(400).send("Missing data");

//         const [newsRows] = await pool.query("SELECT id FROM news WHERE slug = ?", [slug]);
//         if (newsRows.length === 0) return res.status(404).send("News not found");
//         const newsId = newsRows[0].id;

//         const ua = uaParser(req.headers['user-agent']);
//         const deviceType = ua.device.type || 'Desktop';
//         const browser = ua.browser.name || 'Unknown';
//         const os = ua.os.name || 'Unknown';

//         let ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
//         if (ip.includes('::ffff:')) ip = ip.split(':').pop();
        
//         const geo = getGeoData(ip);

//         await pool.query(
//             `INSERT INTO analytics (session_id, news_id, slug, ip_address, country, city, device_type, browser, os, entry_time) 
//              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
//             [sessionId, newsId, slug, ip, geo.country, geo.city, deviceType, browser, os]
//         );
//         res.json({ success: true });
//     } catch (err) {
//         console.error("Analytics Enter Error:", err);
//         res.status(500).send("Error");
//     }
// });

// app.post("/analytics/exit", async (req, res) => {
//     try {
//         let data = req.body;
//         if (typeof req.body === 'string') { try { data = JSON.parse(req.body); } catch(e) { data = {}; } }

//         const { slug, sessionId } = data;
//         if (!slug || !sessionId) return res.status(400).send("Missing data");

//         const [rows] = await pool.query(
//             "SELECT entry_time FROM analytics WHERE session_id = ? AND slug = ? ORDER BY id DESC LIMIT 1",
//             [sessionId, slug]
//         );

//         if (rows.length > 0) {
//             const entryTime = new Date(rows[0].entry_time);
//             const now = new Date();
//             const durationSeconds = Math.floor((now - entryTime) / 1000);

//             await pool.query(
//                 "UPDATE analytics SET exit_time = NOW(), duration_seconds = ? WHERE session_id = ? AND slug = ?",
//                 [durationSeconds, sessionId, slug]
//             );
//         }
//         res.json({ success: true });
//     } catch (err) {
//         res.status(500).send("Error");
//     }
// });

// app.listen(5000, () => console.log("Server running on port 5000 🚀"));


// require("dotenv").config();
// const express = require("express");
// const mysql = require("mysql2/promise");
// const cors = require("cors");
// const multer = require("multer");
// const path = require("path");
// const fs = require("fs");
// const OpenAI = require("openai");
// const uaParser = require("ua-parser-js");
// const geoip = require("geoip-lite");
// const session = require("express-session");
// const bcrypt = require("bcryptjs");

// const app = express();

// // ==========================================
// // 🔧 CONFIGURATION FROM .ENV
// // ==========================================

// // CORS Configuration
// const allowedOrigins = [
//     'http://127.0.0.1:5500', 
//     'http://localhost:5500',
//     process.env.FRONTEND_URL // Allow production URL from .env
// ].filter(Boolean);

// app.use(cors({
//     origin: function (origin, callback) {
//         // Allow requests with no origin (like mobile apps, curl, postman)
//         if (!origin) return callback(null, true);
        
//         if (allowedOrigins.indexOf(origin) === -1) {
//             const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
//             return callback(new Error(msg), false);
//         }
//         return callback(null, true);
//     },
//     credentials: true // Allow cookies to be sent
// }));

// app.use(express.json());
// app.use(express.urlencoded({ extended: true })); 
// app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// // Session Configuration
// app.use(session({
//     secret: process.env.SESSION_SECRET || 'fallback_secret_key',
//     resave: false,
//     saveUninitialized: false,
//     cookie: { 
//         maxAge: 1000 * 60 * 60 * 2, // 2 hours
//         httpOnly: true,
//         secure: process.env.NODE_ENV === 'production' // True in production with HTTPS
//     }
// }));

// // OpenAI Configuration
// const openai = new OpenAI({
//     apiKey: process.env.OPENAI_API_KEY || ""
// });

// // Slug Helper Function
// function createSlug(title) {
//     if (!title) return "news-" + Date.now();
//     return title.toLowerCase()
//         .replace(/[^a-z0-9\s-]/g, "")
//         .replace(/[\s_]+/g, "-")
//         .replace(/-+/g, "-")
//         .substring(0, 80);
// }

// // Multer Configuration (File Uploads)
// const storage = multer.diskStorage({
//     destination: (req, file, cb) => {
//         if (!fs.existsSync("./uploads")) fs.mkdirSync("./uploads");
//         cb(null, "./uploads");
//     },
//     filename: (req, file, cb) => {
//         cb(null, Date.now() + path.extname(file.originalname));
//     }
// });
// const upload = multer({ storage }).array("images", 10);

// // ==========================================
// // 🗄️ DATABASE CONNECTION (Using .env)
// // ==========================================
// const pool = mysql.createPool({
//     host: process.env.DB_HOST || "localhost",
//     user: process.env.DB_USER || "root",
//     password: process.env.DB_PASSWORD || "",
//     database: process.env.DB_NAME || "doinfx_news",
//     port: process.env.DB_PORT || 3306,
//     waitForConnections: true,
//     connectionLimit: 10,
//     queueLimit: 0
// });

// // ==========================================
// // 🔐 AUTH MIDDLEWARE
// // ==========================================
// const requireAuth = (req, res, next) => {
//     if (req.session && req.session.adminId) {
//         return next();
//     }
//     return res.status(401).json({ error: "Unauthorized. Please login." });
// };

// // ==========================================
// // 🔧 STARTUP: AUTO-REPAIR TABLES & ADMIN
// // ==========================================
// async function initDB() {
//     try {
//         // 1. Create Analytics Table (Base Structure)
//         await pool.query(`
//             CREATE TABLE IF NOT EXISTS analytics (
//                 id INT AUTO_INCREMENT PRIMARY KEY,
//                 session_id VARCHAR(255) NOT NULL,
//                 news_id INT,
//                 slug VARCHAR(255),
//                 ip_address VARCHAR(50),
//                 country VARCHAR(100),
//                 city VARCHAR(100),
//                 device_type VARCHAR(50),
//                 browser VARCHAR(50),
//                 os VARCHAR(50),
//                 entry_time DATETIME,
//                 exit_time DATETIME,
//                 duration_seconds INT DEFAULT 0,
//                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
//             )
//         `);

//         // 2. Create Admins Table
//         await pool.query(`
//             CREATE TABLE IF NOT EXISTS admins (
//                 id INT AUTO_INCREMENT PRIMARY KEY,  
//                 username VARCHAR(50) NOT NULL UNIQUE,
//                 password VARCHAR(255) NOT NULL,
//                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
//             )
//         `);

//         // 3. Create Default Admin Users
//         const adminUsers = [
//             { username: 'boss', password: 'boss123' },
//             { username: 'manager', password: 'manager123' },
//             { username: 'editor1', password: 'editor123456' },
//             { username: 'writer1', password: 'writer123' },
//             { username: 'admin', password: 'admin123' }
//         ];

//         for (const user of adminUsers) {
//             const [rows] = await pool.query("SELECT * FROM admins WHERE username = ?", [user.username]);
//             if (rows.length === 0) {
//                 const hashedPassword = await bcrypt.hash(user.password, 10);
//                 await pool.query("INSERT INTO admins (username, password) VALUES (?, ?)", [user.username, hashedPassword]);
//                 console.log(`✅ Created admin: ${user.username}`);
//             }
//         }

//         // 4. Add missing columns to News table
//         try { await pool.query("ALTER TABLE news ADD COLUMN slug VARCHAR(255)"); } catch (e) {}
//         try { await pool.query("ALTER TABLE news ADD COLUMN category VARCHAR(255)"); } catch (e) {}

//         // ==========================================
//         // 🔧 FIX: ADD page_name COLUMN SAFELY
//         // ==========================================
        
//         // Check if column exists first
//         const [columns] = await pool.query("SHOW COLUMNS FROM analytics LIKE 'page_name'");
        
//         if (columns.length === 0) {
//             // Column does not exist, so add it
//             try {
//                 await pool.query("ALTER TABLE analytics ADD COLUMN page_name VARCHAR(255)");
//                 console.log("✅ Column 'page_name' added to analytics table.");
//             } catch (err) {
//                 console.error("❌ Failed to add column:", err.message);
//             }
//         } else {
//             console.log("✔️ Column 'page_name' already exists.");
//         }

//         // ==========================================
//         // END FIX
//         // ==========================================

//         // 5. Fix null slugs
//         const [rows] = await pool.query("SELECT id, title FROM news WHERE slug IS NULL OR slug = ''");
//         if (rows.length > 0) {
//             for (const row of rows) {
//                 const slug = createSlug(row.title);
//                 await pool.query("UPDATE news SET slug = ? WHERE id = ?", [slug, row.id]);
//             }
//         }
//         console.log("🚀 Database initialized.");
//     } catch (err) {
//         console.log("DB Init Error:", err.message);
//     }
// }
// initDB();

// // ==========================================
// // 🔐 ADMIN AUTH ROUTES
// // ==========================================

// // 1. Login
// app.post("/admin/login", async (req, res) => {
//     const { username, password } = req.body;
    
//     if (!username || !password) {
//         return res.status(400).json({ error: "Username and password required" });
//     }

//     try {
//         const [rows] = await pool.query("SELECT * FROM admins WHERE username = ?", [username]);
        
//         if (rows.length === 0) {
//             return res.status(401).json({ error: "Invalid credentials" });
//         }

//         const admin = rows[0];
//         const isMatch = await bcrypt.compare(password, admin.password);

//         if (!isMatch) {
//             return res.status(401).json({ error: "Invalid credentials" });
//         }

//         req.session.adminId = admin.id;
//         req.session.adminUser = admin.username;

//         res.json({ message: "Login successful", user: { id: admin.id, username: admin.username } });
//     } catch (err) {
//         console.error(err);
//         res.status(500).json({ error: "Server error" });
//     }
// });

// // 2. Check Session
// app.get("/admin/check", (req, res) => {
//     if (req.session.adminId) {
//         return res.json({ 
//             loggedIn: true, 
//             user: { id: req.session.adminId, username: req.session.adminUser } 
//         });
//     }
//     res.json({ loggedIn: false });
// });

// // 3. Logout
// app.post("/admin/logout", (req, res) => {
//     req.session.destroy((err) => {
//         if (err) {
//             return res.status(500).json({ error: "Could not log out" });
//         }
//         res.json({ message: "Logged out" });
//     });
// });

// // ==========================================
// // 🔒 PROTECTED NEWS ROUTES
// // ==========================================

// app.post("/add-news", requireAuth, upload, async (req, res) => {
//     try {
//         const { title, content, category } = req.body;
//         const slug = createSlug(title);
//         const images = req.files.map(f => `/uploads/${f.filename}`);

//         await pool.query(
//             "INSERT INTO news (title, content, images, slug, views, date, category) VALUES (?, ?, ?, ?, ?, ?, ?)",
//             [title, content, JSON.stringify(images), slug, 0, new Date(), category || null]
//         );
//         res.json({ message: "News Added ✅" });
//     } catch (err) {
//         console.error(err);
//         res.status(500).send("Error adding news");
//     }
// });

// app.put("/update-news/:id", requireAuth, upload, async (req, res) => {
//     try {
//         const { title, content, category } = req.body;
//         const slug = createSlug(title);
//         let query, values;

//         if (req.files && req.files.length > 0) {
//             const images = req.files.map(f => `/uploads/${f.filename}`);
//             query = "UPDATE news SET title=?, content=?, images=?, slug=?, category=? WHERE id=?";
//             values = [title, content, JSON.stringify(images), slug, category || null, req.params.id];
//         } else {
//             query = "UPDATE news SET title=?, content=?, slug=?, category=? WHERE id=?";
//             values = [title, content, slug, category || null, req.params.id];
//         }

//         await pool.query(query, values);
//         res.json({ message: "Updated ✅" });
//     } catch (err) {
//         res.status(500).send("Error updating");
//     }
// });

// app.delete("/news/:id", requireAuth, async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT images FROM news WHERE id=?", [req.params.id]);
//         if (rows.length && rows[0].images) {
//             const imgs = JSON.parse(rows[0].images);
//             imgs.forEach(img => {
//                 const filePath = path.join(__dirname, img);
//                 if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
//             });
//         }
//         await pool.query("DELETE FROM news WHERE id=?", [req.params.id]);
//         res.json({ message: "Deleted ✅" });
//     } catch (err) {
//         res.status(500).send("Error deleting");
//     }
// });

// // ==========================================
// // 🔒 PROTECTED ANALYTICS DATA
// // ==========================================
// app.get("/analytics/data", requireAuth, async (req, res) => {
//     try {
//         const [rows] = await pool.query(`
//             SELECT a.*, n.title, n.images 
//             FROM analytics a 
//             JOIN news n ON a.news_id = n.id 
//             ORDER BY a.entry_time DESC 
//             LIMIT 100
//         `);
//         const data = rows.map(r => ({ ...r, image: r.images ? JSON.parse(r.images)[0] : null }));
//         res.json(data);
//     } catch (err) {
//         res.status(500).send("Error fetching analytics");
//     }
// });

// // ==========================================
// // 🌐 PUBLIC ROUTES
// // ==========================================

// app.get("/news", async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT * FROM news ORDER BY id DESC");
//         res.json(rows);
//     } catch (err) {
//         res.status(500).send("Error fetching news");
//     }
// });

// app.get("/news/:id", async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT * FROM news WHERE id = ?", [req.params.id]);
//         if (!rows.length) return res.status(404).json({ message: "Not found" });
//         res.json(rows[0]);
//     } catch (err) {
//         res.status(500).send("Error");
//     }
// });

// app.get("/news/slug/:slug", async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT * FROM news WHERE slug=?", [req.params.slug]);
//         if (!rows.length) return res.status(404).json({ message: "Not found" });
//         await pool.query("UPDATE news SET views = views + 1 WHERE slug=?", [req.params.slug]);
//         res.json(rows[0]);
//     } catch (err) {
//         res.status(500).send("Error");
//     }
// });

// app.post("/generate-ai-content", async (req, res) => {
//     try {
//         const { topic } = req.body;
//         if (!topic) return res.status(400).json({ error: "Topic required" });
//         const data = {
//             title: `Market Analysis: ${topic}`,
//             content: `<p>Comprehensive analysis of ${topic} indicates a bullish trend. Key support levels are holding steady.</p>`,
//             views: 0
//         };
//         res.json(data);
//     } catch (err) {
//         res.status(500).json({ error: "AI failed" });
//     }
// });

// // Analytics Tracking Helpers
// function getGeoData(ip) {
//     if (ip === '::1' || ip === '127.0.0.1' || ip === '::ffff:127.0.0.1') {
//         return { country: 'Local', city: 'Dev Machine' };
//     }
//     const geo = geoip.lookup(ip);
//     return geo ? { country: geo.country, city: geo.city } : { country: 'Unknown', city: 'Unknown' };
// }

// app.post("/analytics/enter", async (req, res) => {
//     try {
//         const { slug, sessionId, pageName } = req.body;
        
//         let newsId = null;
//         let finalPageName = pageName || 'Direct Visit';

//         // Only check database if it's a specific article slug
//         if (slug) {
//             const [newsRows] = await pool.query("SELECT id FROM news WHERE slug = ?", [slug]);
//             if (newsRows.length > 0) {
//                 newsId = newsRows[0].id;
//                 finalPageName = 'Article: ' + slug;
//             }
//         }

//         const ua = uaParser(req.headers['user-agent']);
//         const deviceType = ua.device.type || 'Desktop';
//         const browser = ua.browser.name || 'Unknown';
//         const os = ua.os.name || 'Unknown';

//         let ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
//         if (ip && ip.includes('::ffff:')) ip = ip.split(':').pop();
        
//         const geo = getGeoData(ip);

//         await pool.query(
//             `INSERT INTO analytics (session_id, news_id, slug, ip_address, country, city, device_type, browser, os, entry_time, page_name) 
//              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)`,
//             [sessionId, newsId, slug, ip, geo.country, geo.city, deviceType, browser, os, finalPageName]
//         );
//         res.json({ success: true });
//     } catch (err) {
//         console.error("Analytics Enter Error:", err);
//         res.status(500).send("Error");
//     }
// });

// app.post("/analytics/exit", async (req, res) => {
//     try {
//         let data = req.body;
//         if (typeof req.body === 'string') { try { data = JSON.parse(req.body); } catch(e) { data = {}; } }

//         const { slug, sessionId } = data;
//         if (!slug || !sessionId) return res.status(400).send("Missing data");

//         const [rows] = await pool.query(
//             "SELECT entry_time FROM analytics WHERE session_id = ? AND slug = ? ORDER BY id DESC LIMIT 1",
//             [sessionId, slug]
//         );

//         if (rows.length > 0) {
//             const entryTime = new Date(rows[0].entry_time);
//             const now = new Date();
//             const durationSeconds = Math.floor((now - entryTime) / 1000);

//             await pool.query(
//                 "UPDATE analytics SET exit_time = NOW(), duration_seconds = ? WHERE session_id = ? AND slug = ?",
//                 [durationSeconds, sessionId, slug]
//             );
//         }
//         res.json({ success: true });
//     } catch (err) {
//         res.status(500).send("Error");
//     }
// });













// // ==========================================
// // 📊 WEBSITE ANALYTICS API
// // ==========================================
// app.get("/api/website-analytics", requireAuth, async (req, res) => {
//     try {
//         // 1. Total Visitors (Total Sessions)
//         const [[{ totalVisitors }]] = await pool.query(`SELECT COUNT(DISTINCT session_id) as totalVisitors FROM analytics`);
        
//         // 2. Total Page Views
//         const [[{ totalPageViews }]] = await pool.query(`SELECT COUNT(*) as totalPageViews FROM analytics`);

//         // 3. Unique Visitors (Distinct IPs)
//         const [[{ uniqueVisitors }]] = await pool.query(`SELECT COUNT(DISTINCT ip_address) as uniqueVisitors FROM analytics`);

//         // 4. Active Users (Last 5 minutes)
//         const [[{ activeUsers }]] = await pool.query(`
//             SELECT COUNT(DISTINCT session_id) as activeUsers 
//             FROM analytics 
//             WHERE entry_time >= NOW() - INTERVAL 5 MINUTE
//         `);

//         // 5. Daily Visitors (Last 7 Days)
//         const [dailyData] = await pool.query(`
//             SELECT DATE(entry_time) as date, COUNT(DISTINCT session_id) as count 
//             FROM analytics 
//             WHERE entry_time >= DATE(NOW()) - INTERVAL 7 DAY 
//             GROUP BY DATE(entry_time) ORDER BY date ASC
//         `);

//         // 6. Monthly Visitors (Last 6 Months)
//         const [monthlyData] = await pool.query(`
//             SELECT MONTHNAME(entry_time) as month, COUNT(DISTINCT session_id) as count 
//             FROM analytics 
//             WHERE entry_time >= DATE(NOW()) - INTERVAL 6 MONTH 
//             GROUP BY MONTH(entry_time) ORDER BY MONTH(entry_time) ASC
//         `);

//         // 7. Page-wise Views
//         const [pageViews] = await pool.query(`
//             SELECT page_name, COUNT(*) as views 
//             FROM analytics 
//             GROUP BY page_name 
//             ORDER BY views DESC
//         `);

//         // 8. Recent Visitor Table
//         const [recentVisitors] = await pool.query(`
//             SELECT ip_address, page_name, device_type, entry_time, country, city
//             FROM analytics 
//             ORDER BY entry_time DESC 
//             LIMIT 50
//         `);

//         res.json({
//             stats: { totalVisitors, totalPageViews, uniqueVisitors, activeUsers },
//             charts: { dailyData, monthlyData },
//             pageViews,
//             recentVisitors
//         });

//     } catch (err) {
//         console.error(err);
//         res.status(500).json({ error: "Failed to fetch analytics" });
//     }
// });







// // ==========================================
// // 🚀 START SERVER
// // ==========================================
// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => console.log(`Server running on port ${PORT} 🚀`));






// require("dotenv").config();
// const express = require("express");
// const mysql = require("mysql2/promise");
// const cors = require("cors");
// const multer = require("multer");
// const path = require("path");
// const fs = require("fs");
// const OpenAI = require("openai");
// const uaParser = require("ua-parser-js");
// const geoip = require("geoip-lite");
// const session = require("express-session");
// const bcrypt = require("bcryptjs");

// const app = express();

// // ==========================================
// // CORS CONFIGURATION
// // ==========================================
// const allowedOrigins = [
//     'http://127.0.0.1:5500',
//     'http://localhost:5500',
//     process.env.FRONTEND_URL
// ].filter(Boolean);

// app.use(cors({
//     origin: function (origin, callback) {
//         if (!origin) return callback(null, true);
//         if (allowedOrigins.indexOf(origin) === -1) {
//             const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
//             return callback(new Error(msg), false);
//         }
//         return callback(null, true);
//     },
//     credentials: true
// }));

// app.use(express.json());
// app.use(express.urlencoded({ extended: true }));
// app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// // Session Configuration
// app.use(session({
//     secret: process.env.SESSION_SECRET || 'fallback_secret_key',
//     resave: false,
//     saveUninitialized: false,
//     cookie: {
//         maxAge: 1000 * 60 * 60 * 2,
//         httpOnly: true,
//         secure: process.env.NODE_ENV === 'production'
//     }
// }));

// // OpenAI Configuration
// const openai = new OpenAI({
//     apiKey: process.env.OPENAI_API_KEY || ""
// });

// // Slug Helper
// function createSlug(title) {
//     if (!title) return "news-" + Date.now();
//     return title.toLowerCase()
//         .replace(/[^a-z0-9\s-]/g, "")
//         .replace(/[\s_]+/g, "-")
//         .replace(/-+/g, "-")
//         .substring(0, 80);
// }

// // Multer Configuration
// const storage = multer.diskStorage({
//     destination: (req, file, cb) => {
//         if (!fs.existsSync("./uploads")) fs.mkdirSync("./uploads");
//         cb(null, "./uploads");
//     },
//     filename: (req, file, cb) => {
//         cb(null, Date.now() + path.extname(file.originalname));
//     }
// });
// const upload = multer({ storage }).array("images", 10);

// // ==========================================
// // DATABASE CONNECTION POOL
// // ==========================================
// const pool = mysql.createPool({
//     host: process.env.DB_HOST || "localhost",
//     user: process.env.DB_USER || "root",
//     password: process.env.DB_PASSWORD || "",
//     database: process.env.DB_NAME || "doinfx_news",
//     port: process.env.DB_PORT || 3306,
//     waitForConnections: true,
//     connectionLimit: 10,
//     queueLimit: 0
// });

// // ==========================================
// // AUTH MIDDLEWARE
// // ==========================================
// const requireAuth = (req, res, next) => {
//     if (req.session && req.session.adminId) {
//         return next();
//     }
//     return res.status(401).json({ error: "Unauthorized. Please login." });
// };

// // ==========================================
// // DATABASE INITIALIZATION
// // ==========================================
// async function initDB() {
//     try {
//         // --- OLD analytics table (keep for article analytics) ---
//         await pool.query(`
//             CREATE TABLE IF NOT EXISTS analytics (
//                 id INT AUTO_INCREMENT PRIMARY KEY,
//                 session_id VARCHAR(255) NOT NULL,
//                 news_id INT,
//                 slug VARCHAR(255),
//                 ip_address VARCHAR(50),
//                 country VARCHAR(100),
//                 city VARCHAR(100),
//                 device_type VARCHAR(50),
//                 browser VARCHAR(50),
//                 os VARCHAR(50),
//                 entry_time DATETIME,
//                 exit_time DATETIME,
//                 duration_seconds INT DEFAULT 0,
//                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
//             )
//         `);

//         // --- Admins table ---
//         await pool.query(`
//             CREATE TABLE IF NOT EXISTS admins (
//                 id INT AUTO_INCREMENT PRIMARY KEY,
//                 username VARCHAR(50) NOT NULL UNIQUE,
//                 password VARCHAR(255) NOT NULL,
//                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
//             )
//         `);

//         // --- Default admin users ---
//         const adminUsers = [
//             { username: 'boss', password: 'boss123' },
//             { username: 'manager', password: 'manager123' },
//             { username: 'editor1', password: 'editor123456' },
//             { username: 'writer1', password: 'writer123' },
//             { username: 'admin', password: 'admin123' }
//         ];

//         for (const user of adminUsers) {
//             const [rows] = await pool.query("SELECT * FROM admins WHERE username = ?", [user.username]);
//             if (rows.length === 0) {
//                 const hashedPassword = await bcrypt.hash(user.password, 10);
//                 await pool.query("INSERT INTO admins (username, password) VALUES (?, ?)", [user.username, hashedPassword]);
//                 console.log("Created admin: " + user.username);
//             }
//         }

//         // --- Fix news table columns ---
//         try { await pool.query("ALTER TABLE news ADD COLUMN slug VARCHAR(255)"); } catch (e) {}
//         try { await pool.query("ALTER TABLE news ADD COLUMN category VARCHAR(255)"); } catch (e) {}

//         // --- Add page_name to old analytics if missing ---
//         const [columns] = await pool.query("SHOW COLUMNS FROM analytics LIKE 'page_name'");
//         if (columns.length === 0) {
//             try {
//                 await pool.query("ALTER TABLE analytics ADD COLUMN page_name VARCHAR(255)");
//                 console.log("Column 'page_name' added to analytics table.");
//             } catch (err) {
//                 console.error("Failed to add page_name column:", err.message);
//             }
//         }

//         // --- Fix null slugs in news ---
//         const [nullSlugs] = await pool.query("SELECT id, title FROM news WHERE slug IS NULL OR slug = ''");
//         if (nullSlugs.length > 0) {
//             for (const row of nullSlugs) {
//                 const slug = createSlug(row.title);
//                 await pool.query("UPDATE news SET slug = ? WHERE id = ?", [slug, row.id]);
//             }
//         }

//         // ==========================================
//         // NEW: site_analytics TABLE (Website Analytics)
//         // ==========================================
//         await pool.query(`
//             CREATE TABLE IF NOT EXISTS site_analytics (
//                 id INT AUTO_INCREMENT PRIMARY KEY,
//                 visitor_id VARCHAR(100) NOT NULL,
//                 ip_address VARCHAR(50),
//                 page_name VARCHAR(100) NOT NULL,
//                 country VARCHAR(100) DEFAULT 'Unknown',
//                 city VARCHAR(100) DEFAULT 'Unknown',
//                 device_type VARCHAR(50) DEFAULT 'Desktop',
//                 browser VARCHAR(50) DEFAULT 'Unknown',
//                 os VARCHAR(50) DEFAULT 'Unknown',
//                 visited_at DATETIME DEFAULT CURRENT_TIMESTAMP,
//                 INDEX idx_visitor_id (visitor_id),
//                 INDEX idx_page_name (page_name),
//                 INDEX idx_visited_at (visited_at),
//                 INDEX idx_ip_address (ip_address)
//             )
//         `);
//         console.log("site_analytics table ready.");

//         console.log("Database initialized successfully.");
//     } catch (err) {
//         console.log("DB Init Error:", err.message);
//     }
// }
// initDB();

// // ==========================================
// // ADMIN AUTH ROUTES
// // ==========================================

// app.post("/admin/login", async (req, res) => {
//     const { username, password } = req.body;
//     if (!username || !password) {
//         return res.status(400).json({ error: "Username and password required" });
//     }
//     try {
//         const [rows] = await pool.query("SELECT * FROM admins WHERE username = ?", [username]);
//         if (rows.length === 0) return res.status(401).json({ error: "Invalid credentials" });
//         const admin = rows[0];
//         const isMatch = await bcrypt.compare(password, admin.password);
//         if (!isMatch) return res.status(401).json({ error: "Invalid credentials" });
//         req.session.adminId = admin.id;
//         req.session.adminUser = admin.username;
//         res.json({ message: "Login successful", user: { id: admin.id, username: admin.username } });
//     } catch (err) {
//         console.error(err);
//         res.status(500).json({ error: "Server error" });
//     }
// });

// app.get("/admin/check", (req, res) => {
//     if (req.session.adminId) {
//         return res.json({ loggedIn: true, user: { id: req.session.adminId, username: req.session.adminUser } });
//     }
//     res.json({ loggedIn: false });
// });

// app.post("/admin/logout", (req, res) => {
//     req.session.destroy((err) => {
//         if (err) return res.status(500).json({ error: "Could not log out" });
//         res.json({ message: "Logged out" });
//     });
// });

// // ==========================================
// // PROTECTED NEWS ROUTES
// // ==========================================

// app.post("/add-news", requireAuth, upload, async (req, res) => {
//     try {
//         const { title, content, category } = req.body;
//         const slug = createSlug(title);
//         const images = req.files.map(f => "/uploads/" + f.filename);
//         await pool.query(
//             "INSERT INTO news (title, content, images, slug, views, date, category) VALUES (?, ?, ?, ?, ?, ?, ?)",
//             [title, content, JSON.stringify(images), slug, 0, new Date(), category || null]
//         );
//         res.json({ message: "News Added" });
//     } catch (err) {
//         console.error(err);
//         res.status(500).send("Error adding news");
//     }
// });

// app.put("/update-news/:id", requireAuth, upload, async (req, res) => {
//     try {
//         const { title, content, category } = req.body;
//         const slug = createSlug(title);
//         let query, values;
//         if (req.files && req.files.length > 0) {
//             const images = req.files.map(f => "/uploads/" + f.filename);
//             query = "UPDATE news SET title=?, content=?, images=?, slug=?, category=? WHERE id=?";
//             values = [title, content, JSON.stringify(images), slug, category || null, req.params.id];
//         } else {
//             query = "UPDATE news SET title=?, content=?, slug=?, category=? WHERE id=?";
//             values = [title, content, slug, category || null, req.params.id];
//         }
//         await pool.query(query, values);
//         res.json({ message: "Updated" });
//     } catch (err) {
//         res.status(500).send("Error updating");
//     }
// });

// app.delete("/news/:id", requireAuth, async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT images FROM news WHERE id=?", [req.params.id]);
//         if (rows.length && rows[0].images) {
//             const imgs = JSON.parse(rows[0].images);
//             imgs.forEach(img => {
//                 const filePath = path.join(__dirname, img);
//                 if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
//             });
//         }
//         await pool.query("DELETE FROM news WHERE id=?", [req.params.id]);
//         res.json({ message: "Deleted" });
//     } catch (err) {
//         res.status(500).send("Error deleting");
//     }
// });

// // ==========================================
// // PROTECTED ANALYTICS DATA (OLD - Articles)
// // ==========================================
// app.get("/analytics/data", requireAuth, async (req, res) => {
//     try {
//         const [rows] = await pool.query(`
//             SELECT a.*, n.title, n.images
//             FROM analytics a
//             JOIN news n ON a.news_id = n.id
//             ORDER BY a.entry_time DESC
//             LIMIT 100
//         `);
//         const data = rows.map(r => ({ ...r, image: r.images ? JSON.parse(r.images)[0] : null }));
//         res.json(data);
//     } catch (err) {
//         res.status(500).send("Error fetching analytics");
//     }
// });

// // ==========================================
// // PUBLIC NEWS ROUTES
// // ==========================================

// app.get("/news", async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT * FROM news ORDER BY id DESC");
//         res.json(rows);
//     } catch (err) {
//         res.status(500).send("Error fetching news");
//     }
// });

// app.get("/news/:id", async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT * FROM news WHERE id = ?", [req.params.id]);
//         if (!rows.length) return res.status(404).json({ message: "Not found" });
//         res.json(rows[0]);
//     } catch (err) {
//         res.status(500).send("Error");
//     }
// });

// app.get("/news/slug/:slug", async (req, res) => {
//     try {
//         const [rows] = await pool.query("SELECT * FROM news WHERE slug=?", [req.params.slug]);
//         if (!rows.length) return res.status(404).json({ message: "Not found" });
//         await pool.query("UPDATE news SET views = views + 1 WHERE slug=?", [req.params.slug]);
//         res.json(rows[0]);
//     } catch (err) {
//         res.status(500).send("Error");
//     }
// });

// app.post("/generate-ai-content", async (req, res) => {
//     try {
//         const { topic } = req.body;
//         if (!topic) return res.status(400).json({ error: "Topic required" });
//         const data = {
//             title: "Market Analysis: " + topic,
//             content: "<p>Comprehensive analysis of " + topic + " indicates a bullish trend. Key support levels are holding steady.</p>",
//             views: 0
//         };
//         res.json(data);
//     } catch (err) {
//         res.status(500).json({ error: "AI failed" });
//     }
// });

// // ==========================================
// // OLD ANALYTICS TRACKING (Article Pages)
// // ==========================================

// function getGeoData(ip) {
//     if (ip === '::1' || ip === '127.0.0.1' || ip === '::ffff:127.0.0.1') {
//         return { country: 'Local', city: 'Dev Machine' };
//     }
//     const geo = geoip.lookup(ip);
//     return geo ? { country: geo.country, city: geo.city } : { country: 'Unknown', city: 'Unknown' };
// }

// app.post("/analytics/enter", async (req, res) => {
//     try {
//         const { slug, sessionId, pageName } = req.body;
//         let newsId = null;
//         let finalPageName = pageName || 'Direct Visit';
//         if (slug) {
//             const [newsRows] = await pool.query("SELECT id FROM news WHERE slug = ?", [slug]);
//             if (newsRows.length > 0) {
//                 newsId = newsRows[0].id;
//                 finalPageName = 'Article: ' + slug;
//             }
//         }
//         const ua = uaParser(req.headers['user-agent']);
//         const deviceType = ua.device.type || 'Desktop';
//         const browser = ua.browser.name || 'Unknown';
//         const os = ua.os.name || 'Unknown';
//         let ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
//         if (ip && ip.includes('::ffff:')) ip = ip.split(':').pop();
//         const geo = getGeoData(ip);
//         await pool.query(
//             "INSERT INTO analytics (session_id, news_id, slug, ip_address, country, city, device_type, browser, os, entry_time, page_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)",
//             [sessionId, newsId, slug, ip, geo.country, geo.city, deviceType, browser, os, finalPageName]
//         );
//         res.json({ success: true });
//     } catch (err) {
//         console.error("Analytics Enter Error:", err);
//         res.status(500).send("Error");
//     }
// });

// app.post("/analytics/exit", async (req, res) => {
//     try {
//         let data = req.body;
//         if (typeof req.body === 'string') { try { data = JSON.parse(req.body); } catch (e) { data = {}; } }
//         const { slug, sessionId } = data;
//         if (!slug || !sessionId) return res.status(400).send("Missing data");
//         const [rows] = await pool.query(
//             "SELECT entry_time FROM analytics WHERE session_id = ? AND slug = ? ORDER BY id DESC LIMIT 1",
//             [sessionId, slug]
//         );
//         if (rows.length > 0) {
//             const entryTime = new Date(rows[0].entry_time);
//             const now = new Date();
//             const durationSeconds = Math.floor((now - entryTime) / 1000);
//             await pool.query(
//                 "UPDATE analytics SET exit_time = NOW(), duration_seconds = ? WHERE session_id = ? AND slug = ?",
//                 [durationSeconds, sessionId, slug]
//             );
//         }
//         res.json({ success: true });
//     } catch (err) {
//         res.status(500).send("Error");
//     }
// });

// // ==========================================
// // OLD: Website Analytics API (keep for backward compat)
// // ==========================================
// app.get("/api/website-analytics", requireAuth, async (req, res) => {
//     try {
//         const [[{ totalVisitors }]] = await pool.query("SELECT COUNT(DISTINCT session_id) as totalVisitors FROM analytics");
//         const [[{ totalPageViews }]] = await pool.query("SELECT COUNT(*) as totalPageViews FROM analytics");
//         const [[{ uniqueVisitors }]] = await pool.query("SELECT COUNT(DISTINCT ip_address) as uniqueVisitors FROM analytics");
//         const [[{ activeUsers }]] = await pool.query("SELECT COUNT(DISTINCT session_id) as activeUsers FROM analytics WHERE entry_time >= NOW() - INTERVAL 5 MINUTE");
//         const [dailyData] = await pool.query("SELECT DATE(entry_time) as date, COUNT(DISTINCT session_id) as count FROM analytics WHERE entry_time >= DATE(NOW()) - INTERVAL 7 DAY GROUP BY DATE(entry_time) ORDER BY date ASC");
//         const [monthlyData] = await pool.query("SELECT MONTHNAME(entry_time) as month, COUNT(DISTINCT session_id) as count FROM analytics WHERE entry_time >= DATE(NOW()) - INTERVAL 6 MONTH GROUP BY MONTH(entry_time) ORDER BY MONTH(entry_time) ASC");
//         const [recentVisitors] = await pool.query("SELECT ip_address, page_name, device_type, entry_time, country, city FROM analytics ORDER BY entry_time DESC LIMIT 50");
//         res.json({ stats: { totalVisitors, totalPageViews, uniqueVisitors, activeUsers }, charts: { dailyData, monthlyData }, recentVisitors });
//     } catch (err) {
//         console.error(err);
//         res.status(500).json({ error: "Failed to fetch analytics" });
//     }
// });









// // ============================================================================
// // NEW: SITE ANALYTICS SYSTEM (Completely Separate — No Old Logic)
// // ============================================================================

// // --- VALID PAGES LIST ---
// const VALID_PAGES = [
//     'index', 'forex', 'crypto', 'metals', 'indices', 'energies',
//     'deposit', 'withdrawal', 'news', 'platforms', 'account',
//     'about', 'ib', 'legal', 'contact'
// ];

// // --- TRACK VISIT ENDPOINT ---
// app.post("/track/visit", async (req, res) => {
//     try {
//         const { visitorId, pageName } = req.body;

//         if (!visitorId || !pageName) {
//             return res.status(400).json({ error: "Missing visitorId or pageName" });
//         }

//         // Normalize page name
//         const normalizedPage = pageName.toLowerCase().trim();

//         // Only track valid pages (security + accuracy)
//         if (!VALID_PAGES.includes(normalizedPage)) {
//             return res.json({ success: true, tracked: false, reason: "Untracked page" });
//         }

//         // Parse User Agent
//         const ua = uaParser(req.headers['user-agent'] || '');
//         const deviceType = ua.device.type || 'Desktop';
//         const browser = ua.browser.name || 'Unknown';
//         const os = ua.os.name || 'Unknown';

//         // Get IP
//         let ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress || '';
//         if (ip && ip.includes('::ffff:')) ip = ip.split(':').pop();
//         if (ip && ip.includes(',')) ip = ip.split(',')[0].trim();

//         // Geo Data
//         const geo = getGeoData(ip);

//         // Insert into site_analytics
//         await pool.query(
//             "INSERT INTO site_analytics (visitor_id, ip_address, page_name, country, city, device_type, browser, os, visited_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())",
//             [visitorId, ip, normalizedPage, geo.country, geo.city, deviceType, browser, os]
//         );

//         res.json({ success: true, tracked: true });
//     } catch (err) {
//         console.error("Track Visit Error:", err.message);
//         res.status(500).json({ error: "Tracking failed" });
//     }
// });

// // --- DASHBOARD DATA ENDPOINT ---
// app.get("/api/site-analytics", requireAuth, async (req, res) => {
//     try {

//         // 1. Total Visitors (Distinct visitor IDs)
//         const [[{ totalVisitors }]] = await pool.query(
//             "SELECT COUNT(DISTINCT visitor_id) AS totalVisitors FROM site_analytics"
//         );

//         // 2. Unique Visitors (Distinct IP addresses)
//         const [[{ uniqueVisitors }]] = await pool.query(
//             "SELECT COUNT(DISTINCT ip_address) AS uniqueVisitors FROM site_analytics"
//         );

//         // 3. Active Users (Last 5 minutes, distinct visitor IDs)
//         const [[{ activeUsers }]] = await pool.query(
//             "SELECT COUNT(DISTINCT visitor_id) AS activeUsers FROM site_analytics WHERE visited_at >= NOW() - INTERVAL 5 MINUTE"
//         );

//         // 4. Total Page Views (Every row)
//         const [[{ totalPageViews }]] = await pool.query(
//             "SELECT COUNT(*) AS totalPageViews FROM site_analytics"
//         );

//         // 5. Today's Visitors (Distinct visitor IDs today)
//         const [[{ todayVisitors }]] = await pool.query(
//             "SELECT COUNT(DISTINCT visitor_id) AS todayVisitors FROM site_analytics WHERE DATE(visited_at) = CURDATE()"
//         );

//         // 6. This Month's Visitors (Distinct visitor IDs this month)
//         const [[{ monthlyVisitors }]] = await pool.query(
//             "SELECT COUNT(DISTINCT visitor_id) AS monthlyVisitors FROM site_analytics WHERE YEAR(visited_at) = YEAR(CURDATE()) AND MONTH(visited_at) = MONTH(CURDATE())"
//         );

//         // 7. Daily Visitors (Last 14 days, filled gaps)
//         const [dailyRaw] = await pool.query(
//             "SELECT DATE(visited_at) AS date, COUNT(DISTINCT visitor_id) AS count FROM site_analytics WHERE visited_at >= CURDATE() - INTERVAL 13 DAY GROUP BY DATE(visited_at) ORDER BY date ASC"
//         );
//         const dailyMap = {};
//         dailyRaw.forEach(d => { dailyMap[d.date] = parseInt(d.count); });
//         const dailyData = [];
//         for (let i = 13; i >= 0; i--) {
//             const d = new Date();
//             d.setDate(d.getDate() - i);
//             const key = d.toISOString().split('T')[0];
//             dailyData.push({ date: key, count: dailyMap[key] || 0 });
//         }

//         // 8. Monthly Visitors (Last 8 months, filled gaps)
//         const [monthlyRaw] = await pool.query(
//             "SELECT DATE_FORMAT(visited_at, '%Y-%m') AS month, COUNT(DISTINCT visitor_id) AS count FROM site_analytics WHERE visited_at >= DATE_FORMAT(CURDATE() - INTERVAL 7 MONTH, '%Y-%m-01') GROUP BY DATE_FORMAT(visited_at, '%Y-%m') ORDER BY month ASC"
//         );
//         const monthlyMap = {};
//         monthlyRaw.forEach(d => { monthlyMap[d.month] = parseInt(d.count); });
//         const monthlyData = [];
//         for (let i = 7; i >= 0; i--) {
//             const d = new Date();
//             d.setMonth(d.getMonth() - i);
//             const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
//             monthlyData.push({ month: key, count: monthlyMap[key] || 0 });
//         }

//         // 9. Individual Page Views (All valid pages, even if 0)
//         const [pageViewsRaw] = await pool.query(
//             "SELECT page_name, COUNT(*) AS views FROM site_analytics GROUP BY page_name ORDER BY views DESC"
//         );
//         const pageViewsMap = {};
//         pageViewsRaw.forEach(p => { pageViewsMap[p.page_name] = parseInt(p.views); });

//         const PAGE_LABELS = {
//             'index': 'Home', 'forex': 'Forex', 'crypto': 'Crypto',
//             'metals': 'Metals', 'indices': 'Indices', 'energies': 'Energies',
//             'deposit': 'Deposit', 'withdrawal': 'Withdrawal', 'news': 'News',
//             'platforms': 'Platforms', 'account': 'Account', 'about': 'About',
//             'ib': 'IB', 'legal': 'Legal', 'contact': 'Contact'
//         };

//         const pageViews = VALID_PAGES.map(p => ({
//             page: p,
//             label: PAGE_LABELS[p] || p,
//             views: pageViewsMap[p] || 0
//         })).sort((a, b) => b.views - a.views);

//         // 10. Recent Visitors (Last 60)
//         const [recentVisitors] = await pool.query(
//             "SELECT ip_address, page_name, device_type, country, city, browser, os, visited_at FROM site_analytics ORDER BY visited_at DESC LIMIT 60"
//         );

//         res.json({
//             stats: { totalVisitors, uniqueVisitors, activeUsers, totalPageViews, todayVisitors, monthlyVisitors },
//             charts: { dailyData, monthlyData },
//             pageViews,
//             recentVisitors
//         });

//     } catch (err) {
//         console.error("Site Analytics Error:", err.message);
//         res.status(500).json({ error: "Failed to fetch site analytics" });
//     }
// });


// // ============================================================================
// // START SERVER
// // ============================================================================
// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => console.log("Server running on port " + PORT));



require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const OpenAI = require("openai");
const uaParser = require("ua-parser-js");
const geoip = require("geoip-lite");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const app = express();

// ==========================================
// CORS CONFIGURATION
// ==========================================
const allowedOrigins = [
    'http://127.0.0.1:5500',
    'http://localhost:5500',
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.indexOf(origin) === -1) {
            const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
            return callback(new Error(msg), false);
        }
        return callback(null, true);
    },
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Session Configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'fallback_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 2,
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production'
    }
}));

// OpenAI Configuration
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || ""
});

// Slug Helper
function createSlug(title) {
    if (!title) return "news-" + Date.now();
    return title.toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/[\s_]+/g, "-")
        .replace(/-+/g, "-")
        .substring(0, 80);
}

// Multer Configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (!fs.existsSync("./uploads")) fs.mkdirSync("./uploads");
        cb(null, "./uploads");
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage }).array("images", 10);

// ==========================================
// DATABASE CONNECTION POOL
// ==========================================
const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "doinfx_news",
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// ==========================================
// AUTH MIDDLEWARE
// ==========================================
const requireAuth = (req, res, next) => {
    if (req.session && req.session.adminId) {
        return next();
    }
    return res.status(401).json({ error: "Unauthorized. Please login." });
};

// ==========================================
// DATABASE INITIALIZATION
// ==========================================
async function initDB() {
    try {
        // --- OLD analytics table (keep for article analytics) ---
        await pool.query(`
            CREATE TABLE IF NOT EXISTS analytics (
                id INT AUTO_INCREMENT PRIMARY KEY,
                session_id VARCHAR(255) NOT NULL,
                news_id INT,
                slug VARCHAR(255),
                ip_address VARCHAR(50),
                country VARCHAR(100),
                city VARCHAR(100),
                device_type VARCHAR(50),
                browser VARCHAR(50),
                os VARCHAR(50),
                entry_time DATETIME,
                exit_time DATETIME,
                duration_seconds INT DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // --- Admins table ---
        await pool.query(`
            CREATE TABLE IF NOT EXISTS admins (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // --- Default admin users ---
        const adminUsers = [
            { username: 'boss', password: 'boss123' },
            { username: 'manager', password: 'manager123' },
            { username: 'editor1', password: 'editor123456' },
            { username: 'writer1', password: 'writer123' },
            { username: 'admin', password: 'admin123' }
        ];

        for (const user of adminUsers) {
            const [rows] = await pool.query("SELECT * FROM admins WHERE username = ?", [user.username]);
            if (rows.length === 0) {
                const hashedPassword = await bcrypt.hash(user.password, 10);
                await pool.query("INSERT INTO admins (username, password) VALUES (?, ?)", [user.username, hashedPassword]);
                console.log("Created admin: " + user.username);
            }
        }

        // --- Fix news table columns ---
        try { await pool.query("ALTER TABLE news ADD COLUMN slug VARCHAR(255)"); } catch (e) {}
        try { await pool.query("ALTER TABLE news ADD COLUMN category VARCHAR(255)"); } catch (e) {}

        // --- Add page_name to old analytics if missing ---
        const [columns] = await pool.query("SHOW COLUMNS FROM analytics LIKE 'page_name'");
        if (columns.length === 0) {
            try {
                await pool.query("ALTER TABLE analytics ADD COLUMN page_name VARCHAR(255)");
                console.log("Column 'page_name' added to analytics table.");
            } catch (err) {
                console.error("Failed to add page_name column:", err.message);
            }
        }

        // --- Fix null slugs in news ---
        const [nullSlugs] = await pool.query("SELECT id, title FROM news WHERE slug IS NULL OR slug = ''");
        if (nullSlugs.length > 0) {
            for (const row of nullSlugs) {
                const slug = createSlug(row.title);
                await pool.query("UPDATE news SET slug = ? WHERE id = ?", [slug, row.id]);
            }
        }

        // ==========================================
        // NEW: site_analytics TABLE (Website Analytics)
        // ==========================================
        await pool.query(`
            CREATE TABLE IF NOT EXISTS site_analytics (
                id INT AUTO_INCREMENT PRIMARY KEY,
                visitor_id VARCHAR(100) NOT NULL,
                ip_address VARCHAR(50),
                page_name VARCHAR(100) NOT NULL,
                country VARCHAR(100) DEFAULT 'Unknown',
                city VARCHAR(100) DEFAULT 'Unknown',
                device_type VARCHAR(50) DEFAULT 'Desktop',
                browser VARCHAR(50) DEFAULT 'Unknown',
                os VARCHAR(50) DEFAULT 'Unknown',
                visited_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_visitor_id (visitor_id),
                INDEX idx_page_name (page_name),
                INDEX idx_visited_at (visited_at),
                INDEX idx_ip_address (ip_address)
            )
        `);
        console.log("site_analytics table ready.");

        console.log("Database initialized successfully.");
    } catch (err) {
        console.log("DB Init Error:", err.message);
    }
}
initDB();

// ==========================================
// ADMIN AUTH ROUTES
// ==========================================

app.post("/admin/login", async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: "Username and password required" });
    }
    try {
        const [rows] = await pool.query("SELECT * FROM admins WHERE username = ?", [username]);
        if (rows.length === 0) return res.status(401).json({ error: "Invalid credentials" });
        const admin = rows[0];
        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) return res.status(401).json({ error: "Invalid credentials" });
        req.session.adminId = admin.id;
        req.session.adminUser = admin.username;
        res.json({ message: "Login successful", user: { id: admin.id, username: admin.username } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
    }
});

app.get("/admin/check", (req, res) => {
    if (req.session.adminId) {
        return res.json({ loggedIn: true, user: { id: req.session.adminId, username: req.session.adminUser } });
    }
    res.json({ loggedIn: false });
});

app.post("/admin/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) return res.status(500).json({ error: "Could not log out" });
        res.json({ message: "Logged out" });
    });
});

// ==========================================
// PROTECTED NEWS ROUTES
// ==========================================

app.post("/add-news", requireAuth, upload, async (req, res) => {
    try {
        const { title, content, category } = req.body;
        const slug = createSlug(title);
        const images = req.files.map(f => "/uploads/" + f.filename);
        await pool.query(
            "INSERT INTO news (title, content, images, slug, views, date, category) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [title, content, JSON.stringify(images), slug, 0, new Date(), category || null]
        );
        res.json({ message: "News Added" });
    } catch (err) {
        console.error(err);
        res.status(500).send("Error adding news");
    }
});

app.put("/update-news/:id", requireAuth, upload, async (req, res) => {
    try {
        const { title, content, category } = req.body;
        const slug = createSlug(title);
        let query, values;
        if (req.files && req.files.length > 0) {
            const images = req.files.map(f => "/uploads/" + f.filename);
            query = "UPDATE news SET title=?, content=?, images=?, slug=?, category=? WHERE id=?";
            values = [title, content, JSON.stringify(images), slug, category || null, req.params.id];
        } else {
            query = "UPDATE news SET title=?, content=?, slug=?, category=? WHERE id=?";
            values = [title, content, slug, category || null, req.params.id];
        }
        await pool.query(query, values);
        res.json({ message: "Updated" });
    } catch (err) {
        res.status(500).send("Error updating");
    }
});

app.delete("/news/:id", requireAuth, async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT images FROM news WHERE id=?", [req.params.id]);
        if (rows.length && rows[0].images) {
            const imgs = JSON.parse(rows[0].images);
            imgs.forEach(img => {
                const filePath = path.join(__dirname, img);
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            });
        }
        await pool.query("DELETE FROM news WHERE id=?", [req.params.id]);
        res.json({ message: "Deleted" });
    } catch (err) {
        res.status(500).send("Error deleting");
    }
});

// ==========================================
// PROTECTED ANALYTICS DATA (OLD - Articles)
// ==========================================
app.get("/analytics/data", requireAuth, async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT a.*, n.title, n.images
            FROM analytics a
            JOIN news n ON a.news_id = n.id
            ORDER BY a.entry_time DESC
            LIMIT 100
        `);
        const data = rows.map(r => ({ ...r, image: r.images ? JSON.parse(r.images)[0] : null }));
        res.json(data);
    } catch (err) {
        res.status(500).send("Error fetching analytics");
    }
});

// ==========================================
// PUBLIC NEWS ROUTES
// ==========================================

app.get("/news", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT * FROM news ORDER BY id DESC");
        res.json(rows);
    } catch (err) {
        res.status(500).send("Error fetching news");
    }
});

app.get("/news/:id", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT * FROM news WHERE id = ?", [req.params.id]);
        if (!rows.length) return res.status(404).json({ message: "Not found" });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).send("Error");
    }
});

app.get("/news/slug/:slug", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT * FROM news WHERE slug=?", [req.params.slug]);
        if (!rows.length) return res.status(404).json({ message: "Not found" });
        await pool.query("UPDATE news SET views = views + 1 WHERE slug=?", [req.params.slug]);
        res.json(rows[0]);
    } catch (err) {
        res.status(500).send("Error");
    }
});

app.post("/generate-ai-content", async (req, res) => {
    try {
        const { topic } = req.body;
        if (!topic) return res.status(400).json({ error: "Topic required" });
        const data = {
            title: "Market Analysis: " + topic,
            content: "<p>Comprehensive analysis of " + topic + " indicates a bullish trend. Key support levels are holding steady.</p>",
            views: 0
        };
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: "AI failed" });
    }
});

// ==========================================
// OLD ANALYTICS TRACKING (Article Pages)
// ==========================================

function getGeoData(ip) {
    if (ip === '::1' || ip === '127.0.0.1' || ip === '::ffff:127.0.0.1') {
        return { country: 'Local', city: 'Dev Machine' };
    }
    const geo = geoip.lookup(ip);
    return geo ? { country: geo.country, city: geo.city } : { country: 'Unknown', city: 'Unknown' };
}

app.post("/analytics/enter", async (req, res) => {
    try {
        const { slug, sessionId, pageName } = req.body;
        let newsId = null;
        let finalPageName = pageName || 'Direct Visit';
        if (slug) {
            const [newsRows] = await pool.query("SELECT id FROM news WHERE slug = ?", [slug]);
            if (newsRows.length > 0) {
                newsId = newsRows[0].id;
                finalPageName = 'Article: ' + slug;
            }
        }
        const ua = uaParser(req.headers['user-agent']);
        const deviceType = ua.device.type || 'Desktop';
        const browser = ua.browser.name || 'Unknown';
        const os = ua.os.name || 'Unknown';
        let ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
        if (ip && ip.includes('::ffff:')) ip = ip.split(':').pop();
        const geo = getGeoData(ip);
        await pool.query(
            "INSERT INTO analytics (session_id, news_id, slug, ip_address, country, city, device_type, browser, os, entry_time, page_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)",
            [sessionId, newsId, slug, ip, geo.country, geo.city, deviceType, browser, os, finalPageName]
        );
        res.json({ success: true });
    } catch (err) {
        console.error("Analytics Enter Error:", err);
        res.status(500).send("Error");
    }
});

app.post("/analytics/exit", async (req, res) => {
    try {
        let data = req.body;
        if (typeof req.body === 'string') { try { data = JSON.parse(req.body); } catch (e) { data = {}; } }
        const { slug, sessionId } = data;
        if (!slug || !sessionId) return res.status(400).send("Missing data");
        const [rows] = await pool.query(
            "SELECT entry_time FROM analytics WHERE session_id = ? AND slug = ? ORDER BY id DESC LIMIT 1",
            [sessionId, slug]
        );
        if (rows.length > 0) {
            const entryTime = new Date(rows[0].entry_time);
            const now = new Date();
            const durationSeconds = Math.floor((now - entryTime) / 1000);
            await pool.query(
                "UPDATE analytics SET exit_time = NOW(), duration_seconds = ? WHERE session_id = ? AND slug = ?",
                [durationSeconds, sessionId, slug]
            );
        }
        res.json({ success: true });
    } catch (err) {
        res.status(500).send("Error");
    }
});

// ==========================================
// OLD: Website Analytics API (keep for backward compat)
// ==========================================
app.get("/api/website-analytics", requireAuth, async (req, res) => {
    try {
        const [[{ totalVisitors }]] = await pool.query("SELECT COUNT(DISTINCT session_id) as totalVisitors FROM analytics");
        const [[{ totalPageViews }]] = await pool.query("SELECT COUNT(*) as totalPageViews FROM analytics");
        const [[{ uniqueVisitors }]] = await pool.query("SELECT COUNT(DISTINCT ip_address) as uniqueVisitors FROM analytics");
        const [[{ activeUsers }]] = await pool.query("SELECT COUNT(DISTINCT session_id) as activeUsers FROM analytics WHERE entry_time >= NOW() - INTERVAL 5 MINUTE");
        const [dailyData] = await pool.query("SELECT DATE(entry_time) as date, COUNT(DISTINCT session_id) as count FROM analytics WHERE entry_time >= DATE(NOW()) - INTERVAL 7 DAY GROUP BY DATE(entry_time) ORDER BY date ASC");
        const [monthlyData] = await pool.query("SELECT MONTHNAME(entry_time) as month, COUNT(DISTINCT session_id) as count FROM analytics WHERE entry_time >= DATE(NOW()) - INTERVAL 6 MONTH GROUP BY MONTH(entry_time) ORDER BY MONTH(entry_time) ASC");
        const [recentVisitors] = await pool.query("SELECT ip_address, page_name, device_type, entry_time, country, city FROM analytics ORDER BY entry_time DESC LIMIT 50");
        res.json({ stats: { totalVisitors, totalPageViews, uniqueVisitors, activeUsers }, charts: { dailyData, monthlyData }, recentVisitors });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch analytics" });
    }
});









// ============================================================================
// NEW: SITE ANALYTICS SYSTEM (Completely Separate — No Old Logic)
// ============================================================================

// --- VALID PAGES LIST ---
const VALID_PAGES = [
    'index', 'forex', 'crypto', 'metals', 'indices', 'energies',
    'deposit', 'withdrawal', 'news', 'platforms', 'account',
    'about', 'ib', 'legal', 'contact'
];

// --- TRACK VISIT ENDPOINT ---
app.post("/track/visit", async (req, res) => {
    try {
        const { visitorId, pageName } = req.body;

        if (!visitorId || !pageName) {
            return res.status(400).json({ error: "Missing visitorId or pageName" });
        }

        const normalizedPage = pageName.toLowerCase().trim();

        if (!VALID_PAGES.includes(normalizedPage)) {
            return res.json({ success: true, tracked: false, reason: "Untracked page" });
        }

        const ua = uaParser(req.headers['user-agent'] || '');
        const deviceType = ua.device.type || 'Desktop';
        const browser = ua.browser.name || 'Unknown';
        const os = ua.os.name || 'Unknown';

        let ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress || '';
        if (ip && ip.includes('::ffff:')) ip = ip.split(':').pop();
        if (ip && ip.includes(',')) ip = ip.split(',')[0].trim();

        const geo = getGeoData(ip);

        await pool.query(
            "INSERT INTO site_analytics (visitor_id, ip_address, page_name, country, city, device_type, browser, os, visited_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())",
            [visitorId, ip, normalizedPage, geo.country, geo.city, deviceType, browser, os]
        );

        res.json({ success: true, tracked: true });
    } catch (err) {
        console.error("Track Visit Error:", err.message);
        res.status(500).json({ error: "Tracking failed" });
    }
});

// --- DASHBOARD DATA ENDPOINT ---
app.get("/api/site-analytics", requireAuth, async (req, res) => {
    try {

        // 1. Total Visitors
        const [[{ totalVisitors }]] = await pool.query(
            "SELECT COUNT(DISTINCT visitor_id) AS totalVisitors FROM site_analytics"
        );

        // 2. Unique Visitors
        const [[{ uniqueVisitors }]] = await pool.query(
            "SELECT COUNT(DISTINCT ip_address) AS uniqueVisitors FROM site_analytics"
        );

        // 3. Active Users
        const [[{ activeUsers }]] = await pool.query(
            "SELECT COUNT(DISTINCT visitor_id) AS activeUsers FROM site_analytics WHERE visited_at >= NOW() - INTERVAL 5 MINUTE"
        );

        // 4. Total Page Views
        const [[{ totalPageViews }]] = await pool.query(
            "SELECT COUNT(*) AS totalPageViews FROM site_analytics"
        );

        // 5. Today's Visitors
        const [[{ todayVisitors }]] = await pool.query(
            "SELECT COUNT(DISTINCT visitor_id) AS todayVisitors FROM site_analytics WHERE DATE(visited_at) = CURDATE()"
        );

        // 6. This Month's Visitors
        const [[{ monthlyVisitors }]] = await pool.query(
            "SELECT COUNT(DISTINCT visitor_id) AS monthlyVisitors FROM site_analytics WHERE YEAR(visited_at) = YEAR(CURDATE()) AND MONTH(visited_at) = MONTH(CURDATE())"
        );

        // 7. Daily Visitors (Last 14 days)
        const [dailyRaw] = await pool.query(
            "SELECT DATE(visited_at) AS date, COUNT(DISTINCT visitor_id) AS count FROM site_analytics WHERE visited_at >= CURDATE() - INTERVAL 13 DAY GROUP BY DATE(visited_at) ORDER BY date ASC"
        );
        const dailyMap = {};
        dailyRaw.forEach(d => { dailyMap[d.date] = parseInt(d.count); });
        const dailyData = [];
        for (let i = 13; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = d.toISOString().split('T')[0];
            dailyData.push({ date: key, count: dailyMap[key] || 0 });
        }

        // 8. Monthly Visitors (Last 8 months)
        const [monthlyRaw] = await pool.query(
            "SELECT DATE_FORMAT(visited_at, '%Y-%m') AS month, COUNT(DISTINCT visitor_id) AS count FROM site_analytics WHERE visited_at >= DATE_FORMAT(CURDATE() - INTERVAL 7 MONTH, '%Y-%m-01') GROUP BY DATE_FORMAT(visited_at, '%Y-%m') ORDER BY month ASC"
        );
        const monthlyMap = {};
        monthlyRaw.forEach(d => { monthlyMap[d.month] = parseInt(d.count); });
        const monthlyData = [];
        for (let i = 7; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
            monthlyData.push({ month: key, count: monthlyMap[key] || 0 });
        }

        // 9. Individual Page Views
        const [pageViewsRaw] = await pool.query(
            "SELECT page_name, COUNT(*) AS views FROM site_analytics GROUP BY page_name ORDER BY views DESC"
        );
        const pageViewsMap = {};
        pageViewsRaw.forEach(p => { pageViewsMap[p.page_name] = parseInt(p.views); });

        const PAGE_LABELS = {
            'index': 'Home', 'forex': 'Forex', 'crypto': 'Crypto',
            'metals': 'Metals', 'indices': 'Indices', 'energies': 'Energies',
            'deposit': 'Deposit', 'withdrawal': 'Withdrawal', 'news': 'News',
            'platforms': 'Platforms', 'account': 'Account', 'about': 'About',
            'ib': 'IB', 'legal': 'Legal', 'contact': 'Contact'
        };

        const pageViews = VALID_PAGES.map(p => ({
            page: p,
            label: PAGE_LABELS[p] || p,
            views: pageViewsMap[p] || 0
        })).sort((a, b) => b.views - a.views);

        // 10. Recent Visitors
        const [recentVisitors] = await pool.query(
            "SELECT ip_address, page_name, device_type, country, city, browser, os, visited_at FROM site_analytics ORDER BY visited_at DESC LIMIT 60"
        );

           // ==========================================
        // 11. DEVICE BREAKDOWN
        // ==========================================
        const [deviceRaw] = await pool.query(
            "SELECT device_type, COUNT(*) AS count FROM site_analytics GROUP BY device_type"
        );
        const deviceMap = {};
        deviceRaw.forEach(d => { deviceMap[d.device_type] = parseInt(d.count); });
        const deviceBreakdown = [
            { device: 'Desktop', count: deviceMap['Desktop'] || 0 },
            { device: 'Mobile', count: deviceMap['Mobile'] || 0 },
            { device: 'Tablet', count: deviceMap['Tablet'] || 0 },
            { device: 'Other', count: (deviceMap['Other'] || 0) + (deviceMap['undefined'] || 0) }
        ];

        // ==========================================
        // 12. BROWSER BREAKDOWN
        // ==========================================
        const [browserRaw] = await pool.query(
            "SELECT browser, COUNT(*) AS count FROM site_analytics GROUP BY browser ORDER BY count DESC LIMIT 8"
        );
        const browserBreakdown = browserRaw.map(b => ({
            browser: b.browser || 'Unknown',
            count: parseInt(b.count)
        }));

        // ==========================================
        // 13. TOP COUNTRIES
        // ==========================================
        const [countryRaw] = await pool.query(
            "SELECT country, COUNT(*) AS count FROM site_analytics WHERE country != 'Unknown' GROUP BY country ORDER BY count DESC LIMIT 8"
        );
        const topCountries = countryRaw.map(c => ({
            country: c.country,
            count: parseInt(c.count)
        }));

        res.json({
            stats: { totalVisitors, uniqueVisitors, activeUsers, totalPageViews, todayVisitors, monthlyVisitors },
            charts: { dailyData, monthlyData },
            pageViews,
            recentVisitors,
            deviceBreakdown,
            browserBreakdown,
            topCountries
        });

    } catch (err) {
        console.error("Site Analytics Error:", err.message);
        res.status(500).json({ error: "Failed to fetch site analytics" });
    }
});


// ============================================================================
// START SERVER
// ============================================================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log("Server running on port " + PORT));

