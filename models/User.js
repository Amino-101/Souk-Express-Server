const mongoose = require("mongoose");

const workingDaysSchema = new mongoose.Schema(
  {
    monday: { type: Boolean, default: false },
    tuesday: { type: Boolean, default: false },
    wednesday: { type: Boolean, default: false },
    thursday: { type: Boolean, default: false },
    friday: { type: Boolean, default: false },
    saturday: { type: Boolean, default: false },
    sunday: { type: Boolean, default: false },
  },
  { _id: false }
);

const workingHoursSchema = new mongoose.Schema(
  {
    from: { type: String, default: "09:00" },
    to: { type: String, default: "17:00" },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },

  marketplaceName: { type: String, default: "Marketplace" },
  marketplaceLanguage: {
    type: String,
    enum: ["ar", "en", "fr"],
    default: "en",
  },
  marketplaceCurrency: { type: String, default: "USD" },

  marketplaceWorkingDays: { type: workingDaysSchema, default: () => ({}) },
  marketplaceWorks24_7: { type: Boolean, default: false },
  marketplaceWorkingHours: {
    type: workingHoursSchema,
    default: () => ({ from: "09:00", to: "17:00" }),
  },

  online: { type: Boolean, default: false },
  location: { type: String, default: "" },

  mailingName: {
    type: String,
    default: function () {
      return this.marketplaceName;
    },
  },
  mailingAddress: {
    type: String,
    default: function () {
      return this.email;
    },
  },
});

function applyBusinessLogic(doc) {
  if (doc.marketplaceWorks24_7) {
    doc.marketplaceWorkingHours = { from: "00:00", to: "00:00" };
  }
  if (doc.online) {
    doc.location = "";
  }
}

userSchema.pre("save", function (next) {
  applyBusinessLogic(this);
  next();
});

userSchema.pre("findOneAndUpdate", function (next) {
  const update = this.getUpdate();

  if (update.marketplaceWorks24_7) {
    update.marketplaceWorkingHours = { from: "00:00", to: "00:00" };
  }
  if (update.online) {
    update.location = "";
  }

  next();
});

const User = mongoose.model("User", userSchema);
module.exports = User;
