"use strict";

module.exports = Object.freeze({
  AVAILABILITY: ["available", "out_of_stock", "coming_soon"],
  CUSTOM_FIELD_TYPES: ["string", "number", "boolean", "date", "enum", "json"],
  HIDEABLE_FIELDS: [
    "description",
    "categories",
    "images",
    "price",
    "availability",
    "discount",
    "customFields",
  ],
  DEFAULT_AVAILABILITY: "available",
});
