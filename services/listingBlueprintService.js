"use strict";

const ListingBlueprint = require("../models/ListingBlueprint");
const {
  HIDEABLE_FIELDS,
  CUSTOM_FIELD_TYPES,
} = require("../models/ListingConstants");

class ListingBlueprintService {
  _validateHiddenFields(arr) {
    const allowed = new Set(HIDEABLE_FIELDS);
    for (const f of arr || []) {
      if (!allowed.has(f)) {
        const err = new Error(`Invalid hidden field: ${f}`);
        err.statusCode = 400;
        throw err;
      }
    }
  }

  _validateDefaultCustomFields(fields = []) {
    const keys = (fields || []).map((f) => f?.key?.trim()).filter(Boolean);
    const unique = new Set(keys);
    if (unique.size !== keys.length) {
      const err = new Error("defaultCustomFields keys must be unique");
      err.statusCode = 400;
      throw err;
    }

    const allowedTypes = new Set(CUSTOM_FIELD_TYPES);
    for (const f of fields || []) {
      if (!allowedTypes.has(f.type)) {
        const err = new Error(`Unsupported custom field type: ${f.type}`);
        err.statusCode = 400;
        throw err;
      }
      if (f.type === "enum") {
        if (!Array.isArray(f.options) || f.options.length === 0) {
          const err = new Error(
            `Enum custom field '${f.key}' requires non-empty 'options'`
          );
          err.statusCode = 400;
          throw err;
        }
      }
    }
  }

  async get(userId) {
    const doc = await ListingBlueprint.findOne({ user: userId }).lean();
    if (doc) return doc;

    // default empty blueprint
    return {
      id: null,
      user: userId,
      hiddenFields: [],
      defaultAvailability: "available",
      allowDiscounts: true,
      defaultCustomFields: [],
      fieldOrder: [],
      createdAt: null,
      updatedAt: null,
    };
  }

  async upsert(userId, payload) {
    if (payload.hiddenFields) this._validateHiddenFields(payload.hiddenFields);
    if (payload.defaultCustomFields)
      this._validateDefaultCustomFields(payload.defaultCustomFields);

    const updated = await ListingBlueprint.findOneAndUpdate(
      { user: userId },
      { $set: { ...payload, user: userId } },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    return updated;
  }

  async reset(userId) {
    await ListingBlueprint.deleteOne({ user: userId });
    return { reset: true };
  }
}

module.exports = new ListingBlueprintService();
