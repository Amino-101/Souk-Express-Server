const generalSettingsService = require("../services/generalSettingsService");

class GeneralSettingsController {
  constructor() {
    Object.getOwnPropertyNames(Object.getPrototypeOf(this))
      .filter(
        (prop) => typeof this[prop] === "function" && prop !== "constructor"
      )
      .forEach((method) => {
        this[method] = this[method].bind(this);
      });
  }

  sendResponse(res, data, message = "Success") {
    return res.json({ success: true, message, data });
  }

  sendError(res, error) {
    console.error(error);
    return res.status(400).json({
      success: false,
      message: error.message || "Something went wrong",
    });
  }

  async getUser(req, res) {
    try {
      const data = await generalSettingsService.getUser(this.getUserId(req));
      this.sendResponse(res, data);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  getUserId(req) {
    if (!req.user || !req.user.id) {
      throw new Error("User ID missing from token");
    }
    return req.user.id;
  }

  async getMarketplaceName(req, res) {
    try {
      const data = await generalSettingsService.getMarketplaceName(
        this.getUserId(req)
      );
      this.sendResponse(res, data);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async updateMarketplaceName(req, res) {
    try {
      const data = await generalSettingsService.updateMarketplaceName(
        this.getUserId(req),
        req.body.marketplaceName
      );
      this.sendResponse(res, data, "Marketplace name updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async getMarketplaceCurrency(req, res) {
    try {
      const data = await generalSettingsService.getMarketplaceCurrency(
        this.getUserId(req)
      );
      this.sendResponse(res, data);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async updateMarketplaceCurrency(req, res) {
    try {
      const data = await generalSettingsService.updateMarketplaceCurrency(
        this.getUserId(req),
        req.body.marketplaceCurrency
      );
      this.sendResponse(res, data, "Marketplace currency updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async getMarketplaceLanguage(req, res) {
    try {
      const data = await generalSettingsService.getMarketplaceLanguage(
        this.getUserId(req)
      );
      this.sendResponse(res, data);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async updateMarketplaceLanguage(req, res) {
    try {
      const data = await generalSettingsService.updateMarketplaceLanguage(
        this.getUserId(req),
        req.body.marketplaceLanguage
      );
      this.sendResponse(res, data, "Marketplace language updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async getWorkingHours(req, res) {
    try {
      const data = await generalSettingsService.getWorkingHours(
        this.getUserId(req)
      );
      this.sendResponse(res, data);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async updateWorkingHours(req, res) {
    try {
      const data = await generalSettingsService.updateWorkingHours(
        this.getUserId(req),
        req.body
      );
      this.sendResponse(res, data, "Working hours updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async getIs24_7(req, res) {
    try {
      const data = await generalSettingsService.getIs24_7(this.getUserId(req));
      this.sendResponse(res, data);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async updateIs24_7(req, res) {
    try {
      const data = await generalSettingsService.updateIs24_7(
        this.getUserId(req),
        req.body.marketplaceWorks24_7
      );
      this.sendResponse(res, data, "24/7 status updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async getWorkingDays(req, res) {
    try {
      const data = await generalSettingsService.getWorkingDays(
        this.getUserId(req)
      );
      this.sendResponse(res, data);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async updateWorkingDays(req, res) {
    try {
      const data = await generalSettingsService.updateWorkingDays(
        this.getUserId(req),
        req.body
      );
      this.sendResponse(res, data, "Working days updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async getLocation(req, res) {
    try {
      const data = await generalSettingsService.getLocation(
        this.getUserId(req)
      );
      this.sendResponse(res, data);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async updateLocation(req, res) {
    try {
      const data = await generalSettingsService.updateLocation(
        this.getUserId(req),
        req.body.location
      );
      this.sendResponse(res, data, "Location updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async getIsOnline(req, res) {
    try {
      const data = await generalSettingsService.getIsOnline(
        this.getUserId(req)
      );
      this.sendResponse(res, data);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async updateIsOnline(req, res) {
    try {
      const data = await generalSettingsService.updateIsOnline(
        this.getUserId(req),
        req.body.online
      );
      this.sendResponse(res, data, "Online status updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async getMailingInfo(req, res) {
    try {
      const data = await generalSettingsService.getMailingInfo(
        this.getUserId(req)
      );
      this.sendResponse(res, data);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async updateMailingInfo(req, res) {
    try {
      const data = await generalSettingsService.updateMailingInfo(
        this.getUserId(req),
        req.body
      );
      this.sendResponse(res, data, "Mailing info updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }
}

module.exports = new GeneralSettingsController();
