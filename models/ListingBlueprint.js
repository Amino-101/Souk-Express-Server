"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;
const {
  AVAILABILITY,
  CUSTOM_FIELD_TYPES,
  HIDEABLE_FIELDS,
  DEFAULT_AVAILABILITY,
} = require("./ListingConstants");

const DefaultCustomFieldSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },
    type: { type: String, enum: CUSTOM_FIELD_TYPES, required: true },
    defaultValue: { type: Schema.Types.Mixed },
    unit: { type: String, trim: true, default: "" },
    options: [{ type: String, trim: true }],
    scope: { type: String, enum: ["product", "variant"], default: "product" },
    required: { type: Boolean, default: false },
  },
  { _id: false }
);

DefaultCustomFieldSchema.path("options").validate(function (arr) {
  if (this.type !== "enum") return true;
  return Array.isArray(arr) && arr.length > 0;
}, "Enum custom field requires non-empty 'options'");

const ListingBlueprintSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      immutable: true,
    },

    hiddenFields: {
      type: [{ type: String, enum: HIDEABLE_FIELDS }],
      default: [],
      set: (arr) => Array.from(new Set((arr || []).map(String))),
    },

    defaultAvailability: {
      type: String,
      enum: AVAILABILITY,
      default: DEFAULT_AVAILABILITY,
    },
    allowDiscounts: { type: Boolean, default: true },

    defaultCustomFields: { type: [DefaultCustomFieldSchema], default: [] },

    fieldOrder: { type: [String], default: [] },
  },
  { timestamps: true }
);

ListingBlueprintSchema.path("defaultCustomFields").validate(function (
  arr = []
) {
  const keys = arr.map((f) => f?.key).filter(Boolean);
  return new Set(keys).size === keys.length;
},
"defaultCustomFields keys must be unique");

ListingBlueprintSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("ListingBlueprint", ListingBlueprintSchema);
