const express = require('express');
const authController = require('../controllers/authController');
const {body} = require("express-validator");
const {protect} = require("../middleware/authMiddleware");
const {authorize} = require("../middleware/roleMiddleware.js")

const router = express.Router();

const registerValidation = [
body("name")
    .trim()
    .notEmpty()
    .withMessage("name is required")
    .isLength({min: 2, max: 50}), 
body("email")
    .trim()
    .isEmail()
    .withMessage("Valid email is required")
    .normalizeEmail(), 
body("password")
    .isLength({min:6})
    .withMessage("password must be at least 6 characters"),
];

const emailValidation = [
    body("email")
        .isEmail()
        .withMessage("Please provide a valid email address."),
];

const loginValidation = [
    body("email")
        .isEmail()
        .withMessage("Please provide a valid email address."),
    body("password")
        .notEmpty()
        .withMessage("Password is required"),
];

const resetPasswordValidation = [
    body("password")
    .isLength({min: 6})
    .withMessage("New password must be at least 6 characters"),
];

router.post('/register', registerValidation, authController.register)
router.get('/verify-email/:token', authController.verifyEmail)
router.post("/resend-verification", emailValidation, authController.resendVerification);

router.post("/login",loginValidation, authController.login);
router.get("/logout", authController.logout);
router.post("/refresh-token", authController.refreshToken);
router.post("/forgot-password", emailValidation, authController.
    forgotPassword)
router.post("/reset-password/:token", resetPasswordValidation, 
    authController.resetPassword)

router.get("/me", protect, authController.getMe);
router.get("/user-dashboard", protect, authController.userDashboard)

router.get("/admin-dashboard", protect, authorize("admin"), authController.adminDashboard,)

module.exports = router;