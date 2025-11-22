const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const os = require("os");
const bonjour = require("bonjour")();
const connectDB = require("./config/database");

// Load environment variables
dotenv.config();

// Function to get network IP address
const getNetworkIP = () => {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "localhost";
};

const app = express();

// Connect to database
connectDB();

// CORS configuration - allow all origins for mobile access
app.use(
  cors({
    origin: "*",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/", (req, res) => {
  res.json({ message: "Amir Food Point API is running", status: "OK" });
});

// Test endpoint
app.get("/api/test", (req, res) => {
  res.json({ message: "Backend is connected!", timestamp: new Date() });
});

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/menu", require("./routes/menu"));
app.use("/api/categories", require("./routes/category"));
app.use("/api/orders", require("./routes/order"));
app.use("/api/sales", require("./routes/sales"));
app.use("/api/tables", require("./routes/table"));
app.use("/api/notifications", require("./routes/notifications"));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Error handling middleware
app.use((err, req, res, next) => {
  res.status(500).json({ message: "Server error" });
});

const PORT = process.env.PORT || 3500;

app.listen(PORT, "0.0.0.0", () => {
  const currentIP = getNetworkIP();

  bonjour.publish({
    name: "AmirFoodPoint",
    type: "http",
    port: 3000,
    host: currentIP,
    txt: {
      backend: `http://${currentIP}:${PORT}`,
      app: "restaurant",
    },
  });

  console.log("\n" + "=".repeat(70));
  console.log("🍔  AMIR FOOD POINT - SERVER RUNNING");
  console.log("=".repeat(70));
  console.log("\n💻  LOCAL ACCESS:");
  console.log(`    Frontend: http://localhost:3000`);
  console.log(`    Backend:  http://localhost:${PORT}`);
  console.log("\n📱  NETWORK ACCESS (iPad/Mobile):");
  console.log(`    Frontend: http://${currentIP}:3000`);
  console.log(`    Backend:  http://${currentIP}:${PORT}`);
  console.log("\n📋  INSTRUCTIONS:");
  console.log("    1. Connect devices to same WiFi network");
  console.log("    2. Use network URL above on iPad/Mobile");
  console.log("    3. Login with: admin / admin123");
  console.log("\n" + "=".repeat(70) + "\n");
});

process.on("SIGINT", () => {
  bonjour.unpublishAll();
  bonjour.destroy();
  process.exit();
});
