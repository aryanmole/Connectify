import express from "express";
import { createServer } from "node:http";
import dotenv from 'dotenv'
import { Server } from "socket.io";
import { connectRedis } from "./config/redis.js";
import mongoose from "mongoose";
import { connectToSocket } from "./src/controllers/socketmanager.js";


import cors from "cors";
import userRoutes from "./src/routes/users_routes.js";  

dotenv.config()
await connectRedis();

const app=express();
const server=createServer(app);
const io=connectToSocket(server);

app.set("port",(process.env.PORT || 8000))
app.use(cors())
app.use(express.json({limit:"40kb"}))
app.use(express.urlencoded({limit:"40kb",extended:true}))

app.use("/api/v1/users",userRoutes);
app.use("/api/v2/users",userRoutes);

app.get("/",(req,res)=>{
    res.send("hi");
})



const start=async () =>{

    const connectiondb=await mongoose.connect(process.env.MONGODB_URI)
   console.log(`MONGO Connected DB Host`)
   
    server.listen(app.get("port"),()=>{
    console.log("server is working");
    })

}

start();




