const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    nameNormalized: {
      type: String,
      required: true,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform(_doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.nameNormalized;
      },
    },
  }
);

categorySchema.pre("validate", function normalizeName(next) {
  if (typeof this.name === "string") {
    this.name = this.name.trim();
    this.nameNormalized = this.name.toLowerCase();
  }
  next();
});

categorySchema.index({ user: 1, nameNormalized: 1 }, { unique: true });

categorySchema.statics.createForUser = function createForUser(userId, name) {
  return this.create({ user: userId, name });
};

categorySchema.statics.listForUser = function listForUser(userId) {
  return this.find({ user: userId }).sort({ name: 1 }).lean();
};

const Category = mongoose.model("Category", categorySchema);
module.exports = Category;
