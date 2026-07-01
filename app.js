require('./db');

const express = require('express')
const app = express()
const cors = require('cors')

const http = require('http')
// 1. Socket.io ko require karo (Ye ek function return karta hai)
const socketIo = require('socket.io')
// 2. HTTP Server banaya Express app ke sath

// Pehle: const PORT = 5000;
const PORT = process.env.PORT || 5000;

const server= http.createServer(app)
// 3. Socket.io ko HTTP server ke sath connect kiya (Isme 'new' nahi lagta)
// <-- 3. Socket ke liye CORS allow kiya
const io = socketIo(server,{
    cors:{
        // origin:"http://localhost:5173",
        origin:"*",
        methods:(["GET","POST"])
    }
})

// <-- 2. Express APIs ke liye CORS allow kiya
app.use(cors({origin:"*"}))

// 💡 Yeh middleware lagana zaroori hai taaki Express POST request ke JSON data ko padh sake
app.use(express.json());

// 🔗 Hamare userRoutes ko jodo
const userRoutes = require('./routes/userRoutes');
const locationRoutes = require('./routes/locationRoutes')
const productRoutes = require('./routes/productRoutes');
app.use('/api', userRoutes); // Ab saare routes '/api/register' jaise banenge
app.use('/api',locationRoutes);
app.use('/api', productRoutes);

// 4. Socket Connection check karne ke liye logic
io.on("connection",(socket)=>{
    
    // 1. Jaise hi koi browser open karega, ye automatically chalega
    console.log("Server bol rha hai: Ek banda connect hua! ID:", socket.id)

    // 2. Jo tumne custom event banaya tha, use yahan listen karo
    socket.on("user-connected", (data) => {
        console.log("React se message aaya:", data.message, "from ID:", socket.id)
    })
    socket.on("send-location",function(data){
        console.log(`ID: ${socket.id} ki location aayi -> Lat: ${data.latitude}, Lng: ${data.longitude}`);
        // 📢 2. SERVER KA LOUDSPEAKER (io.emit): Poore server par jitne bhi log connected hain, 
    // sabko ek sath data bhej do ki kis ID ki kya location aayi hai!
    io.emit("receive-location",{id:socket.id, latitude:data.latitude, longitude:data.longitude})
    })
    

    // Jab koi user disconnect hoga
    socket.on('disconnect', () => {
        console.log('User disconnected');
        io.emit("user-disconnected",socket.id)
    });
})

app.get('/',function(req,res){
    res.send("hey")
})

server.listen(PORT,()=>{
    console.log(`Server is running on ${PORT}`)
})

