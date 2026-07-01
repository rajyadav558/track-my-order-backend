const express = require('express');
const router = express.Router();
const pool = require('../db');
const bcrypt = require("bcrypt")
const jwt = require('jsonwebtoken')

// ==========================================
// 1. SIGNUP / REGISTER ROUTE
// ==========================================
router.post('/register',async(req,res)=>{

    const {name, email, password, role}= req.body;
    if(!name || !email || !password || !role){
        return res.status(400).json({ error: "Saari fields (name, email, password, role) bharna zaroori hai! ❌" });
    }

    if(role!=="customer" && role!=="driver"){
       return res.status(400).json({ error: "Role sirf 'customer' ya 'driver' ho sakta hai! ❌" });
    }
    
    try{
       
        const userExists = await pool.query("SELECT * FROM users WHERE email = $1",[email])

        if(userExists.rows.length >0){
            return res.status(400).json({ error: "Yeh email pehle se register hai! Doosra try karo. ✉️" });
        }

        const saltRounds=10;
        const HashPassword = await bcrypt.hash(password, saltRounds);

        const queryText = `INSERT INTO users(name, email, password, role) VALUES($1, $2, $3, $4)`;

        const result =  await pool.query(queryText,[name,email,HashPassword,role ]);

        res.status(201).json({message:"Registration Safal Raha! 🎉", user:result.rows[0]})


    }
    catch(err){
          console.error("Register API mein error aaya ❌:", err.message);
        res.status(500).json({ error: "Server me kuch gadbad ho gayi!" });
    }


})
// ==========================================
// 2. LOGIN ROUTE
// ==========================================

router.post('/login',async(req,res)=>{

    const {email, password}= req.body;

    if(!email || !password){
        res.status(400).json({error:"Email aur Password dono chahiye! ❌"});
    }

    try{
        const result = await pool.query("SELECT * FROM users WHERE email = $1",[email]);

    if(result.rows.length === 0){
       return res.status(400).json({error:"Galat Email ya Password! ❌"});
    }

    const user = result.rows[0];

    const isMatch =  await bcrypt.compare(password, user.password);

    if(!isMatch){
       return res.status(400).json({error:"Galat Email ya Password! ❌"});
    }

    // 3. Agar sahi hai, to JWT Token banao (Entry Pass)
    const token = jwt.sign(
        {id:user.id,
            role:user.role},     // Payload (Token ke andar ka data)
            process.env.JWT_SECRET,   // Secret Key hamari .env se
            {expiresIn:'1d'}         // Token ki expiry (1 din)
    )

    res.status(200).json({message:"Login Safal Raha! Welcome back! 🚀",
        token:token,
        user:{id: user.id,
                name: user.name,
                email: user.email,
                role: user.role}
    })
    }
    catch(err){
        console.error("Login API mein error aaya ❌:", err.message);
        res.status(500).json({ error: "Server me kuch gadbad ho gayi!" });
    }

})



module.exports = router