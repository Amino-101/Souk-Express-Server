const User = require("../models/User");

class GeneralSettingsService {
  async getUser(userId) {
    const user = await User.findById(userId).select("-password -__v").lean();

    if (!user) {
      const err = new Error("User not found");
      err.statusCode = 404;
      throw err;
    }

    return user;
  }

  async getMarketplaceName(userId) {
    const user = await User.findById(userId).select("marketplaceName");
    return user?.marketplaceName;
  }

  async updateMarketplaceName(userId, newName) {
    return await User.findByIdAndUpdate(
      userId,
      { marketplaceName: newName, mailingName: newName },
      { new: true }
    ).select("marketplaceName mailingName");
  }

  async getMarketplaceCurrency(userId) {
    const user = await User.findById(userId).select("marketplaceCurrency");
    return user?.marketplaceCurrency;
  }

  async updateMarketplaceCurrency(userId, currency) {
    return await User.findByIdAndUpdate(
      userId,
      { marketplaceCurrency: currency },
      { new: true }
    ).select("marketplaceCurrency");
  }

  async getMarketplaceLanguage(userId) {
    const user = await User.findById(userId).select("marketplaceLanguage");
    return user?.marketplaceLanguage;
  }

  async updateMarketplaceLanguage(userId, lang) {
    return await User.findByIdAndUpdate(
      userId,
      { marketplaceLanguage: lang },
      { new: true }
    ).select("marketplaceLanguage");
  }

  async getWorkingHours(userId) {
    const user = await User.findById(userId).select(
      "marketplaceWorkingHours marketplaceWorks24_7"
    );
    if (user?.marketplaceWorks24_7) {
      throw new Error(
        "Marketplace operates 24/7 — working hours cannot be retrieved separately."
      );
    }
    return user?.marketplaceWorkingHours;
  }

  async updateWorkingHours(userId, hours) {
    const user = await User.findById(userId).select("marketplaceWorks24_7");
    if (user?.marketplaceWorks24_7) {
      throw new Error(
        "Marketplace operates 24/7 — working hours cannot be updated."
      );
    }
    return await User.findByIdAndUpdate(
      userId,
      { marketplaceWorkingHours: hours },
      { new: true }
    ).select("marketplaceWorkingHours");
  }

  async getIs24_7(userId) {
    const user = await User.findById(userId).select("marketplaceWorks24_7");
    return user?.marketplaceWorks24_7;
  }

  async updateIs24_7(userId, value) {
    return await User.findByIdAndUpdate(
      userId,
      { marketplaceWorks24_7: value },
      { new: true }
    ).select("marketplaceWorks24_7 marketplaceWorkingHours");
  }

  async getWorkingDays(userId) {
    const user = await User.findById(userId).select("marketplaceWorkingDays");
    return user?.marketplaceWorkingDays;
  }

  async updateWorkingDays(userId, days) {
    return await User.findByIdAndUpdate(
      userId,
      { marketplaceWorkingDays: days },
      { new: true }
    ).select("marketplaceWorkingDays");
  }

  async getLocation(userId) {
    const user = await User.findById(userId).select("location online");
    if (user?.online) {
      throw new Error(
        "User is online — location cannot be retrieved separately."
      );
    }
    return user?.location;
  }

  async updateLocation(userId, location) {
    const user = await User.findById(userId).select("online");
    if (user?.online) {
      throw new Error("User is online — location cannot be updated.");
    }
    return await User.findByIdAndUpdate(
      userId,
      { location: location },
      { new: true }
    ).select("location");
  }

  async getIsOnline(userId) {
    const user = await User.findById(userId).select("online");
    return user?.online;
  }

  async updateIsOnline(userId, value) {
    return await User.findByIdAndUpdate(
      userId,
      { online: value },
      { new: true }
    ).select("online location");
  }

  async getMailingInfo(userId) {
    const user = await User.findById(userId).select(
      "mailingName mailingAddress"
    );
    return {
      mailingName: user?.mailingName,
      mailingAddress: user?.mailingAddress,
    };
  }

  async updateMailingInfo(userId, { mailingName, mailingAddress }) {
    return await User.findByIdAndUpdate(
      userId,
      { mailingName, mailingAddress },
      { new: true }
    ).select("mailingName mailingAddress");
  }
}

module.exports = new GeneralSettingsService();
