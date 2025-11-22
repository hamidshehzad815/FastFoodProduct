import React, { useState, useEffect } from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Badge,
  Divider,
  Alert,
  IconButton,
  InputAdornment,
  Chip,
  Fab,
} from "@mui/material";
import {
  Add,
  Remove,
  ShoppingCart,
  Restaurant,
  Delete,
  Search,
  Clear,
  KeyboardArrowUp,
} from "@mui/icons-material";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";

const NewOrder = () => {
  const { user } = useAuth();
  const [menuItems, setMenuItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [customerInfo, setCustomerInfo] = useState({ name: "", phone: "" });
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [showCart, setShowCart] = useState(false);
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState("");
  const [orderType, setOrderType] = useState("table"); // 'table', 'takeaway', or 'delivery'
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [cashiers, setCashiers] = useState([]);
  const [selectedCashier, setSelectedCashier] = useState("");
  const cartRef = React.useRef(null);

  useEffect(() => {
    fetchMenuItems();
    fetchTables();
    if (user && user.role === "admin") {
      fetchCashiers();
    }

    // Add scroll listener for scroll-to-top button
    const handleScroll = () => {
      if (window.innerWidth < 900) {
        setShowScrollTop(window.pageYOffset > 300);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [user]);

  const fetchMenuItems = async () => {
    try {
      const response = await axios.get("/api/menu?available=true");
      setMenuItems(response.data);
    } catch (error) {
      console.error("Error fetching menu items:", error);
      setError("Failed to fetch menu items");
    }
  };

  const fetchTables = async () => {
    try {
      const response = await axios.get("/api/tables");
      // Only show available tables for new orders
      setTables(response.data.filter((table) => table.status === "available"));
    } catch (error) {
      console.error("Error fetching tables:", error);
    }
  };

  const fetchCashiers = async () => {
    try {
      const response = await axios.get("/api/auth/users?role=cashier");
      setCashiers(response.data);
    } catch (error) {
      console.error("Error fetching cashiers:", error);
    }
  };

  const addToCart = (menuItem) => {
    const existingItem = cart.find((item) => item.menuItem === menuItem._id);
    if (existingItem) {
      setCart(
        cart.map((item) =>
          item.menuItem === menuItem._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([
        ...cart,
        {
          menuItem: menuItem._id,
          name: menuItem.name,
          price: menuItem.price,
          quantity: 1,
        },
      ]);
    }
  };

  const removeFromCart = (menuItemId) => {
    const existingItem = cart.find((item) => item.menuItem === menuItemId);
    if (existingItem && existingItem.quantity > 1) {
      setCart(
        cart.map((item) =>
          item.menuItem === menuItemId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
      );
    } else {
      setCart(cart.filter((item) => item.menuItem !== menuItemId));
    }
  };

  const removeItemFromCart = (menuItemId) => {
    setCart(cart.filter((item) => item.menuItem !== menuItemId));
  };

  const calculateTotal = () => {
    const subtotal = cart.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    return { subtotal, total: subtotal };
  };

  const createOrder = async () => {
    if (cart.length === 0) {
      setError("Cart is empty");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const orderData = {
        items: cart.map((item) => ({
          menuItem: item.menuItem,
          quantity: item.quantity,
        })),
        paymentMethod,
        customerInfo: customerInfo.name ? customerInfo : undefined,
        tableId: selectedTable || undefined,
        orderType: orderType,
        cashierId: selectedCashier || undefined,
      };

      const response = await axios.post("/api/orders", orderData);

      setCart([]);
      setCustomerInfo({ name: "", phone: "" });
      setPaymentMethod("cash");
      setSelectedTable("");
      setOrderType("table");
      setSelectedCashier("");

      alert(`Order ${response.data.orderNumber} created successfully!`);
      fetchTables(); // Refresh table list
    } catch (error) {
      console.error("Error creating order:", error);
      setError(error.response?.data?.message || "Failed to create order");
    } finally {
      setLoading(false);
    }
  };

  const clearCart = () => {
    setCart([]);
  };

  const clearSearch = () => {
    setSearchTerm("");
    setCategoryFilter("");
  };

  const filteredMenuItems = menuItems.filter((item) => {
    const matchesSearch =
      !searchTerm ||
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.ingredients.some((ing) =>
        ing.toLowerCase().includes(searchTerm.toLowerCase())
      );

    const matchesCategory = !categoryFilter || item.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const { subtotal, total } = calculateTotal();
  const categories = [...new Set(menuItems.map((item) => item.category))];

  const toggleCart = () => {
    setShowCart(!showCart);

    // Scroll to cart on mobile devices
    if (!showCart && window.innerWidth < 900) {
      setTimeout(() => {
        cartRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" gutterBottom>
            New Order
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Create a new order by selecting items from the menu
          </Typography>
        </Box>
        <IconButton onClick={toggleCart} color="primary">
          <Badge badgeContent={cart.length} color="error">
            <ShoppingCart sx={{ fontSize: 32 }} />
          </Badge>
        </IconButton>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} md={showCart ? 8 : 12}>
          <Paper sx={{ p: 2, mb: 3 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Search menu items..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name, description, or ingredients"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search />
                      </InputAdornment>
                    ),
                    endAdornment: searchTerm && (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setSearchTerm("")}
                          size="small"
                        >
                          <Clear />
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth>
                  <InputLabel>Filter by Category</InputLabel>
                  <Select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    <MenuItem value="">All Categories</MenuItem>
                    {categories.map((category) => (
                      <MenuItem key={category} value={category}>
                        {category.charAt(0).toUpperCase() + category.slice(1)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={2}>
                <Button onClick={clearSearch} fullWidth>
                  Clear Filters
                </Button>
              </Grid>
            </Grid>

            {(searchTerm || categoryFilter) && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Showing {filteredMenuItems.length} items
                  {searchTerm && ` matching "${searchTerm}"`}
                  {categoryFilter && ` in ${categoryFilter}`}
                </Typography>
              </Box>
            )}
          </Paper>

          <Typography variant="h6" gutterBottom>
            Menu Items
          </Typography>

          {filteredMenuItems.length === 0 ? (
            <Paper sx={{ p: 4, textAlign: "center" }}>
              <Restaurant sx={{ fontSize: 48, color: "grey.400", mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No items found
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Try adjusting your search or filter criteria
              </Typography>
            </Paper>
          ) : (
            <Grid container spacing={2}>
              {filteredMenuItems.map((item) => (
                <Grid
                  item
                  xs={12}
                  sm={6}
                  md={showCart ? 6 : 4}
                  lg={showCart ? 4 : 3}
                  key={item._id}
                >
                  <Card
                    sx={{
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      transition: "transform 0.2s, box-shadow 0.2s",
                      "&:hover": {
                        transform: "translateY(-4px)",
                        boxShadow: 4,
                      },
                    }}
                  >
                    <CardContent
                      sx={{
                        flexGrow: 1,
                        p: 2,
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          mb: 1,
                        }}
                      >
                        <Typography
                          variant="h6"
                          sx={{
                            fontSize: "1rem",
                            fontWeight: "bold",
                            lineHeight: 1.3,
                            flex: 1,
                          }}
                        >
                          {item.name}
                        </Typography>
                        <Chip
                          label={item.category}
                          size="small"
                          sx={{ ml: 1 }}
                        />
                      </Box>

                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          fontSize: "0.85rem",
                          mb: 1.5,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          minHeight: "2.5em",
                        }}
                      >
                        {item.description}
                      </Typography>

                      <Typography
                        variant="h6"
                        color="primary"
                        sx={{
                          fontWeight: "bold",
                          fontSize: "1.2rem",
                          mb: 1,
                        }}
                      >
                        Rs {item.price.toFixed(2)}
                      </Typography>

                      <Divider sx={{ mb: 1 }} />

                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          fontSize: "0.7rem",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          display: "-webkit-box",
                          WebkitLineClamp: 1,
                          WebkitBoxOrient: "vertical",
                        }}
                      >
                        <strong>Ingredients:</strong>{" "}
                        {item.ingredients.join(", ")}
                      </Typography>
                    </CardContent>
                    <CardActions sx={{ p: 2, pt: 0, flexShrink: 0 }}>
                      <Button
                        size="small"
                        onClick={() => addToCart(item)}
                        fullWidth
                        variant="contained"
                        sx={{
                          py: 1,
                          fontWeight: "bold",
                          textTransform: "none",
                        }}
                      >
                        Add to Cart
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Grid>

        {/* Cart Section - Only show when showCart is true */}
        {showCart && (
          <Grid item xs={12} md={4} ref={cartRef}>
            <Paper sx={{ p: 2, position: "sticky", top: 20 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 2,
                }}
              >
                <Typography variant="h6">
                  Shopping Cart
                  {/* <Badge
                    badgeContent={cart.length}
                    color="primary"
                    sx={{ ml: 1 }}
                  /> */}
                </Typography>
                {cart.length > 0 && (
                  <Button size="small" onClick={clearCart} color="error">
                    Clear All
                  </Button>
                )}
              </Box>

              {cart.length === 0 ? (
                <Box sx={{ textAlign: "center", py: 4 }}>
                  <ShoppingCart
                    sx={{ fontSize: 48, color: "grey.400", mb: 1 }}
                  />
                  <Typography color="text.secondary">Cart is empty</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Add items from the menu
                  </Typography>
                </Box>
              ) : (
                <>
                  <Box sx={{ mb: 2, maxHeight: 300, overflowY: "auto" }}>
                    {cart.map((item) => (
                      <Paper
                        key={item.menuItem}
                        sx={{ p: 2, mb: 1, bgcolor: "grey.50" }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            mb: 1,
                          }}
                        >
                          <Typography
                            variant="body1"
                            sx={{ fontWeight: "bold" }}
                          >
                            {item.name}
                          </Typography>
                          <IconButton
                            size="small"
                            onClick={() => removeItemFromCart(item.menuItem)}
                            color="error"
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        </Box>
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <Typography variant="body2" color="text.secondary">
                            Rs {item.price.toFixed(2)} each
                          </Typography>
                          <Box sx={{ display: "flex", alignItems: "center" }}>
                            <IconButton
                              size="small"
                              onClick={() => removeFromCart(item.menuItem)}
                            >
                              <Remove fontSize="small" />
                            </IconButton>
                            <Typography sx={{ mx: 1, fontWeight: "bold" }}>
                              {item.quantity}
                            </Typography>
                            <IconButton
                              size="small"
                              onClick={() =>
                                addToCart({
                                  _id: item.menuItem,
                                  name: item.name,
                                  price: item.price,
                                })
                              }
                            >
                              <Add fontSize="small" />
                            </IconButton>
                          </Box>
                        </Box>
                        <Typography
                          variant="body2"
                          color="primary"
                          sx={{ fontWeight: "bold", mt: 1 }}
                        >
                          Subtotal: Rs {(item.price * item.quantity).toFixed(2)}
                        </Typography>
                      </Paper>
                    ))}
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Box>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mb: 1,
                      }}
                    >
                      <Typography>Subtotal:</Typography>
                      <Typography>Rs {subtotal.toFixed(2)}</Typography>
                    </Box>
                    {/* Remove tax display */}
                    <Divider sx={{ my: 1 }} />
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mb: 2,
                      }}
                    >
                      <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                        Total:
                      </Typography>
                      <Typography
                        variant="h6"
                        sx={{ fontWeight: "bold", color: "primary.main" }}
                      >
                        Rs {total.toFixed(2)}
                      </Typography>
                    </Box>

                    <Typography variant="subtitle2" gutterBottom sx={{ mt: 3 }}>
                      Order Type & Table Selection
                    </Typography>

                    {user?.role === "admin" && cashiers.length > 0 && (
                      <>
                        <FormControl fullWidth sx={{ mb: 2 }}>
                          <InputLabel>Select Cashier (Optional)</InputLabel>
                          <Select
                            value={selectedCashier}
                            onChange={(e) => setSelectedCashier(e.target.value)}
                            label="Select Cashier (Optional)"
                            size="small"
                          >
                            <MenuItem value="">Current User</MenuItem>
                            {cashiers.map((cashier) => (
                              <MenuItem key={cashier._id} value={cashier._id}>
                                {cashier.username}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </>
                    )}

                    <FormControl fullWidth sx={{ mb: 2 }}>
                      <InputLabel>Select Order Type or Table</InputLabel>
                      <Select
                        value={
                          orderType === "table"
                            ? selectedTable || ""
                            : orderType
                        }
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value === "takeaway" || value === "delivery") {
                            setOrderType(value);
                            setSelectedTable("");
                          } else {
                            setOrderType("table");
                            setSelectedTable(value);
                          }
                        }}
                        size="small"
                      >
                        <MenuItem value="takeaway">Walk-in / Takeaway</MenuItem>
                        <MenuItem value="delivery">Delivery</MenuItem>
                        <Divider />
                        {tables.map((table) => (
                          <MenuItem key={table._id} value={table._id}>
                            Table {table.tableNumber}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    <FormControl fullWidth sx={{ mb: 3 }}>
                      <InputLabel>Payment Method</InputLabel>
                      <Select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        size="small"
                      >
                        <MenuItem value="cash">Cash</MenuItem>
                        <MenuItem value="card">Credit/Debit Card</MenuItem>
                        <MenuItem value="digital">Digital Wallet</MenuItem>
                      </Select>
                    </FormControl>

                    <Button
                      onClick={createOrder}
                      variant="contained"
                      fullWidth
                      disabled={loading}
                      size="large"
                      sx={{ py: 1.5 }}
                    >
                      {loading
                        ? "Creating Order..."
                        : `Place Order - Rs ${total.toFixed(2)}`}
                    </Button>
                  </Box>
                </>
              )}
            </Paper>
          </Grid>
        )}
      </Grid>

      {/* Scroll to Top Button - Only on mobile */}
      {showScrollTop && (
        <Fab
          color="primary"
          size="small"
          onClick={scrollToTop}
          sx={{
            position: "fixed",
            bottom: 20,
            left: 20,
            zIndex: 1000,
            display: { xs: "flex", md: "none" },
          }}
        >
          <KeyboardArrowUp />
        </Fab>
      )}
    </Box>
  );
};

export default NewOrder;
