/* ══════════════════════════════════════════
   server.js – UniTask Backend (Node.js + Express)
   Submission 2: Connect to MySQL and run this
══════════════════════════════════════════ */

const express = require("express");
const mysql   = require("mysql2");
const cors    = require("cors");

const app  = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static("../"));

/* ── MySQL Connection ── */
const db = mysql.createConnection({
  host:     "localhost",
  user:     "root",
  password: "your_password",
  database: "unitask_db"
});

db.connect(err => {
  if (err) { console.error("DB connection failed:", err); return; }
  console.log("Connected to MySQL");
});

/* ── Sanitize helper ── */
function sanitize(str) {
  if (!str) return "";
  return String(str).replace(/[<>'"]/g, "").trim().slice(0, 500);
}

/* ══════════════════
   CONTACTS API
══════════════════ */

/* POST /api/contact – Save contact message */
app.post("/api/contact", (req, res) => {
  const { firstName, lastName, email, mobile, dob, gender, language, subject, message } = req.body;

  /* Backend Validation */
  const errors = [];
  if (!firstName || firstName.length < 2 || firstName.length > 40)
    errors.push("Invalid first name.");
  if (!lastName  || lastName.length  < 2 || lastName.length  > 40)
    errors.push("Invalid last name.");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
    errors.push("Invalid email.");
  if (!mobile || !/^[\+]?[0-9\s\-]{9,15}$/.test(mobile))
    errors.push("Invalid mobile.");
  if (!dob)    errors.push("Date of birth required.");
  if (!gender) errors.push("Gender required.");
  if (!language) errors.push("Language required.");
  if (!message || message.length < 10 || message.length > 500)
    errors.push("Message must be 10-500 characters.");

  if (errors.length > 0) {
    return res.status(400).json({ success: false, errors });
  }

  const sql = `INSERT INTO contacts
    (first_name, last_name, email, mobile, dob, gender, language, subject, message)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

  const values = [
    sanitize(firstName), sanitize(lastName),
    sanitize(email),     sanitize(mobile),
    sanitize(dob),       sanitize(gender),
    sanitize(language),  sanitize(subject),
    sanitize(message)
  ];

  db.query(sql, values, (err) => {
    if (err) {
      console.error("DB insert error:", err);
      return res.status(500).json({ success: false, error: "Server error." });
    }
    res.json({ success: true, message: "Message saved." });
  });
});

/* GET /api/contacts – View all contacts */
app.get("/api/contacts", (req, res) => {
  db.query("SELECT * FROM contacts ORDER BY created_at DESC", (err, rows) => {
    if (err) return res.status(500).json({ error: "Server error." });
    res.json({ success: true, data: rows });
  });
});

/* ══════════════════
   PROJECTS API
══════════════════ */

app.get("/api/projects", (req, res) => {
  db.query("SELECT * FROM projects ORDER BY deadline ASC", (err, rows) => {
    if (err) return res.status(500).json({ error: "Server error." });
    res.json({ success: true, data: rows });
  });
});

app.post("/api/projects", (req, res) => {
  const { name, subjectId, deadline, weight, desc } = req.body;
  const errors = [];
  if (!name || name.length > 100) errors.push("Project name required (max 100).");
  if (!subjectId)                 errors.push("Subject required.");
  if (!deadline)                  errors.push("Deadline required.");
  if (errors.length > 0) return res.status(400).json({ success: false, errors });

  const sql = "INSERT INTO projects (name, subject_id, deadline, weight, description) VALUES (?,?,?,?,?)";
  db.query(sql, [sanitize(name), sanitize(subjectId), deadline, Number(weight)||20, sanitize(desc)], (err, result) => {
    if (err) return res.status(500).json({ error: "Server error." });
    res.json({ success: true, id: result.insertId });
  });
});

/* ══════════════════
   TASKS API
══════════════════ */

app.get("/api/tasks/:projectId", (req, res) => {
  db.query("SELECT * FROM tasks WHERE project_id = ?", [req.params.projectId], (err, rows) => {
    if (err) return res.status(500).json({ error: "Server error." });
    res.json({ success: true, data: rows });
  });
});

app.post("/api/tasks", (req, res) => {
  const { title, projectId, deadline, status, priority } = req.body;
  if (!title || title.length > 120) return res.status(400).json({ error: "Title required (max 120)." });
  if (!projectId)                   return res.status(400).json({ error: "Project required." });
  const validStatus   = ["todo","doing","done"].includes(status)    ? status    : "todo";
  const validPriority = ["low","medium","high"].includes(priority)  ? priority  : "medium";

  const sql = "INSERT INTO tasks (title, project_id, deadline, status, priority) VALUES (?,?,?,?,?)";
  db.query(sql, [sanitize(title), sanitize(projectId), deadline||null, validStatus, validPriority], (err, result) => {
    if (err) return res.status(500).json({ error: "Server error." });
    res.json({ success: true, id: result.insertId });
  });
});

app.patch("/api/tasks/:id", (req, res) => {
  const { status } = req.body;
  const valid = ["todo","doing","done"].includes(status) ? status : "todo";
  db.query("UPDATE tasks SET status = ? WHERE id = ?", [valid, req.params.id], (err) => {
    if (err) return res.status(500).json({ error: "Server error." });
    res.json({ success: true });
  });
});

app.listen(PORT, () => console.log(`UniTask server running on http://localhost:${PORT}`));
