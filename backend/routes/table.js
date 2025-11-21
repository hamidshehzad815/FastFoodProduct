const express = require("express");
const { body, validationResult } = require("express-validator");
const Table = require("../models/Table");
const Order = require("../models/Order");
const { authenticate, adminOnly } = require("../middleware/auth");

const router = express.Router();

// Get all tables
router.get("/", authenticate, async (req, res) => {
  try {
    const tables = await Table.find({ isActive: true })
      .populate("currentOrder")
      .sort({ tableNumber: 1 });
    res.json(tables);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// Create table (admin only)
router.post(
  "/",
  authenticate,
  adminOnly,
  [body("tableNumber").notEmpty().withMessage("Table number is required")],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const table = new Table({
        tableNumber: req.body.tableNumber,
        status: req.body.status || "available",
      });
      await table.save();

      res.status(201).json(table);
    } catch (error) {
      if (error.code === 11000) {
        return res.status(400).json({ message: "Table number already exists" });
      }
      res.status(500).json({ message: "Server error" });
    }
  }
);

// Update table (admin only)
router.put("/:id", authenticate, adminOnly, async (req, res) => {
  try {
    const table = await Table.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!table) {
      return res.status(404).json({ message: "Table not found" });
    }

    res.json(table);
  } catch (error) {
    console.error("Error updating table:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Delete table (admin only)
router.delete("/:id", authenticate, adminOnly, async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);

    if (!table) {
      return res.status(404).json({ message: "Table not found" });
    }

    if (table.currentOrder) {
      return res
        .status(400)
        .json({ message: "Cannot delete table with active order" });
    }

    await Table.findByIdAndDelete(req.params.id);
    res.json({ message: "Table deleted successfully" });
  } catch (error) {
    console.error("Error deleting table:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
