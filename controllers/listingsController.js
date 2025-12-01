"use strict";

const listingsService = require("../services/listingsService");
const listingBlueprintService = require("../services/listingBlueprintService");
const Listing = require("../models/Listing");
const {
  isS3Enabled,
  createImagePresignedPost,
  userKeyPrefix,
} = require("../utils/s3");

class ListingsController {
  constructor() {
    Object.getOwnPropertyNames(Object.getPrototypeOf(this))
      .filter((p) => typeof this[p] === "function" && p !== "constructor")
      .forEach((m) => {
        this[m] = this[m].bind(this);
      });
  }

  sendResponse(res, data, message = "Success", status = 200) {
    return res.status(status).json({ success: true, message, data });
  }

  sendError(res, error) {
    console.error(error);

    if (error?.name === "CastError") {
      return res
        .status(404)
        .json({ success: false, message: "Listing not found" });
    }
    if (error?.name === "ValidationError") {
      return res.status(400).json({ success: false, message: error.message });
    }
    if (error?.code === 11000) {
      return res.status(409).json({ success: false, message: "Duplicate key" });
    }

    const status = error.statusCode || error.status || 400;
    return res.status(status).json({
      success: false,
      message: error.message || "Something went wrong",
    });
  }

  getUserId(req) {
    if (!req.user || !req.user.id) {
      const err = new Error("User ID missing from token");
      err.statusCode = 401;
      throw err;
    }
    return req.user.id;
  }

  parseBool(v) {
    if (v === undefined) return undefined;
    if (typeof v === "boolean") return v;
    const s = String(v).toLowerCase();
    if (["true", "1", "yes", "on"].includes(s)) return true;
    if (["false", "0", "no", "off"].includes(s)) return false;
    return undefined;
  }

