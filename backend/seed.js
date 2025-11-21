const mongoose = require("mongoose");
const dotenv = require("dotenv");
const User = require("./models/User");
const MenuItem = require("./models/MenuItem");
const Table = require("./models/Table");
const Category = require("./models/Category");

dotenv.config();

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB Connected...");
  } catch (error) {
    console.error("MongoDB Connection Error:", error);
    process.exit(1);
  }
};

const seedData = async () => {
  try {
    // Clear existing data
    await User.deleteMany({});
    await MenuItem.deleteMany({});
    await Table.deleteMany({});
    await Category.deleteMany({});

    console.log("Existing data cleared...");

    // Create default categories
    const categories = [
      { name: "burger", displayName: "Burger", sortOrder: 1 },
      { name: "pizza", displayName: "Pizza", sortOrder: 2 },
      { name: "drink", displayName: "Drink", sortOrder: 3 },
      { name: "dessert", displayName: "Dessert", sortOrder: 4 },
      { name: "side", displayName: "Side", sortOrder: 5 },
      { name: "combo", displayName: "Combo", sortOrder: 6 },
      { name: "deal", displayName: "Deal", sortOrder: 7 },
    ];
    await Category.insertMany(categories);
    console.log(`${categories.length} categories created`);

    // Create admin user
    const adminUser = new User({
      username: "admin",
      password: "admin123",
      role: "admin",
    });
    await adminUser.save();
    console.log("Admin user created: admin / admin123");

    // Create sample waiter user
    const waiter1 = new User({
      username: "waiter1",
      password: "waiter123",
      role: "waiter",
    });
    await waiter1.save();
    console.log("Waiter created: waiter1 / waiter123");

    // Create sample cashier user
    const cashier1 = new User({
      username: "cashier1",
      password: "cashier123",
      role: "cashier",
    });
    await cashier1.save();
    console.log("Cashier created: cashier1 / cashier123");

    // Create sample menu items
    const menuItems = [
      {
        name: "Zinger Burger",
        description: "Crispy fried chicken with spicy mayo sauce",
        price: 350,
        category: "burger",
        ingredients: ["chicken fillet", "lettuce", "spicy mayo", "bun"],
        isAvailable: true,
      },
      {
        name: "Beef Burger",
        description: "Juicy beef patty with cheese and fresh vegetables",
        price: 400,
        category: "burger",
        ingredients: [
          "beef patty",
          "cheese",
          "lettuce",
          "tomato",
          "onion",
          "bun",
        ],
        isAvailable: true,
      },
      {
        name: "Chicken Tikka Pizza",
        description: "Traditional pizza with chicken tikka topping",
        price: 899,
        category: "pizza",
        ingredients: [
          "pizza dough",
          "tomato sauce",
          "mozzarella",
          "chicken tikka",
          "onions",
        ],
        isAvailable: true,
      },
      {
        name: "Pepperoni Pizza",
        description: "Classic pepperoni with extra cheese",
        price: 799,
        category: "pizza",
        ingredients: ["pizza dough", "tomato sauce", "mozzarella", "pepperoni"],
        isAvailable: true,
      },
      {
        name: "Coca Cola",
        description: "Refreshing cola drink",
        price: 80,
        category: "drink",
        ingredients: ["cola syrup", "carbonated water"],
        isAvailable: true,
      },
      {
        name: "Fresh Juice",
        description: "Freshly squeezed seasonal juice",
        price: 150,
        category: "drink",
        ingredients: ["fresh fruits", "water", "sugar"],
        isAvailable: true,
      },
      {
        name: "Chocolate Lava Cake",
        description: "Warm chocolate cake with molten center",
        price: 299,
        category: "dessert",
        ingredients: ["chocolate", "flour", "eggs", "butter", "sugar"],
        isAvailable: true,
      },
      {
        name: "Ice Cream Sundae",
        description: "Vanilla ice cream with chocolate sauce",
        price: 199,
        category: "dessert",
        ingredients: ["ice cream", "chocolate sauce", "nuts", "cherry"],
        isAvailable: true,
      },
      {
        name: "French Fries",
        description: "Crispy golden french fries",
        price: 150,
        category: "side",
        ingredients: ["potatoes", "oil", "salt"],
        isAvailable: true,
      },
      {
        name: "Chicken Wings",
        description: "Spicy buffalo chicken wings",
        price: 399,
        category: "side",
        ingredients: ["chicken wings", "buffalo sauce", "spices"],
        isAvailable: true,
      },
      {
        name: "Family Meal",
        description: "2 Large Pizzas + 1.5L Drink",
        price: 1499,
        category: "combo",
        ingredients: ["pizza", "drink"],
        isAvailable: true,
      },
    ];

    await MenuItem.insertMany(menuItems);
    console.log(`${menuItems.length} menu items created`);

    // Create sample tables
    const tables = [];
    for (let i = 1; i <= 10; i++) {
      tables.push({
        tableNumber: i,
        seats: i <= 4 ? 4 : 6,
        status: "available",
      });
    }
    await Table.insertMany(tables);
    console.log(`${tables.length} tables created`);

    console.log("\n✅ Database seeded successfully!");
    console.log("\n📝 Login Credentials:");
    console.log("   Admin: admin / admin123");
    console.log("   Waiter: waiter1 / waiter123");

    process.exit(0);
  } catch (error) {
    console.error("Error seeding data:", error);
    process.exit(1);
  }
};

const init = async () => {
  await connectDB();
  await seedData();
};

init();
