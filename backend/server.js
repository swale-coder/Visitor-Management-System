const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const bcrypt = require("bcryptjs");
const QRCode = require("qrcode");
const { v4: uuidv4 } = require("uuid");

const db = require("./db");
const { signToken, authRequired } = require("./auth");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(express.static(path.join(__dirname, "..", "public")));

const UPLOAD_DIR = path.join(__dirname, "uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${uuidv4()}.jpg`),
});
const upload = multer({ storage });

// ---------- Helpers ----------
function visitorPublic(v) {
  return v;
}

function todayDateStr() {
  return new Date().toISOString().slice(0, 10);
}

// ---------- AUTH ----------
// POST /auth/login  { email, password }
app.post("/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "Email and password required" });
  const user = db.find("users", (u) => u.email.toLowerCase() === String(email).toLowerCase());
  if (!user) return res.status(401).json({ error: "Invalid credentials" });
  const ok = bcrypt.compareSync(password, user.password);
  if (!ok) return res.status(401).json({ error: "Invalid credentials" });
  const token = signToken(user);
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

// ---------- VISITOR ----------
// Accepts either multipart form (photo file) or JSON with base64 photo (from webcam capture)
app.post("/visitor/register", upload.single("photo"), (req, res) => {
  try {
    const body = req.body || {};
    const required = ["full_name", "mobile_number", "address", "purpose_of_visit", "department", "officer_name"];
    for (const f of required) {
      if (!body[f] || !String(body[f]).trim()) {
        return res.status(400).json({ error: `${f.replace(/_/g, " ")} is required` });
      }
    }

    let photo_path = null;
    if (req.file) {
      photo_path = `/uploads/${req.file.filename}`;
    } else if (body.photo_base64) {
      const matches = String(body.photo_base64).match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/);
      if (matches) {
        const ext = matches[1] === "png" ? "png" : "jpg";
        const filename = `${Date.now()}-${uuidv4()}.${ext}`;
        fs.writeFileSync(path.join(UPLOAD_DIR, filename), Buffer.from(matches[2], "base64"));
        photo_path = `/uploads/${filename}`;
      }
    }

    const visitor = db.insert("visitors", {
      full_name: body.full_name.trim(),
      mobile_number: body.mobile_number.trim(),
      address: body.address.trim(),
      purpose_of_visit: body.purpose_of_visit.trim(),
      department: body.department.trim(),
      officer_name: body.officer_name.trim(),
      photo_path,
      status: "pending",
    });

    res.json({ message: "Registration submitted. Await admin approval.", visitor });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Registration failed" });
  }
});

// Visitor checks their own status / pass
app.get("/visitor/status/:id", (req, res) => {
  const visitor = db.find("visitors", (v) => v.id === Number(req.params.id));
  if (!visitor) return res.status(404).json({ error: "Visitor not found" });
  const pass = db.find("visitor_passes", (p) => p.visitor_id === visitor.id);
  res.json({ visitor, pass: pass || null });
});

// ---------- ADMIN ----------
app.get("/admin/visitors", authRequired(["admin"]), (req, res) => {
  const { status, q } = req.query;
  let list = db.all("visitors").slice().sort((a, b) => b.id - a.id);
  if (status) list = list.filter((v) => v.status === status);
  if (q) {
    const term = String(q).toLowerCase();
    list = list.filter(
      (v) =>
        v.full_name.toLowerCase().includes(term) ||
        v.mobile_number.includes(term) ||
        v.department.toLowerCase().includes(term) ||
        v.officer_name.toLowerCase().includes(term)
    );
  }
  const passes = db.all("visitor_passes");
  const enriched = list.map((v) => ({
    ...v,
    pass: passes.find((p) => p.visitor_id === v.id) || null,
  }));
  res.json({ visitors: enriched });
});

app.get("/admin/stats", authRequired(["admin"]), (req, res) => {
  const visitors = db.all("visitors");
  const passes = db.all("visitor_passes");
  res.json({
    total: visitors.length,
    pending: visitors.filter((v) => v.status === "pending").length,
    approved: visitors.filter((v) => v.status === "approved").length,
    rejected: visitors.filter((v) => v.status === "rejected").length,
    checked_in: passes.filter((p) => p.status === "checked_in").length,
    checked_out: passes.filter((p) => p.status === "checked_out").length,
  });
});

