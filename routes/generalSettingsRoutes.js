const express = require("express");
const router = express.Router();
const generalSettingsController = require("../controllers/generalSettingsController");
const authenticateToken = require("../middlewares/authenticateToken");

router.use(authenticateToken);

router.get("/me", generalSettingsController.getUser);

router
  .route("/marketplace-name")
  .get(generalSettingsController.getMarketplaceName)
  .patch(generalSettingsController.updateMarketplaceName);

router
  .route("/marketplace-currency")
  .get(generalSettingsController.getMarketplaceCurrency)
  .patch(generalSettingsController.updateMarketplaceCurrency);

router
  .route("/marketplace-language")
  .get(generalSettingsController.getMarketplaceLanguage)
  .patch(generalSettingsController.updateMarketplaceLanguage);

router
  .route("/working-hours")
  .get(generalSettingsController.getWorkingHours)
  .patch(generalSettingsController.updateWorkingHours);

router
  .route("/is-24-7")
  .get(generalSettingsController.getIs24_7)
  .patch(generalSettingsController.updateIs24_7);

router
  .route("/working-days")
  .get(generalSettingsController.getWorkingDays)
  .patch(generalSettingsController.updateWorkingDays);

router
  .route("/location")
  .get(generalSettingsController.getLocation)
  .patch(generalSettingsController.updateLocation);

router
  .route("/is-online")
  .get(generalSettingsController.getIsOnline)
  .patch(generalSettingsController.updateIsOnline);

router
  .route("/mailing-info")
  .get(generalSettingsController.getMailingInfo)
  .patch(generalSettingsController.updateMailingInfo);

module.exports = router;
