// routes/productRoutes.js (Ya jahan tum apne routes rakhte ho)
const express = require('express');
const router = express.Router();
const pool = require('../db'); // Tumhare db.js ka path

// @route   GET /api/products
// @desc    Get all available products
// @access  Public (Koi bhi customer menu dekh sakta hai)
router.get('/products', async (req, res) => {
    try {
        // Database se saare products unke latest add hone ke order me uthao
        const result = await pool.query('SELECT * FROM products ORDER BY created_at DESC;');
        
        // Response me saara data bhej do
        res.status(200).json({
            success: true,
            count: result.rows.length,
            products: result.rows
        });
    } catch (err) {
        console.error("❌ Fetch Products API me error aaya:", err.message);
        res.status(500).json({
            success: false,
            message: "Server error! Menu fetch nahi ho paya."
        });
    }
});


// @route   POST /api/orders
// @desc    Create a new order for the customer
// @access  Public (Abhi testing ke liye token nahi lagaya hai)
router.post('/orders', async (req, res) => {
    const { customer_id, total_amount } = req.body;

    // 1. Validation check
    if (!customer_id || !total_amount) {
        return res.status(400).json({
            success: false,
            message: "Bhai, customer_id aur total_amount dono bhejna zaroori hai!"
        });
    }

    try {
        // 2. Orders table me entry karne ki query
        // status by default 'placed' set ho jayega kyuki schema me humne DEFAULT lagaya hai
        const insertOrderQuery = `
            INSERT INTO orders (customer_id, total_amount)
            VALUES ($1, $2)
            RETURNING *; 
        `;

        const result = await pool.query(insertOrderQuery, [customer_id, total_amount]);

        // 3. Response bhejo
        res.status(201).json({
            success: true,
            message: "🏪 Mini-Mart Order successfully place ho gaya hai!",
            order: result.rows[0]
        });

    } catch (err) {
        console.error("❌ Create Order API me error aaya:", err.message);
        
        // Agar customer_id database me nahi hogi toh Foreign Key constraint fail hoga
        if (err.code === '23503') {
            return res.status(400).json({
                success: false,
                message: "Bhai, yeh customer_id users table me maujood nahi hai!"
            });
        }

        res.status(500).json({
            success: false,
            message: "Server error! Order place nahi ho paya."
        });
    }
});

// @route   GET /api/orders
// @desc    Get all orders (Admin dashboard ke liye)
// @access  Public (Abhi ke liye bina protection ke)
router.get('/orders', async (req, res) => {
    try {
        // Saare orders uthao, naye orders sabse upar dikhenge
        const result = await pool.query('SELECT * FROM orders ORDER BY created_at DESC;');
        
        res.status(200).json({
            success: true,
            count: result.rows.length,
            orders: result.rows
        });
    } catch (err) {
        console.error("❌ Fetch Orders API me error aaya:", err.message);
        res.status(500).json({
            success: false,
            message: "Server error! Orders list nahi mil payi."
        });
    }
});

// @route   PUT /api/orders/assign
// @desc    Admin assigns a driver to an order
// @access  Public (Abhi testing ke liye)
router.put('/orders/assign', async (req, res) => {
    const { order_id, driver_id } = req.body;

    // 1. Validation check
    if (!order_id || !driver_id) {
        return res.status(400).json({
            success: false,
            message: "Bhai, order_id aur driver_id dono bhejna zaroori hai!"
        });
    }

    try {
        // 2. Query: Order ka driver update karo aur status 'assigned' kar do
        const assignQuery = `
            UPDATE orders 
            SET driver_id = $1, status = 'assigned' 
            WHERE id = $2 
            RETURNING *;
        `;

        const result = await pool.query(assignQuery, [driver_id, order_id]);

        // Check karo ki wo order id exist bhi karti hai ya nahi
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Bhai, yeh order_id database me mili hi nahi!"
            });
        }

        res.status(200).json({
            success: true,
            message: "🚀 Driver successfully assign ho gaya aur status 'assigned' ho gaya!",
            order: result.rows[0]
        });

    } catch (err) {
        console.error("❌ Assign Driver API me error aaya:", err.message);

        // Agar driver_id users table me nahi hogi toh Foreign Key constraint fail hoga
        if (err.code === '23503') {
            return res.status(400).json({
                success: false,
                message: "Bhai, yeh driver_id users table me maujood nahi hai ya fir iska role driver nahi hai!"
            });
        }

        res.status(500).json({
            success: false,
            message: "Server error! Driver assign nahi ho paya."
        });
    }
});

module.exports = router;