  async getBlueprint(req, res) {
    try {
      const userId = this.getUserId(req);
      const data = await listingBlueprintService.get(userId);
      this.sendResponse(res, data, "Blueprint fetched");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async upsertBlueprint(req, res) {
    try {
      const userId = this.getUserId(req);
      const data = await listingBlueprintService.upsert(userId, req.body || {});
      this.sendResponse(res, data, "Blueprint updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async resetBlueprint(req, res) {
    try {
      const userId = this.getUserId(req);
      const data = await listingBlueprintService.reset(userId);
      this.sendResponse(res, data, "Blueprint reset");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async getEffectiveFields(req, res) {
    try {
      const userId = this.getUserId(req);
      const bp = await listingBlueprintService.get(userId);

      const REQUIRED_CORE_FIELDS = ["name", "reference", "visible"];
      const HIDEABLE = Listing.HIDEABLE_FIELDS || [
        "description",
        "categories",
        "images",
        "price",
        "availability",
        "discount",
        "customFields",
      ];

      const allCore = [...REQUIRED_CORE_FIELDS, ...HIDEABLE];
      const hidden = new Set(bp.hiddenFields || []);

      const visibleCoreFields = allCore.filter((f) => !hidden.has(f));
      const hiddenCoreFields = allCore.filter((f) => hidden.has(f));

      const defaultCustomFields = (bp.defaultCustomFields || []).map((f) => ({
        key: f.key,
        type: f.type,
        value: f.defaultValue ?? null,
        unit: f.unit || "",
        options: f.options || [],
        scope: f.scope || "product",
        required: !!f.required,
      }));

      const formDefaults = {
        name: "",
        reference: "",
        visible: true,
        description: "",
        categories: [],
        images: [],
        price: 0,
        availability: bp.defaultAvailability || "available",
        discount: bp.allowDiscounts ? undefined : undefined,
        customFields: defaultCustomFields,
        hiddenFields: Array.from(hidden),
      };

      const desired = Array.isArray(bp.fieldOrder) ? bp.fieldOrder : [];
      const coreSet = new Set(allCore);
      const customKeys = new Set(
        defaultCustomFields.map((c) => `custom:${c.key}`)
      );

      const fieldOrderResolved = [
        ...desired.filter((t) => coreSet.has(t) || customKeys.has(t)),
        ...visibleCoreFields.filter((f) => !desired.includes(f)),
        ...[...customKeys].filter((t) => !desired.includes(t)),
      ];

      this.sendResponse(
        res,
        {
          visibleCoreFields,
          hiddenCoreFields,
          customFields: defaultCustomFields,
          fieldOrderResolved,
          formDefaults,
          blueprint: bp,
        },
        "Effective fields"
      );
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async patchHiddenFields(req, res) {
    try {
      const userId = this.getUserId(req);
      const bp = await listingBlueprintService.get(userId);

      const REQUIRED_CORE_FIELDS = ["name", "reference", "visible"];
      const HIDEABLE = new Set(
        Listing.HIDEABLE_FIELDS || [
          "description",
          "categories",
          "images",
          "price",
          "availability",
          "discount",
          "customFields",
        ]
      );

      const incoming = req.body || {};
      let nextHidden = new Set(bp.hiddenFields || []);

      const sanitize = (arr = []) =>
        (Array.isArray(arr) ? arr : [])
          .map(String)
          .filter((f) => HIDEABLE.has(f));

      if (incoming.set) {
        nextHidden = new Set(sanitize(incoming.set));
      } else {
        for (const f of sanitize(incoming.add)) nextHidden.add(f);
        for (const f of sanitize(incoming.remove)) nextHidden.delete(f);
      }

      for (const r of REQUIRED_CORE_FIELDS) nextHidden.delete(r);

      const updated = await listingBlueprintService.upsert(userId, {
        hiddenFields: Array.from(nextHidden),
      });

      this.sendResponse(res, updated, "Hidden fields updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async createCustomField(req, res) {
    try {
      const userId = this.getUserId(req);
      const field = req.body || {};
      if (!field?.key || !field?.type) {
        return res
          .status(400)
          .json({ success: false, message: "key and type are required" });
      }
      const bp = await listingBlueprintService.get(userId);
      const arr = Array.isArray(bp.defaultCustomFields)
        ? [...bp.defaultCustomFields]
        : [];

      const idx = arr.findIndex((f) => f.key === field.key);
      if (idx >= 0) arr[idx] = { ...arr[idx], ...field };
      else arr.push(field);

      const updated = await listingBlueprintService.upsert(userId, {
        defaultCustomFields: arr,
      });
      this.sendResponse(res, updated, "Custom field upserted");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async updateCustomField(req, res) {
    try {
      const userId = this.getUserId(req);
      const key = String(req.params.key);
      const patch = req.body || {};
      if ("key" in patch && patch.key !== key) {
        return res
          .status(400)
          .json({ success: false, message: "Cannot change field key" });
      }

      const bp = await listingBlueprintService.get(userId);
      const arr = Array.isArray(bp.defaultCustomFields)
        ? [...bp.defaultCustomFields]
        : [];
      const idx = arr.findIndex((f) => f.key === key);
      if (idx < 0) {
        return res
          .status(404)
          .json({ success: false, message: "Custom field not found" });
      }

      arr[idx] = { ...arr[idx], ...patch, key };
      const updated = await listingBlueprintService.upsert(userId, {
        defaultCustomFields: arr,
      });
      this.sendResponse(res, updated, "Custom field updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async deleteCustomField(req, res) {
    try {
      const userId = this.getUserId(req);
      const key = String(req.params.key);

      const bp = await listingBlueprintService.get(userId);
      const arr = Array.isArray(bp.defaultCustomFields)
        ? [...bp.defaultCustomFields]
        : [];
      const next = arr.filter((f) => f.key !== key);

      const updated = await listingBlueprintService.upsert(userId, {
        defaultCustomFields: next,
      });
      this.sendResponse(res, updated, "Custom field deleted");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async createImageUpload(req, res) {
    try {
      const userId = this.getUserId(req);
      if (!isS3Enabled()) {
        return res.status(503).json({
          success: false,
          message: "S3 is not configured on the server",
        });
      }

      const { contentType, filename } = req.body || {};
      if (!contentType) {
        return res
          .status(400)
          .json({ success: false, message: "contentType is required" });
      }

      const keySuffix = filename ? `_${filename}` : "";
      const data = await createImagePresignedPost({
        userId,
        contentType,
        keySuffix,
      });

      this.sendResponse(
        res,
        { ...data, prefix: userKeyPrefix(userId) },
        "Presign created"
      );
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async list(req, res) {
    try {
      const userId = this.getUserId(req);
      const { q, page, limit, availability } = req.query;
      const visible = this.parseBool(req.query.visible);

      let category = req.query.category;
      if (Array.isArray(category)) {
        category = category;
      } else if (typeof category === "string" && category.includes(",")) {
        category = category
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      }

      const data = await listingsService.list(userId, {
        q,
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        category,
        availability,
        visible,
      });

      this.sendResponse(res, data, "Listings fetched");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async getOne(req, res) {
    try {
      const userId = this.getUserId(req);
      const data = await listingsService.get(userId, req.params.id);
      this.sendResponse(res, data, "Listing fetched");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async create(req, res) {
    try {
      const userId = this.getUserId(req);
      const created = await listingsService.create(userId, req.body || {});
      this.sendResponse(res, created, "Listing created", 201);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async patch(req, res) {
    try {
      const userId = this.getUserId(req);
      const updated = await listingsService.update(
        userId,
        req.params.id,
        req.body || {}
      );
      this.sendResponse(res, updated, "Listing updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async remove(req, res) {
    try {
      const userId = this.getUserId(req);
      const deleted = await listingsService.remove(userId, req.params.id);
      this.sendResponse(res, deleted, "Listing deleted");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async bulkDelete(req, res) {
    try {
      const userId = this.getUserId(req);
      const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
      const result = await listingsService.bulkDelete(userId, ids);
      this.sendResponse(res, result, "Bulk delete done");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async bulkVisibility(req, res) {
    try {
      const userId = this.getUserId(req);
      const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
      const visible =
        typeof req.body?.visible === "boolean"
          ? req.body.visible
          : this.parseBool(req.body?.visible);

      if (typeof visible !== "boolean") {
        return res
          .status(400)
          .json({ success: false, message: "visible must be boolean" });
      }

      const result = await listingsService.bulkSetVisibility(
        userId,
        ids,
        visible
      );
      this.sendResponse(res, result, "Bulk visibility updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async bulkAvailability(req, res) {
    try {
      const userId = this.getUserId(req);
      const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
      const { availability } = req.body || {};
      if (!availability) {
        return res
          .status(400)
          .json({ success: false, message: "availability is required" });
      }
      const result = await listingsService.bulkSetAvailability(
        userId,
        ids,
        availability
      );
      this.sendResponse(res, result, "Bulk availability updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async bulkCategories(req, res) {
    try {
      const userId = this.getUserId(req);
      const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
      const categories = Array.isArray(req.body?.categories)
        ? req.body.categories
        : [];
      const mode = ["set", "add", "remove"].includes(req.body?.mode)
        ? req.body.mode
        : "set";

      const result = await listingsService.bulkAssignCategories(
        userId,
        ids,
        categories,
        mode
      );

      this.sendResponse(res, result, "Bulk categories updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }
}

module.exports = new ListingsController();
