const bcrypt = require("bcryptjs");
const db = require("./db");

function seed() {
  db.reset();

  const adminPass = bcrypt.hashSync("admin123", 8);
  const secPass = bcrypt.hashSync("security123", 8);

  db.insert("users", {
    name: "AMC Admin",
    email: "admin@amc.gov.in",
    password: adminPass,
    role: "admin",
  });

  db.insert("users", {
    name: "Security Guard",
    email: "security@amc.gov.in",
    password: secPass,
    role: "security",
  });

  console.log("Seed complete.");
  console.log("Admin login   -> admin@amc.gov.in / admin123");
  console.log("Security login-> security@amc.gov.in / security123");
}

seed();