app.post("/admin/approve/:id", authRequired(["admin"]), async (req, res) => {
  const visitor = db.find("visitors", (v) => v.id === Number(req.params.id));
  if (!visitor) return res.status(404).json({ error: "Visitor not found" });
  if (visitor.status === "approved") return res.status(400).json({ error: "Already approved" });

  const updated = db.update("visitors", visitor.id, { status: "approved" });

  const pass_code = `AMC-${visitor.id}-${uuidv4().slice(0, 8).toUpperCase()}`;
  const qr_data_url = await QRCode.toDataURL(pass_code, { width: 300, margin: 1 });

  const pass = db.insert("visitor_passes", {
    visitor_id: visitor.id,
    pass_code,
    qr_data_url,
    valid_date: todayDateStr(),
    status: "issued",
  });

  res.json({ message: "Visitor approved & pass generated", visitor: updated, pass });
});

app.post("/admin/reject/:id", authRequired(["admin"]), (req, res) => {
  const visitor = db.find("visitors", (v) => v.id === Number(req.params.id));
  if (!visitor) return res.status(404).json({ error: "Visitor not found" });
  const updated = db.update("visitors", visitor.id, { status: "rejected" });
  res.json({ message: "Visitor rejected", visitor: updated });
});

// ---------- SECURITY ----------
// Scan endpoint: looks up pass by pass_code, toggles check-in/check-out automatically
app.post("/security/scan", authRequired(["security", "admin"]), (req, res) => {
  const { pass_code } = req.body || {};
  if (!pass_code) return res.status(400).json({ error: "pass_code required" });

  const pass = db.find("visitor_passes", (p) => p.pass_code === pass_code);
  if (!pass) return res.status(404).json({ error: "Invalid or unknown QR pass" });

  const visitor = db.find("visitors", (v) => v.id === pass.visitor_id);

  if (pass.status === "issued") {
    return res.json({ action: "ready_check_in", pass, visitor });
  } else if (pass.status === "checked_in") {
    return res.json({ action: "ready_check_out", pass, visitor });
  } else {
    return res.json({ action: "already_checked_out", pass, visitor });
  }
});

app.post("/security/checkin/:id", authRequired(["security", "admin"]), (req, res) => {
  const pass = db.find("visitor_passes", (p) => p.id === Number(req.params.id));
  if (!pass) return res.status(404).json({ error: "Pass not found" });
  if (pass.status !== "issued") return res.status(400).json({ error: "Pass not eligible for check-in" });

  const updated = db.update("visitor_passes", pass.id, { status: "checked_in" });
  db.insert("visit_logs", {
    visitor_id: pass.visitor_id,
    pass_id: pass.id,
    action: "check_in",
    scanned_by: req.user.id,
  });
  res.json({ message: "Checked in successfully", pass: updated });
});

app.post("/security/checkout/:id", authRequired(["security", "admin"]), (req, res) => {
  const pass = db.find("visitor_passes", (p) => p.id === Number(req.params.id));
  if (!pass) return res.status(404).json({ error: "Pass not found" });
  if (pass.status !== "checked_in") return res.status(400).json({ error: "Pass not eligible for check-out" });

  const updated = db.update("visitor_passes", pass.id, { status: "checked_out" });
  db.insert("visit_logs", {
    visitor_id: pass.visitor_id,
    pass_id: pass.id,
    action: "check_out",
    scanned_by: req.user.id,
  });
  res.json({ message: "Checked out successfully", pass: updated });
});

// Fallback to index for SPA-style routes (not strictly needed, static pages used)
app.get("/health", (req, res) => res.json({ ok: true, service: "AMC Smart VMS", poweredBy: "Aiventra AI" }));

app.listen(PORT, () => {
  console.log(`AMC Smart Visitor Management System running on http://localhost:${PORT}`);
  console.log("Powered by Aiventra AI");
});
