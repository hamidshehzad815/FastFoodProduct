const express = require("express");
const { body, validationResult } = require("express-validator");
const Order = require("../models/Order");
const MenuItem = require("../models/MenuItem");
const Table = require("../models/Table");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// Helper function to adjust date for restaurant hours (11 AM - 2 AM)
const adjustDateForRestaurantDay = (date) => {
  const hours = date.getHours();
  // If time is between 12 AM (0) and 2 AM, count as previous day
  if (hours >= 0 && hours < 2) {
    const adjustedDate = new Date(date);
    adjustedDate.setDate(adjustedDate.getDate() - 1);
    return adjustedDate;
  }
  return date;
};

// Get orders
router.get("/", authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const query = {};

    // Only waiters are restricted to their own orders; cashiers and admin see all orders
    if (req.user.role === "waiter") {
      query.cashier = req.user._id;
    }

    if (status) {
      query.status = status;
    }

    const orders = await Order.find(query)
      .populate("items.menuItem")
      .populate("cashier", "username role")
      .populate("table", "tableNumber status")
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))
      .lean();

    // Remove the Activity lookup section completely
    let ordersWithCompletedBy = orders;

    const total = await Order.countDocuments(query);

    res.json({
      orders: ordersWithCompletedBy,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
        totalOrders: total,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// Create new order
router.post(
  "/",
  authenticate,
  [
    body("items")
      .isArray({ min: 1 })
      .withMessage("At least one item is required"),
    body("paymentMethod")
      .isIn(["cash", "card", "digital"])
      .withMessage("Invalid payment method"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        items,
        paymentMethod,
        customerInfo,
        discount = 0,
        tableId,
        orderType = "takeaway",
        cashierId,
      } = req.body;

      // If table is selected, check if it's available
      if (tableId) {
        const table = await Table.findById(tableId);
        if (!table) {
          return res.status(404).json({ message: "Table not found" });
        }
        if (table.status !== "available") {
          return res.status(400).json({ message: "Table is not available" });
        }
      }

      // Validate and calculate totals
      let subtotal = 0;
      const validatedItems = [];

      for (const item of items) {
        const menuItem = await MenuItem.findById(item.menuItem);
        if (!menuItem || !menuItem.isAvailable) {
          return res
            .status(400)
            .json({ message: `Menu item ${item.menuItem} not available` });
        }

        const itemTotal = menuItem.price * item.quantity;
        subtotal += itemTotal;

        validatedItems.push({
          menuItem: menuItem._id,
          quantity: item.quantity,
          price: menuItem.price,
          customizations: item.customizations || [],
        });
      }

      const tax = 0; // Remove tax calculation
      const total = subtotal - discount;

      // Use specified cashier if provided and user is admin or cashier
      let cashierToUse = req.user._id;
      if (
        cashierId &&
        (req.user.role === "admin" || req.user.role === "cashier")
      ) {
        cashierToUse = cashierId;
      }

      const orderData = {
        cashier: cashierToUse,
        items: validatedItems,
        subtotal,
        tax,
        discount,
        total,
        paymentMethod,
        customerInfo,
        table: tableId || null,
        orderType: orderType,
        status: "pending",
      };

      const order = new Order(orderData);

      // Adjust the createdAt timestamp for restaurant day logic
      const now = new Date();
      const adjustedDate = adjustDateForRestaurantDay(now);
      order.createdAt = adjustedDate;

      await order.save();

      // Update table status if order is for a table
      if (tableId) {
        await Table.findByIdAndUpdate(tableId, {
          status: "occupied",
          currentOrder: order._id,
        });
      }

      // Send notification to cashiers if waiter created the order
      if (req.user.role === "waiter") {
        const cashiers = await User.find({ role: "cashier", isActive: true });

        for (const cashier of cashiers) {
          const notification = new Notification({
            recipient: cashier._id,
            sender: req.user._id,
            type: "new_order",
            order: order._id,
            title: "New Order",
            message: `${
              req.user.username
            } created order #${order.orderNumber.substring(0, 10)}...`,
          });
          await notification.save();
        }
      }

      await order.populate("items.menuItem cashier table");

      res.status(201).json(order);
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
);

// Update order items (add/remove items before completion)
router.put("/:id/items", authenticate, async (req, res) => {
  try {
    const { items } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Check if order can be edited
    if (order.status === "completed" || order.status === "cancelled") {
      return res
        .status(400)
        .json({ message: "Cannot edit completed or cancelled orders" });
    }

    // Only waiters are restricted to editing their own orders
    if (
      req.user.role === "waiter" &&
      order.cashier.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Validate and calculate new totals
    let subtotal = 0;
    const validatedItems = [];

    for (const item of items) {
      const menuItem = await MenuItem.findById(item.menuItem);
      if (!menuItem || !menuItem.isAvailable) {
        return res
          .status(400)
          .json({ message: `Menu item ${item.menuItem} not available` });
      }

      const itemTotal = menuItem.price * item.quantity;
      subtotal += itemTotal;

      validatedItems.push({
        menuItem: menuItem._id,
        quantity: item.quantity,
        price: menuItem.price,
        customizations: item.customizations || [],
      });
    }

    const tax = 0; // Remove tax calculation
    const total = subtotal - (order.discount || 0);

    // Update order
    order.items = validatedItems;
    order.subtotal = subtotal;
    order.tax = tax;
    order.total = total;
    await order.save();

    await order.populate("items.menuItem cashier");

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// Update order status
router.patch("/:id/status", authenticate, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["pending", "completed", "cancelled"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    // Admin and cashiers can complete orders; waiters cannot
    if (
      status === "completed" &&
      !["admin", "cashier"].includes(req.user.role)
    ) {
      return res
        .status(403)
        .json({ message: "Only admin and cashiers can complete orders" });
    }

    const order = await Order.findById(req.params.id).populate("table");
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    order.status = status;
    await order.save();

    // Remove activity logging

    // If order is completed or cancelled, free up the table
    if ((status === "completed" || status === "cancelled") && order.table) {
      await Table.findByIdAndUpdate(order.table._id, {
        status: "available",
        currentOrder: null,
      });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
