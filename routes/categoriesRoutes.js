const express = require("express");
const router = express.Router();

const authenticateToken = require("../middlewares/authenticateToken");
const categoryController = require("../controllers/categoryController");

router.use(authenticateToken);

router.get("/", categoryController.list);

router.post("/", categoryController.create);

router.patch("/:id", categoryController.patch);

router.delete("/:id", categoryController.remove);

module.exports = router;
