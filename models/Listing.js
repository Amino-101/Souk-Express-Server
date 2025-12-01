"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;
const {
  AVAILABILITY,
  CUSTOM_FIELD_TYPES,
  HIDEABLE_FIELDS,
} = require("./ListingConstants");

const ImageSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    key: { type: String, trim: true, default: "" }, // optional S3 key (future use)
    alt: { type: String, trim: true, default: "" },
    sort: { type: Number, default: 0 },
  },
  { _id: false }
);

const DiscountSchema = new Schema(
  {
    type: { type: String, enum: ["PERCENT", "AMOUNT"], required: true },
    value: { type: Number, required: true, min: 0 },
    startsAt: { type: Date },
    endsAt: { type: Date },
  },
  { _id: false }
);

DiscountSchema.path("value").validate(function (v) {
  return this.type === "PERCENT" ? v >= 0 && v <= 100 : v >= 0;
}, "Invalid discount value");

DiscountSchema.pre("validate", function (next) {
  if (this.startsAt && this.endsAt && this.startsAt > this.endsAt) {
    return next(new Error("Discount startsAt must be <= endsAt"));
  }
  next();
});

const CustomFieldSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },
    type: { type: String, enum: CUSTOM_FIELD_TYPES, required: true },
    value: { type: Schema.Types.Mixed },
    unit: { type: String, trim: true, default: "" },
    options: [{ type: String, trim: true }],
    scope: { type: String, enum: ["product", "variant"], default: "product" },
    required: { type: Boolean, default: false },
  },
  { _id: false }
);

const ListingSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    name: { type: String, required: true, trim: true },
    reference: { type: String, required: true, trim: true },

    description: { type: String, default: "" },
    categories: [{ type: Schema.Types.ObjectId, ref: "Category", index: true }],
    images: { type: [ImageSchema], default: [] },

    price: { type: Number, default: 0, min: 0 },
    availability: { type: String, enum: AVAILABILITY, default: "available" },
    discount: { type: DiscountSchema, default: undefined },
    customFields: { type: [CustomFieldSchema], default: [] },

    visible: { type: Boolean, default: true },
    hiddenFields: {
      type: [{ type: String, enum: HIDEABLE_FIELDS }],
      default: [],
      set: (arr) => Array.from(new Set((arr || []).map(String))),
    },
  },
  { timestamps: true }
);

ListingSchema.index({ user: 1, reference: 1 }, { unique: true });

ListingSchema.pre("validate", function (next) {
  const arr = this.hiddenFields;
  if (!Array.isArray(arr) || arr.length === 0) return next();

  const hidden = new Set(arr);
  if (hidden.has("description")) this.description = "";
  if (hidden.has("categories")) this.categories = [];
  if (hidden.has("images")) this.images = [];
  if (hidden.has("price")) this.price = 0;
  if (hidden.has("availability")) this.availability = "available";
  if (hidden.has("discount")) this.discount = undefined;
  if (hidden.has("customFields")) this.customFields = [];

  next();
});

ListingSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

ListingSchema.statics.HIDEABLE_FIELDS = HIDEABLE_FIELDS;
ListingSchema.statics.AVAILABILITY = AVAILABILITY;
ListingSchema.statics.CUSTOM_FIELD_TYPES = CUSTOM_FIELD_TYPES;

module.exports = mongoose.model("Listing", ListingSchema);
