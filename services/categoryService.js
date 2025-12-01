const Category = require("../models/Category");

const DEFAULT_CATEGORY_NAME = "Default";
const DEFAULT_KEY = DEFAULT_CATEGORY_NAME.toLowerCase();

function normalizeName(raw) {
  if (typeof raw !== "string") return "";
  return raw.trim();
}

class CategoryService {
  async ensureDefaultCategory(userId) {
    const name = DEFAULT_CATEGORY_NAME;
    const nameNormalized = DEFAULT_KEY;

    const doc = await Category.findOneAndUpdate(
      { user: userId, nameNormalized },
      { $setOnInsert: { user: userId, name, nameNormalized } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return doc;
  }

  async listCategories(userId) {
    await this.ensureDefaultCategory(userId);

    const docs = await Category.find({ user: userId })
      .sort({ nameNormalized: 1 })
      .select("name")
      .lean();

    return docs.map((d) => ({ id: d._id, name: d.name }));
  }

  async createCategory(userId, rawName) {
    const name = normalizeName(rawName);
    if (!name) {
      const e = new Error("Category name is required");
      e.statusCode = 400;
      throw e;
    }

    const nameNormalized = name.toLowerCase();

    if (nameNormalized === DEFAULT_KEY) {
      const def = await this.ensureDefaultCategory(userId);
      return { id: def._id, name: def.name };
    }

    try {
      const doc = await Category.create({ user: userId, name, nameNormalized });
      return { id: doc._id, name: doc.name };
    } catch (err) {
      if (err && err.code === 11000) {
        const e = new Error("Category already exists for this user");
        e.statusCode = 409;
        throw e;
      }
      throw err;
    }
  }

  async renameCategory(userId, categoryId, rawName) {
    const name = normalizeName(rawName);
    if (!name) {
      const e = new Error("Category name is required");
      e.statusCode = 400;
      throw e;
    }

    const nameNormalized = name.toLowerCase();

    const doc = await Category.findOne({
      _id: categoryId,
      user: userId,
    }).select("name nameNormalized");
    if (!doc) {
      const e = new Error("Category not found");
      e.statusCode = 404;
      throw e;
    }

    const isDefault = doc.nameNormalized === DEFAULT_KEY;
    const renamingToDefault = nameNormalized === DEFAULT_KEY;

    if (isDefault && !renamingToDefault) {
      const e = new Error("Cannot rename the Default category");
      e.statusCode = 400;
      throw e;
    }

    if (!isDefault && renamingToDefault) {
      const e = new Error(
        "Cannot rename a category to 'Default'. Use the existing Default category."
      );
      e.statusCode = 400;
      throw e;
    }

    if (doc.nameNormalized === nameNormalized) {
      return { id: doc._id, name: doc.name };
    }

    try {
      const updated = await Category.findOneAndUpdate(
        { _id: categoryId, user: userId },
        { $set: { name, nameNormalized } },
        { new: true, runValidators: true }
      ).select("name");
      return { id: updated._id, name: updated.name };
    } catch (err) {
      if (err && err.code === 11000) {
        const e = new Error("Category already exists for this user");
        e.statusCode = 409;
        throw e;
      }
      throw err;
    }
  }

  async deleteCategory(userId, categoryId) {
    const doc = await Category.findOne({
      _id: categoryId,
      user: userId,
    }).select("name nameNormalized");

    if (!doc) {
      const e = new Error("Category not found");
      e.statusCode = 404;
      throw e;
    }

    if (doc.nameNormalized === DEFAULT_KEY) {
      const e = new Error("Cannot delete the Default category");
      e.statusCode = 400;
      throw e;
    }

    await Category.deleteOne({ _id: categoryId, user: userId });
    return { id: doc._id, name: doc.name };
  }
}

module.exports = new CategoryService();
