const express = require('express')
const router = express.Router();
const pool = require('../db')

router.post('/location/update',async(req,res)=>{

    const {driver_id, latitude, longitude, update_at}= req.body;
    if(!driver_id || !latitude || !longitude){
        return res.status(400).json({error:"driver_id, latitude aur longitude sab zaroori hain! ❌"})
    }

    try{
        const queryText=`
        INSERT INTO location(driver_id, latitude, longitude, update_at)
        VALUES($1, $2, $3, now())
        ON CONFLICT(driver_id)
        DO UPDATE SET
         latitude= EXCLUDED.latitude,
         longitude= EXCLUDED.longitude,
         update_at = now()
        RETURNING *;
        `
        const values = [driver_id, latitude, longitude]
        const result = await pool.query(queryText,values);

        res.status(201).json({message:"Location successfully update ho gayi! 📍✅",location:result.rows[0]})
    }
    catch(err){
        console.error("Location API mein error aaya ❌:",err.message);
        res.status(500).json({error:"Server me Kuch Gadbad Hogyi !!!"})
    }
})

// @route   GET /api/location/:driver_id
// @desc    Get driver's last saved live location (Customer tracking ke liye)
// @access  Public
router.get('/location/:driver_id', async (req, res) => {
    const { driver_id } = req.params;

    try {
        const getLocationQuery = `
            SELECT latitude, longitude, update_at 
            FROM location 
            WHERE driver_id = $1;
        `;

        const result = await pool.query(getLocationQuery, [driver_id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Bhai, is driver ki koi location history nahi mili!"
            });
        }

        res.status(200).json({
            success: true,
            location: result.rows[0]
        });

    } catch (err) {
        console.error("❌ Fetch Location API me error aaya:", err.message);
        res.status(500).json({
            success: false,
            message: "Server error! Location fetch nahi ho payi."
        });
    }
});

module.exports = router