"use strict";

const Listing = require("../models/Listing");
const ListingBlueprint = require("../models/ListingBlueprint");
const Category = require("../models/Category");
const { validateKeyOwnership } = require("../utils/s3");

const MAX_IMAGES = Number(process.env.LISTING_MAX_IMAGES || 10);

class ListingsService {
  _generateReference(name = "") {
    const base =
      name.trim().slice(0, 8).replace(/\s+/g, "-").toUpperCase() || "ITEM";
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `${base}-${Date.now().toString().slice(-5)}-${rand}`;
  }

  async _ensureCategories(userId, catIds = []) {
    if (!Array.isArray(catIds) || catIds.length === 0) return [];
    const found = await Category.find(
      { _id: { $in: catIds }, user: userId },
      { _id: 1 }
    ).lean();
    const ok = new Set(found.map((c) => String(c._id)));
    return catIds.filter((id) => ok.has(String(id)));
  }

  _applyHiddenDefaults(next, blueprint) {
    if (!blueprint) return next;
    const hidden = new Set(blueprint.hiddenFields || []);
    if (hidden.has("description")) next.description = "";
    if (hidden.has("categories")) next.categories = [];
    if (hidden.has("images")) next.images = [];
    if (hidden.has("price")) next.price = 0;
    if (hidden.has("availability"))
      next.availability = blueprint.defaultAvailability || "available";
    if (hidden.has("discount")) next.discount = undefined;
    if (hidden.has("customFields")) next.customFields = [];
    next.hiddenFields = Array.from(hidden);
    return next;
  }

  _injectDefaultCustomFields(next, blueprint) {
    if (!blueprint || !Array.isArray(blueprint.defaultCustomFields))
      return next;
    if (Array.isArray(next.customFields) && next.customFields.length > 0)
      return next;

    next.customFields = blueprint.defaultCustomFields.map((f) => ({
      key: f.key,
      type: f.type,
      value: f.defaultValue,
      unit: f.unit || "",
      options: f.options || [],
      scope: f.scope || "product",
      required: !!f.required,
    }));
    return next;
  }

  _stripUnallowedDiscount(next, blueprint) {
    if (!blueprint) return next;
    if (blueprint.allowDiscounts === false) {
      next.discount = undefined;
    }
    return next;
  }

  _normalizeImages(images, userId) {
    if (!Array.isArray(images)) return [];

    const normalized = images
      .slice(0, MAX_IMAGES)
      .map((img, i) => {
        const url = (img?.url || "").trim();
        const key = (img?.key || "").trim();
        const alt = (img?.alt || "").trim();
        const sortRaw = Number.isFinite(img?.sort) ? Number(img.sort) : i;

        if (!url && !key) {
          const err = new Error("Each image must include at least url or key");
          err.statusCode = 400;
          throw err;
        }
        if (key) {
          validateKeyOwnership(key, userId);
        }

        return {
          url,
          key,
          alt,
          sort: Number.isFinite(sortRaw) ? sortRaw : i,
        };
      })
      .sort((a, b) => a.sort - b.sort);

    return normalized;
  }

  _applyBlueprintRules(next, blueprint) {
    let result = { ...next };
    result = this._applyHiddenDefaults(result, blueprint);
    result = this._stripUnallowedDiscount(result, blueprint);
    result = this._injectDefaultCustomFields(result, blueprint);
    return result;
  }

  async list(
    userId,
    { q, page = 1, limit = 20, category, availability, visible } = {}
  ) {
    const filter = { user: userId };
    if (q) {
      filter.$or = [
        { name: new RegExp(q, "i") },
        { reference: new RegExp(q, "i") },
        { description: new RegExp(q, "i") },
      ];
    }

    if (Array.isArray(category) && category.length) {
      filter.categories = { $in: category };
    } else if (typeof category === "string") {
      filter.categories = category;
    }

    if (availability) filter.availability = availability;
    if (typeof visible === "boolean") filter.visible = visible;

    const _page = Math.max(1, +page);
    const _limit = Math.max(1, +limit);
    const skip = (_page - 1) * _limit;

    const [items, total] = await Promise.all([
      Listing.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(_limit)
        .lean(),
      Listing.countDocuments(filter),
    ]);

    return { items, total, page: _page, limit: _limit };
  }

