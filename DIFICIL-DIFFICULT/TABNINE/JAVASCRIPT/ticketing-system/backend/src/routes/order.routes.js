const express = require("express");
const router = express.Router();
const orderController = require("../controllers/orderController");
const { authenticate } = require("../middleware/auth");

router.post("/", authenticate, orderController.createOrder);
router.get("/my-orders", authenticate, orderController.getUserOrders);
router.get("/:orderId", authenticate, orderController.getOrder);

module.exports = router;
