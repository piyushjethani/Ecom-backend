import express from "express"
import {createOrder, getallOrdersAdmin, getMyOrder, getUserOrders, verifyPayment,getSalesData } from "../controllers/orderController.js"
import {isAdmin, isAuthenticated} from "../middleware/isAuthenticated.js"

const router = express.Router()

router.post("/create-order",isAuthenticated, createOrder)
router.post("/verify-payment",isAuthenticated, verifyPayment)
router.get("/myorder",isAuthenticated, getMyOrder)
router.get("/all",isAuthenticated, isAdmin,getallOrdersAdmin)
router.get("/user-order/:userId",isAuthenticated, isAdmin,getUserOrders)
router.get("/sales",isAuthenticated, isAdmin,getSalesData)

export default router