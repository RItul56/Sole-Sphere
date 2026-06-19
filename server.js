require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mysql = require("mysql2/promise");
const path = require("path");

const app = express();
const port = Number(process.env.PORT || 3000);
const jwtSecret = process.env.JWT_SECRET || "replace-this-secret";

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "sole_sphere",
  waitForConnections: true,
  connectionLimit: 10
});

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

function signUser(user) {
  return jwt.sign({ id: user.id, role: user.role }, jwtSecret, { expiresIn: "7d" });
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || "customer"
  };
}

async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ message: "Authentication required" });
  try {
    req.user = jwt.verify(token, jwtSecret);
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
}

app.get("/api/health", async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok", database: "connected" });
});

app.get("/api/products", async (req, res) => {
  const filters = [];
  const params = [];
  const filterMap = {
    brand: "b.name",
    category: "c.name",
    gender: "p.gender",
    color: "p.color"
  };

  Object.entries(filterMap).forEach(([queryKey, column]) => {
    if (req.query[queryKey]) {
      filters.push(`${column} = ?`);
      params.push(req.query[queryKey]);
    }
  });

  if (req.query.maxPrice) {
    filters.push("p.price <= ?");
    params.push(Number(req.query.maxPrice));
  }

  if (req.query.rating) {
    filters.push("p.rating >= ?");
    params.push(Number(req.query.rating));
  }

  const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
  const [rows] = await pool.query(
    `SELECT p.id, p.name, p.slug, p.price, p.rating, p.gender, p.color, p.image_url,
            p.description, i.stock_quantity, b.name AS brand, c.name AS category
       FROM products p
       JOIN brands b ON b.id = p.brand_id
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN inventory i ON i.product_id = p.id
       ${whereClause}
       ORDER BY p.featured DESC, p.rating DESC, p.created_at DESC`,
    params
  );
  res.json(rows);
});

app.get("/api/products/:slug", async (req, res) => {
  const [[product]] = await pool.query(
    `SELECT p.*, b.name AS brand, c.name AS category, i.stock_quantity
       FROM products p
       JOIN brands b ON b.id = p.brand_id
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN inventory i ON i.product_id = p.id
      WHERE p.slug = ?`,
    [req.params.slug]
  );
  if (!product) return res.status(404).json({ message: "Product not found" });

  const [sizes] = await pool.query("SELECT country_system, size_value FROM product_sizes WHERE product_id = ?", [product.id]);
  const [reviews] = await pool.query(
    `SELECT r.rating, r.title, r.comment, u.name AS reviewer
       FROM reviews r
       JOIN users u ON u.id = r.user_id
      WHERE r.product_id = ?
      ORDER BY r.created_at DESC`,
    [product.id]
  );
  res.json({ ...product, sizes, reviews });
});

app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: "Name, email, and password are required" });

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'customer')",
      [name, email, passwordHash]
    );
    const user = { id: result.insertId, name, email, role: "customer" };
    res.status(201).json({ user: publicUser(user), token: signUser(user) });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "Email already registered" });
    throw error;
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const [[user]] = await pool.query("SELECT id, name, email, password_hash, role FROM users WHERE email = ?", [email]);
  if (!user) return res.status(401).json({ message: "Invalid email or password" });
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ message: "Invalid email or password" });
  res.json({ user: publicUser(user), token: signUser(user) });
});

app.post("/api/auth/forgot-password", async (req, res) => {
  const { email } = req.body;
  await pool.query("INSERT INTO password_resets (email, reset_token) VALUES (?, UUID())", [email]);
  res.json({ message: "If the email exists, a reset link has been prepared." });
});

app.get("/api/profile", requireAuth, async (req, res) => {
  const [[user]] = await pool.query("SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?", [req.user.id]);
  res.json(publicUser(user));
});

app.post("/api/wishlist", requireAuth, async (req, res) => {
  const { productId } = req.body;
  await pool.query("INSERT IGNORE INTO wishlists (user_id, product_id) VALUES (?, ?)", [req.user.id, productId]);
  res.status(201).json({ message: "Added to wishlist" });
});

app.delete("/api/wishlist/:productId", requireAuth, async (req, res) => {
  await pool.query("DELETE FROM wishlists WHERE user_id = ? AND product_id = ?", [req.user.id, req.params.productId]);
  res.json({ message: "Removed from wishlist" });
});

app.post("/api/orders", requireAuth, async (req, res) => {
  const { items, deliveryOption, address, paymentMethod } = req.body;
  if (!items?.length) return res.status(400).json({ message: "Order must include items" });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const productIds = items.map(item => item.productId);
    const [products] = await connection.query(`SELECT id, price FROM products WHERE id IN (${productIds.map(() => "?").join(",")})`, productIds);
    const subtotal = items.reduce((sum, item) => {
      const product = products.find(entry => entry.id === item.productId);
      return sum + Number(product.price) * item.quantity;
    }, 0);
    const deliveryFee = deliveryOption === "Same-Day" ? 349 : deliveryOption === "Express" ? 199 : 99;
    const [orderResult] = await connection.query(
      "INSERT INTO orders (user_id, status, subtotal, delivery_fee, total, delivery_option, shipping_address) VALUES (?, 'pending', ?, ?, ?, ?, ?)",
      [req.user.id, subtotal, deliveryFee, subtotal + deliveryFee, deliveryOption || "Standard", address]
    );

    for (const item of items) {
      const product = products.find(entry => entry.id === item.productId);
      await connection.query(
        "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
        [orderResult.insertId, item.productId, item.quantity, product.price]
      );
      await connection.query("UPDATE inventory SET stock_quantity = stock_quantity - ? WHERE product_id = ?", [item.quantity, item.productId]);
    }

    await connection.query(
      "INSERT INTO payments (order_id, provider, amount, status) VALUES (?, ?, ?, 'authorized')",
      [orderResult.insertId, paymentMethod || "card", subtotal + deliveryFee]
    );
    await connection.query(
      "INSERT INTO delivery_tracking (order_id, current_status, expected_delivery_at) VALUES (?, 'processing', DATE_ADD(NOW(), INTERVAL 3 DAY))",
      [orderResult.insertId]
    );
    await connection.commit();
    res.status(201).json({ orderId: orderResult.insertId, total: subtotal + deliveryFee });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

app.get("/api/admin/summary", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admin access required" });
  const [[summary]] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM products) AS products,
       (SELECT COUNT(*) FROM orders) AS orders,
       (SELECT COUNT(*) FROM users WHERE role = 'customer') AS customers,
       (SELECT COALESCE(SUM(stock_quantity), 0) FROM inventory) AS inventory`
  );
  res.json(summary);
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ message: "Unexpected server error" });
});

app.listen(port, () => {
  console.log(`SoleSphere running at http://localhost:${port}`);
});
