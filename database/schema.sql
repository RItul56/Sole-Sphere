CREATE DATABASE IF NOT EXISTS sole_sphere;
USE sole_sphere;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  phone VARCHAR(30),
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS password_resets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(180) NOT NULL,
  reset_token VARCHAR(120) NOT NULL,
  used_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS brands (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(90) NOT NULL UNIQUE,
  description TEXT,
  logo_url VARCHAR(500),
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS categories (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(90) NOT NULL UNIQUE,
  slug VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS products (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  brand_id BIGINT UNSIGNED NOT NULL,
  category_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(180) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  description TEXT,
  gender ENUM('Men', 'Women', 'Unisex', 'Kids') NOT NULL DEFAULT 'Unisex',
  color VARCHAR(60) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  rating DECIMAL(2, 1) NOT NULL DEFAULT 0,
  image_url VARCHAR(500),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_brand FOREIGN KEY (brand_id) REFERENCES brands(id),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id),
  INDEX idx_products_filters (gender, color, price, rating)
);

CREATE TABLE IF NOT EXISTS product_images (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id BIGINT UNSIGNED NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  alt_text VARCHAR(180),
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS product_sizes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id BIGINT UNSIGNED NOT NULL,
  country_system ENUM('US', 'UK', 'EU', 'India') NOT NULL,
  size_value VARCHAR(20) NOT NULL,
  CONSTRAINT fk_product_sizes_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  UNIQUE KEY uq_product_size (product_id, country_system, size_value)
);

CREATE TABLE IF NOT EXISTS inventory (
  product_id BIGINT UNSIGNED PRIMARY KEY,
  sku VARCHAR(80) NOT NULL UNIQUE,
  stock_quantity INT NOT NULL DEFAULT 0,
  reorder_level INT NOT NULL DEFAULT 10,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_inventory_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS wishlists (
  user_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, product_id),
  CONSTRAINT fk_wishlists_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_wishlists_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS carts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  status ENUM('active', 'ordered', 'abandoned') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS cart_items (
  cart_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  PRIMARY KEY (cart_id, product_id),
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS orders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  status ENUM('pending', 'paid', 'packed', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
  subtotal DECIMAL(10, 2) NOT NULL,
  delivery_fee DECIMAL(10, 2) NOT NULL DEFAULT 0,
  total DECIMAL(10, 2) NOT NULL,
  delivery_option ENUM('Standard', 'Express', 'Same-Day') NOT NULL DEFAULT 'Standard',
  shipping_address TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  provider VARCHAR(60) NOT NULL,
  provider_reference VARCHAR(180),
  amount DECIMAL(10, 2) NOT NULL,
  status ENUM('authorized', 'captured', 'failed', 'refunded') NOT NULL DEFAULT 'authorized',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE TABLE IF NOT EXISTS reviews (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  title VARCHAR(160),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id),
  CHECK (rating BETWEEN 1 AND 5)
);

CREATE TABLE IF NOT EXISTS delivery_tracking (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  tracking_code VARCHAR(120),
  current_status ENUM('processing', 'packed', 'in_transit', 'out_for_delivery', 'delivered') NOT NULL DEFAULT 'processing',
  expected_delivery_at DATETIME,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_delivery_tracking_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

INSERT IGNORE INTO brands (name, description) VALUES
('Nike', 'Performance and street footwear.'),
('Adidas', 'Sport and lifestyle footwear.'),
('Puma', 'Training, football, and streetwear shoes.'),
('Reebok', 'Classic, gym, and everyday shoes.'),
('Campus', 'Accessible casual and sports footwear.'),
('Sega', 'Value-focused sports shoes.'),
('Nivia', 'Football, badminton, and training footwear.'),
('New Balance', 'Running and lifestyle cushioning.'),
('Woodland', 'Outdoor and trail footwear.'),
('Asics', 'Technical running shoes.'),
('Skechers', 'Comfort-first everyday footwear.'),
('Fila', 'Retro sport and casual shoes.');

INSERT IGNORE INTO categories (name, slug) VALUES
('Sneakers', 'sneakers'),
('Running Shoes', 'running-shoes'),
('Football Shoes', 'football-shoes'),
('Badminton Shoes', 'badminton-shoes'),
('Casual Shoes', 'casual-shoes'),
('Training Shoes', 'training-shoes'),
('Outdoor Shoes', 'outdoor-shoes');

INSERT IGNORE INTO users (name, email, password_hash, role) VALUES
('Admin User', 'admin@solesphere.test', '$2a$12$g0rn8D6Xjd0w8I1gCwe3xOSnk6WDBYfIkAOXLnZyHRzmxrW4LGsQG', 'admin'),
('Demo Shopper', 'shopper@solesphere.test', '$2a$12$g0rn8D6Xjd0w8I1gCwe3xOSnk6WDBYfIkAOXLnZyHRzmxrW4LGsQG', 'customer');

INSERT IGNORE INTO products (brand_id, category_id, name, slug, description, gender, color, price, rating, image_url, featured)
SELECT b.id, c.id, CONCAT(b.name, ' ', REPLACE(c.name, ' Shoes', ''), ' Pro'), LOWER(REPLACE(CONCAT(b.name, '-', c.slug, '-pro'), ' ', '-')),
       CONCAT(c.name, ' by ', b.name, ' with cushioned support and durable outsole.'), 'Unisex',
       ELT(1 + MOD(b.id + c.id, 7), 'Black', 'White', 'Red', 'Blue', 'Green', 'Grey', 'Tan'),
       1499 + (b.id * 420) + (c.id * 310),
       3.8 + (MOD(b.id + c.id, 12) / 10),
       'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=82',
       c.id IN (1, 2, 6)
FROM brands b
CROSS JOIN categories c;

INSERT IGNORE INTO inventory (product_id, sku, stock_quantity, reorder_level)
SELECT id, UPPER(REPLACE(slug, '-', '')), 25 + MOD(id * 7, 90), 10 FROM products;

INSERT IGNORE INTO product_sizes (product_id, country_system, size_value)
SELECT p.id, systems.country_system, systems.size_value
FROM products p
CROSS JOIN (
  SELECT 'India' AS country_system, '6' AS size_value UNION ALL
  SELECT 'India', '7' UNION ALL SELECT 'India', '8' UNION ALL SELECT 'India', '9' UNION ALL SELECT 'India', '10' UNION ALL SELECT 'India', '11' UNION ALL
  SELECT 'US', '7' UNION ALL SELECT 'US', '8' UNION ALL SELECT 'US', '9' UNION ALL SELECT 'US', '10' UNION ALL SELECT 'US', '11' UNION ALL SELECT 'US', '12' UNION ALL
  SELECT 'UK', '6' UNION ALL SELECT 'UK', '7' UNION ALL SELECT 'UK', '8' UNION ALL SELECT 'UK', '9' UNION ALL SELECT 'UK', '10' UNION ALL SELECT 'UK', '11' UNION ALL
  SELECT 'EU', '40' UNION ALL SELECT 'EU', '41' UNION ALL SELECT 'EU', '42' UNION ALL SELECT 'EU', '43' UNION ALL SELECT 'EU', '44' UNION ALL SELECT 'EU', '45'
) systems;
