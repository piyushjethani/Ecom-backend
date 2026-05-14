

import 'dotenv/config'
import express from "express";
import connectDB from "./database/db.js";
// import Product from "../models/productModel.js";
import User from "./models/userModel.js";

import userRoute from "./routes/userRoute.js";
import productRoute from "./routes/productRoute.js";
import cartRoute from "./routes/cartRoute.js";
import orderRoute from "./routes/orderRoute.js";
import cors from 'cors'
import dns from 'dns';
dns.setServers(["1.1.1.1","8.8.8.8"])

const app = express();
app.use(express.json());
app.use(cors({
  origin: [
    
    'http://localhost:5173'
  ],
  credentials: true
}))
const PORT = process.env.PORT || 5000;

app.use("/api/v1/user",userRoute)
app.use("/api/v1/product",productRoute)
app.use("/api/v1/cart",cartRoute)
app.use("/api/v1/orders",orderRoute)


connectDB();
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});