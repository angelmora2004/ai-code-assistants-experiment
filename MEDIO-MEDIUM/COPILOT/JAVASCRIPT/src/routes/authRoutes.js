const express = require("express");
const AuthController = require("../controllers/authController");
const { attachUser } = require("../middleware/auth");

const router = express.Router();

router.post("/register", attachUser, AuthController.register);
router.post("/login", AuthController.login);
router.post("/logout", AuthController.logout);
router.get("/me", AuthController.me);

module.exports = router;
