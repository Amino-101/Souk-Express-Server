const categoryService = require("../services/categoryService");

class CategoryController {
  constructor() {
    Object.getOwnPropertyNames(Object.getPrototypeOf(this))
      .filter((p) => typeof this[p] === "function" && p !== "constructor")
      .forEach((m) => {
        this[m] = this[m].bind(this);
      });
  }

  sendResponse(res, data, message = "Success") {
    return res.json({ success: true, message, data });
  }

  sendError(res, error) {
    console.error(error);
    if (error?.name === "CastError") {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    }
    const status = error.statusCode || 400;
    return res.status(status).json({
      success: false,
      message: error.message || "Something went wrong",
    });
  }

  getUserId(req) {
    if (!req.user || !req.user.id) {
      throw new Error("User ID missing from token");
    }
    return req.user.id;
  }

  async list(req, res) {
    try {
      const userId = this.getUserId(req);
      const data = await categoryService.listCategories(userId);
      this.sendResponse(res, data);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async create(req, res) {
    try {
      const userId = this.getUserId(req);
      const { name } = req.body || {};
      const data = await categoryService.createCategory(userId, name);
      const msg =
        name && String(name).trim().toLowerCase() === "default"
          ? "Default category ensured"
          : "Category created";
      this.sendResponse(res, data, msg);
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async patch(req, res) {
    try {
      const userId = this.getUserId(req);
      const { id } = req.params;
      const { name } = req.body || {};
      const data = await categoryService.renameCategory(userId, id, name);
      this.sendResponse(res, data, "Category updated");
    } catch (err) {
      this.sendError(res, err);
    }
  }

  async remove(req, res) {
    try {
      const userId = this.getUserId(req);
      const { id } = req.params;
      const data = await categoryService.deleteCategory(userId, id);
      this.sendResponse(res, data, "Category deleted");
    } catch (err) {
      this.sendError(res, err);
    }
  }
}

module.exports = new CategoryController();