  async get(userId, id) {
    const item = await Listing.findOne({ _id: id, user: userId }).lean();
    if (!item) {
      const err = new Error("Listing not found");
      err.statusCode = 404;
      throw err;
    }
    return item;
  }

  async create(userId, payload) {
    const blueprint = await ListingBlueprint.findOne({ user: userId }).lean();
    let next = { ...payload };

    if (!next.name || !next.name.trim()) {
      const err = new Error("name is required");
      err.statusCode = 400;
      throw err;
    }
    if (!next.reference || !next.reference.trim()) {
      next.reference = this._generateReference(next.name);
    }

    next.categories = await this._ensureCategories(userId, next.categories);

    if (Array.isArray(next.images)) {
      next.images = this._normalizeImages(next.images, userId);
    }

    next = this._applyBlueprintRules(next, blueprint);

    const doc = await Listing.create({ ...next, user: userId });
    return doc.toJSON();
  }

  async update(userId, id, payload) {
    const toSet = { ...payload };
    delete toSet.user;

    if (Array.isArray(toSet.categories)) {
      toSet.categories = await this._ensureCategories(userId, toSet.categories);
    }

    if (Array.isArray(toSet.images)) {
      toSet.images = this._normalizeImages(toSet.images, userId);
    }

    const blueprint = await ListingBlueprint.findOne({ user: userId }).lean();
    if (blueprint) {
      const merged = this._applyBlueprintRules(toSet, blueprint);
      Object.assign(toSet, merged);
    }

    const updated = await Listing.findOneAndUpdate(
      { _id: id, user: userId },
      { $set: toSet },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      const err = new Error("Listing not found");
      err.statusCode = 404;
      throw err;
    }
    return updated;
  }

  async remove(userId, id) {
    const deleted = await Listing.findOneAndDelete({
      _id: id,
      user: userId,
    }).lean();
    if (!deleted) {
      const err = new Error("Listing not found");
      err.statusCode = 404;
      throw err;
    }
    return deleted;
  }

  async bulkDelete(userId, ids = []) {
    if (!Array.isArray(ids) || ids.length === 0) return { deleted: 0 };
    const res = await Listing.deleteMany({ _id: { $in: ids }, user: userId });
    return { deleted: res.deletedCount || 0 };
  }

  async bulkSetVisibility(userId, ids = [], visible) {
    if (!Array.isArray(ids) || ids.length === 0) return { updated: 0 };
    const res = await Listing.updateMany(
      { _id: { $in: ids }, user: userId },
      { $set: { visible } },
      { runValidators: true }
    );
    return { updated: res.modifiedCount || 0 };
  }

  async bulkSetAvailability(userId, ids = [], availability) {
    if (!Array.isArray(ids) || ids.length === 0) return { updated: 0 };
    const res = await Listing.updateMany(
      { _id: { $in: ids }, user: userId },
      { $set: { availability } },
      { runValidators: true }
    );
    return { updated: res.modifiedCount || 0 };
  }

  async bulkAssignCategories(userId, ids = [], categories = [], mode = "set") {
    if (!Array.isArray(ids) || ids.length === 0) return { updated: 0 };

    const cleanCats = await this._ensureCategories(userId, categories);
    let update;
    if (mode === "add") {
      update = { $addToSet: { categories: { $each: cleanCats } } };
    } else if (mode === "remove") {
      update = { $pull: { categories: { $in: cleanCats } } };
    } else {
      update = { $set: { categories: cleanCats } };
    }

    const res = await Listing.updateMany(
      { _id: { $in: ids }, user: userId },
      update,
      { runValidators: true }
    );
    return { updated: res.modifiedCount || 0 };
  }
}

module.exports = new ListingsService();
