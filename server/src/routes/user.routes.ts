import express from "express";
import { signup, verifyEmail, checkAuth, logout, login , changePassword, updateProfile, searchUser, 
    deleteAccount, blockUser, unblockUser, getBlockStatus, getUserProfile} from "../controllers/user.controller";
import { isAuthenticated } from "../middleware/isAuthenticated";
import { upload } from "../middleware/multer";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login); 
router.post("/verify-email", isAuthenticated, verifyEmail);
router.get("/check-auth", isAuthenticated, checkAuth);
router.post("/logout", isAuthenticated, logout);
router.post("/change-password", isAuthenticated, changePassword);
router.put("/update-profile", isAuthenticated, upload.single("profilePicture"), updateProfile);
router.get("/search", isAuthenticated, searchUser);
router.delete("/delete-account", isAuthenticated, deleteAccount);
router.post("/block", isAuthenticated, blockUser);
router.post("/unblock", isAuthenticated, unblockUser);
router.get("/block-status/:otherUserId", isAuthenticated, getBlockStatus);
router.get("/profile/:userId", isAuthenticated, getUserProfile);

export default router;