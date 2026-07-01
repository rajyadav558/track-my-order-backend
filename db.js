const { Pool } = require('pg');
const bcrypt = require('bcrypt');
require('dotenv').config();

// 1. Connection Pool Setup
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Cloud (Render) connection bypass
  }
});

const initDatabase = async () => {
  // ⚠️ TEMPORARY: Purani tables ko drop karne ki script
  // const dropScript = `
  //   DROP TABLE IF EXISTS location CASCADE;
  //   DROP TABLE IF EXISTS users CASCADE;
  //   DROP TABLE IF EXISTS orders CASCADE;
  // `;

  const createScript = `
    -- 1. Create Users Table
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) DEFAULT 'customer' CHECK (role IN ('customer', 'driver', 'admin')),
      created_at TIMESTAMP DEFAULT now()
    );

    -- 2. Create Location Table
    CREATE TABLE IF NOT EXISTS location (
      id SERIAL PRIMARY KEY,
      driver_id INT UNIQUE NOT NULL,
      latitude DOUBLE PRECISION NOT NULL,
      longitude DOUBLE PRECISION NOT NULL,
      update_at TIMESTAMP DEFAULT now(),
      CONSTRAINT fk_driver FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 3. Create Products Table (PHASE 2 NEW ENTRY 🍔)
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      price NUMERIC(10, 2) NOT NULL,
      description TEXT,
      image_url VARCHAR(255),
      stock INT DEFAULT 10,
      created_at TIMESTAMPTZ DEFAULT now()
    );

    -- 4. Create Orders Table
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      customer_id INT NOT NULL,
      driver_id INT DEFAULT NULL,
      total_amount DECIMAL(10, 2) NOT NULL,
      status VARCHAR(30) DEFAULT 'placed' CHECK (status IN ('placed', 'assigned', 'out_for_delivery', 'delivered')),
      created_at TIMESTAMP DEFAULT now(),
      CONSTRAINT fk_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_order_driver FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `;
  
  try {
    // Tables create karo
    await pool.query(createScript);
    console.log("Database Initialize: Sabhi Foreign Keys aur Tables taiyar hain! 🗄️✅");

    // ==========================================
    // 🍔 PRODUCTS AUTO-SEED LOGIC (PHASE 2)
    // ==========================================
    const check_products = await pool.query("SELECT COUNT(*) FROM products;");
    const productCount = parseInt(check_products.rows[0].count);

    if (productCount === 0) {
      console.log("Products nahi mile, naya Menu-Seed shuru kar rahe hain... 🍕");
      
      const seedProductsQuery = `
        INSERT INTO products (name, price, description, image_url, stock)
        VALUES 
          ('Classic Veg Burger', 89.00, 'Crispy veg patty with fresh veggies and mayo', 'burger.jpg', 20),
          ('Cheese Burst Pizza', 249.00, 'Loaded with extra cheese and jalapenos', 'pizza.jpg', 15),
          ('Peri Peri Fries', 69.00, 'Spicy and crispy french fries', 'fries.jpg', 30),
          ('Cold Coffee', 79.00, 'Creamy cold coffee with chocolate syrup', 'coffee.jpg', 25)
        ON CONFLICT DO NOTHING;
      `;
      
      await pool.query(seedProductsQuery);
      console.log("🍔 Swadisht products successfully insert ho gaye hain! 👑");
    } else {
      console.log("📦 Products pehle se database me maujood hain. Seed skip kiya! 👍");
    }

    // ==========================================
    // 👑 ADMIN AUTO-SEED LOGIC (PHASE 1)
    // ==========================================
    const Admin_email = process.env.ADMIN_EMAIL;
    const Admin_password = process.env.ADMIN_PASSWORD;

    if(!Admin_email || !Admin_password){
      console.log("⚠️ Warning: .env file me ADMIN_EMAIL ya ADMIN_PASSWORD nahi mila!");
      return;
    }
    const check_admin = await pool.query("select * from users where email = $1",[Admin_email]);

    if(check_admin.rows.length === 0){
      console.log("Admin nahi mila, naya Auto-Seed shuru kar rahe hain... 🚀");

      const saltRounds=10;
      const HashPassword_Admin = await bcrypt.hash(Admin_password, saltRounds);

      await pool.query("INSERT INTO USERS(name, email, password, role) values($1 ,$2 ,$3 ,$4)",
        ["Super Admin", Admin_email, HashPassword_Admin, "admin"]);

      console.log("Super Admin Account Successfully Seed ho gaya! 👑🔒");
    }
    else{
      console.log("Super Admin pehle se database me maujood hai. Seed skip kiya! 👍");
    }
    
  } catch (err) {
    console.error("Database Initialize mein error aaya ❌:", err.message);
  }
};

initDatabase();

module.exports = pool; // Aage routes me queries chalane ke liye pool export kar diya