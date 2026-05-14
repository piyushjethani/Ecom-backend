
import express from "express";
import { register,verify, reVerify,login,logout, forgotPassword,verifyOtp ,changePassword, allUser, getUserById, updateUser} from "../controllers/userControllers.js";
import {isAdmin, isAuthenticated } from "../middleware/isAuthenticated.js";
import { singleUploade } from "../middleware/multer.js";

const router = express.Router();

router.post("/register", register);
router.post("/verify", verify);
router.post("/reverify", reVerify);
router.post("/login", login);
router.post("/logout",isAuthenticated, logout);
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp/:email" ,verifyOtp);
router.post("/change-password/:email" , changePassword);
router.get("/all-user",isAuthenticated,isAdmin, allUser);
router.get("/get-user/:userId", getUserById);
router.put("/update/:id", isAuthenticated, singleUploade, updateUser);

export default router; 