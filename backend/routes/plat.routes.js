const express = require("express");

const router = express.Router();

const platController = require("../controllers/plat.controller");
const authMiddleware = require("../middlewares/auth.middleware");

// Menu is public to read; creating/editing/deleting needs a logged-in user (JWT).


router.get("/", platController.getPlats);

router.get("/:id", platController.getPlatById);

router.post("/", authMiddleware, platController.createPlat);

router.put("/:id", authMiddleware, platController.updatePlat);

router.delete("/:id", authMiddleware, platController.deletePlat);


module.exports = router;