const express = require("express");
const { body, validationResult } = require("express-validator");
const Category = require("../models/Category");
const { authenticate, adminOnly } = require("../middleware/auth");

const router = express.Router();

// Get all categories (public)
router.get("/", async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({
      sortOrder: 1,
    });
    res.json(categories);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Create category (admin only)
router.post(
  "/",
  authenticate,
  adminOnly,
  [
    body("name").notEmpty().withMessage("Name is required"),
    body("displayName").notEmpty().withMessage("Display name is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, displayName, description, sortOrder = 0 } = req.body;
      const exists = await Category.findOne({ name });
      if (exists)
        return res.status(400).json({ message: "Category already exists" });

      const category = new Category({
        name,
        displayName,
        description,
        sortOrder,
      });
      await category.save();

      res.status(201).json(category);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// Update category (admin only)
router.put("/:id", authenticate, adminOnly, async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!category)
      return res.status(404).json({ message: "Category not found" });
    res.json(category);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Delete category (admin only)
router.delete("/:id", authenticate, adminOnly, async (req, res) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category)
      return res.status(404).json({ message: "Category not found" });
    res.json({ message: "Category deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
