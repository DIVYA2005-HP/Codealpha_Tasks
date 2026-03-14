const express = require("express");
const cors = require("cors");
const path = require("path");
const db = require("./db");

const app = express();
const PORT = 5000;

/* ===============================
   MIDDLEWARE
================================= */
app.use(cors());
app.use(express.json());

/* ===============================
   SERVE FRONTEND
================================= */
const frontendPath = path.join(__dirname, "..", "frontend");
app.use(express.static(frontendPath));

// Root route -> index page
app.get("/", (req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});

/* ===============================
   PLACE ORDER API
================================= */
app.post("/api/orders", (req, res) => {

  let name;
  let email;
  let addressString;
  let items;
  let total;

  if (req.body.customer && req.body.address) {

    // Structured payload from checkout.html
    const { customer, address } = req.body;

    items = req.body.items;
    total = Number(req.body.total) || 0;

    name = customer.fullName;
    email = customer.email;

    const parts = [
      address.street,
      address.city,
      address.state,
      address.postalCode,
      address.country
    ].filter(Boolean);

    addressString = parts.join(", ");

  } else {

    // Old payload format
    name = req.body.name;
    email = req.body.email;
    addressString = req.body.address;
    items = req.body.items;
    total = Number(req.body.total) || 0;

  }

  if (!name || !email || !addressString || !items || !total) {
    return res.status(400).json({
      success: false,
      message: "Missing required fields"
    });
  }

  db.run(
    "INSERT INTO orders (name, email, address, total) VALUES (?, ?, ?, ?)",
    [name, email, addressString, total],
    function (err) {

      if (err) {
        console.error("Database error:", err);

        return res.status(500).json({
          success: false,
          message: "Database error"
        });
      }

      console.log("Order placed successfully. ID:", this.lastID);

      res.json({
        success: true,
        id: this.lastID,
        message: "Order placed successfully"
      });
    }
  );
});

/* ===============================
   GET ORDER BY ID (TRACK ORDER)
================================= */
app.get("/api/orders/:id", (req, res) => {

  const orderId = req.params.id;

  db.get(
    "SELECT * FROM orders WHERE id = ?",
    [orderId],
    (err, row) => {

      if (err) {
        console.error(err);

        return res.status(500).json({
          message: "Database error"
        });
      }

      if (!row) {
        return res.status(404).json({
          message: "Order not found"
        });
      }

      res.json(row);
    }
  );
});

/* ===============================
   GET ALL ORDERS (ADMIN / TEST)
================================= */
app.get("/api/orders", (req, res) => {

  db.all("SELECT * FROM orders ORDER BY id DESC", [], (err, rows) => {

    if (err) {
      console.error(err);

      return res.status(500).json({
        message: "Database error"
      });
    }

    res.json(rows);
  });

});

/* ===============================
   START SERVER
================================= */
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});