const express = require("express");
const router = express.Router();

const authenticateToken = require("../middlewares/authenticateToken");
const listingsController = require("../controllers/listingsController");

router.use(authenticateToken);

router.get("/blueprint", listingsController.getBlueprint);
router.put("/blueprint", listingsController.upsertBlueprint);
router.delete("/blueprint", listingsController.resetBlueprint);

router.get("/blueprint/effective", listingsController.getEffectiveFields);
router.patch("/blueprint/hidden", listingsController.patchHiddenFields);

router.post("/blueprint/custom-fields", listingsController.createCustomField);
router.patch(
  "/blueprint/custom-fields/:key",
  listingsController.updateCustomField
);
router.delete(
  "/blueprint/custom-fields/:key",
  listingsController.deleteCustomField
);

router.post("/images/presign", listingsController.createImageUpload);

router.get("/", listingsController.list);
router.post("/", listingsController.create);

router.post("/bulk/delete", listingsController.bulkDelete);
router.post("/bulk/visibility", listingsController.bulkVisibility);
router.post("/bulk/availability", listingsController.bulkAvailability);
router.post("/bulk/categories", listingsController.bulkCategories);

router.get("/:id", listingsController.getOne);
router.patch("/:id", listingsController.patch);
router.delete("/:id", listingsController.remove);

module.exports = router;
