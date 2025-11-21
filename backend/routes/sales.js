const express = require("express");
const Order = require("../models/Order");
const { authenticate, adminOnly } = require("../middleware/auth");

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

// Get sales summary
router.get("/summary", authenticate, adminOnly, async (req, res) => {
  try {
    const { period = "daily", startDate, endDate } = req.query;

    let dateFilter = {};
    const now = new Date();

    switch (period) {
      case "daily":
        // Since orders between 12 AM - 2 AM are already saved with previous day's date,
        // we just need to query for today's date range
        let targetDate = new Date(now);

        const currentHour = now.getHours();

        // If we're between 12 AM - 5 AM, we want to see yesterday's data
        if (currentHour >= 0 && currentHour < 5) {
          targetDate.setDate(now.getDate() - 1);
        }

        // Query for all orders on the target date (they're already adjusted when saved)
        const dayStart = new Date(targetDate);
        dayStart.setHours(0, 0, 0, 0);

        const dayEnd = new Date(targetDate);
        dayEnd.setHours(23, 59, 59, 999);

        dateFilter = {
          createdAt: {
            $gte: dayStart,
            $lte: dayEnd,
          },
        };
        break;
      case "weekly":
        const weekAgo = new Date(now);
        weekAgo.setDate(now.getDate() - 7);
        weekAgo.setHours(11, 0, 0, 0);
        dateFilter = { createdAt: { $gte: weekAgo } };
        break;
      case "monthly":
        const monthAgo = new Date(
          now.getFullYear(),
          now.getMonth() - 1,
          now.getDate(),
          11,
          0,
          0
        );
        dateFilter = { createdAt: { $gte: monthAgo } };
        break;
      case "custom":
        if (startDate && endDate) {
          const start = new Date(startDate);
          start.setHours(11, 0, 0, 0);
          const end = new Date(endDate);
          end.setDate(end.getDate() + 1);
          end.setHours(2, 0, 0, 0);
          dateFilter = {
            createdAt: {
              $gte: start,
              $lt: end,
            },
          };
        } else {
          return res.status(400).json({
            message: "Start date and end date are required for custom period",
          });
        }
        break;
    }

    const salesData = await Order.aggregate([
      {
        $match: {
          ...dateFilter,
          status: { $in: ["completed"] },
        },
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: "$total" },
          totalOrders: { $sum: 1 },
          averageOrderValue: { $avg: "$total" },
          totalTax: { $sum: "$tax" },
          totalDiscount: { $sum: "$discount" },
        },
      },
    ]);

    const paymentMethodBreakdown = await Order.aggregate([
      {
        $match: {
          ...dateFilter,
          status: "completed",
        },
      },
      {
        $group: {
          _id: "$paymentMethod",
          count: { $sum: 1 },
          total: { $sum: "$total" },
        },
      },
    ]);

    const topItems = await Order.aggregate([
      {
        $match: {
          ...dateFilter,
          status: "completed",
        },
      },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.menuItem",
          totalQuantity: { $sum: "$items.quantity" },
          totalRevenue: {
            $sum: { $multiply: ["$items.quantity", "$items.price"] },
          },
        },
      },
      {
        $lookup: {
          from: "menuitems",
          localField: "_id",
          foreignField: "_id",
          as: "menuItem",
        },
      },
      { $unwind: "$menuItem" },
      { $sort: { totalQuantity: -1 } },
      { $limit: 10 },
    ]);

    res.json({
      summary: salesData[0] || {
        totalSales: 0,
        totalOrders: 0,
        averageOrderValue: 0,
        totalTax: 0,
        totalDiscount: 0,
      },
      paymentMethodBreakdown,
      topItems,
      period,
      dateRange: dateFilter,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get sales chart data
router.get("/chart", authenticate, adminOnly, async (req, res) => {
  try {
    const { period = "daily" } = req.query;

    let groupBy = {};
    let dateRange = {};
    const now = new Date();
    const adjustedNow = adjustDateForRestaurantDay(now);

    switch (period) {
      case "daily":
        // Group by restaurant day (considering 12 AM - 2 AM as previous day)
        groupBy = {
          $dateToString: {
            format: "%Y-%m-%d",
            date: {
              $subtract: [
                "$createdAt",
                {
                  $cond: [
                    { $lt: [{ $hour: "$createdAt" }, 2] },
                    1000 * 60 * 60 * 24, // Subtract 1 day if hour < 2
                    0,
                  ],
                },
              ],
            },
          },
        };
        const thirtyDaysAgo = new Date(adjustedNow);
        thirtyDaysAgo.setDate(adjustedNow.getDate() - 30);
        thirtyDaysAgo.setHours(11, 0, 0, 0);
        dateRange = { createdAt: { $gte: thirtyDaysAgo } };
        break;
      case "weekly":
        groupBy = {
          year: { $year: "$createdAt" },
          week: { $week: "$createdAt" },
        };
        const twelveWeeksAgo = new Date(adjustedNow);
        twelveWeeksAgo.setDate(adjustedNow.getDate() - 84);
        twelveWeeksAgo.setHours(11, 0, 0, 0);
        dateRange = { createdAt: { $gte: twelveWeeksAgo } };
        break;
      case "monthly":
        groupBy = {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" },
        };
        const oneYearAgo = new Date(adjustedNow);
        oneYearAgo.setFullYear(adjustedNow.getFullYear() - 1);
        oneYearAgo.setHours(11, 0, 0, 0);
        dateRange = { createdAt: { $gte: oneYearAgo } };
        break;
    }

    const chartData = await Order.aggregate([
      {
        $match: {
          ...dateRange,
          status: "completed",
        },
      },
      {
        $group: {
          _id: groupBy,
          totalSales: { $sum: "$total" },
          orderCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json(chartData);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
