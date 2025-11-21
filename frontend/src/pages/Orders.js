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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Badge,
} from "@mui/material";
import { Add, Remove, Print, Refresh } from "@mui/icons-material";
import axios from "axios";

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [showNewOrder, setShowNewOrder] = useState(false);
  const [customerInfo, setCustomerInfo] = useState({ name: "", phone: "" });
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchOrders();
    fetchMenuItems();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await axios.get("/api/orders");
      setOrders(response.data.orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
    }
  };

  const fetchMenuItems = async () => {
    try {
      const response = await axios.get("/api/menu?available=true");
      setMenuItems(response.data);
    } catch (error) {
      console.error("Error fetching menu items:", error);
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

  const calculateTotal = () => {
    const subtotal = cart.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const tax = subtotal * 0.08;
    return { subtotal, tax, total: subtotal + tax };
  };

  const createOrder = async () => {
    if (cart.length === 0) return;

    setLoading(true);
    try {
      const orderData = {
        items: cart.map((item) => ({
          menuItem: item.menuItem,
          quantity: item.quantity,
        })),
        paymentMethod,
        customerInfo: customerInfo.name ? customerInfo : undefined,
      };

      await axios.post("/api/orders", orderData);

      // Reset form
      setCart([]);
      setCustomerInfo({ name: "", phone: "" });
      setPaymentMethod("cash");
      setShowNewOrder(false);

      // Refresh orders
      fetchOrders();
    } catch (error) {
      console.error("Error creating order:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await axios.patch(`/api/orders/${orderId}/status`, { status });
      fetchOrders();
    } catch (error) {
      console.error("Error updating order status:", error);
    }
  };

  const printBill = (order) => {
    const printWindow = window.open("", "_blank");
    const billContent = `
      <html>
        <head>
          <title>Bill - ${order.orderNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .header { text-align: center; margin-bottom: 20px; }
            .order-details { margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border-bottom: 1px solid #ddd; padding: 8px; text-align: left; }
            .total { font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>FastFood Restaurant</h2>
            <p>Order: ${order.orderNumber}</p>
            <p>Date: ${new Date(order.createdAt).toLocaleString()}</p>
          </div>
          
          <div class="order-details">
            <p><strong>Cashier:</strong> ${order.cashier.username}</p>
            <p><strong>Payment:</strong> ${order.paymentMethod}</p>
            ${
              order.customerInfo?.name
                ? `<p><strong>Customer:</strong> ${order.customerInfo.name}</p>`
                : ""
            }
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${order.items
                .map(
                  (item) => `
                <tr>
                  <td>${item.menuItem.name}</td>
                  <td>${item.quantity}</td>
                  <td>$${item.price.toFixed(2)}</td>
                  <td>$${(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              `
                )
                .join("")}
              <tr>
                <td colspan="3" class="total">Subtotal:</td>
                <td class="total">$${order.subtotal.toFixed(2)}</td>
              </tr>
              <tr>
                <td colspan="3" class="total">Tax:</td>
                <td class="total">$${order.tax.toFixed(2)}</td>
              </tr>
              <tr>
                <td colspan="3" class="total">Total:</td>
                <td class="total">$${order.total.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          
          <div style="text-align: center; margin-top: 20px;">
            <p>Thank you for your business!</p>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(billContent);
    printWindow.document.close();
    printWindow.print();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "warning";
      case "preparing":
        return "info";
      case "ready":
        return "success";
      case "completed":
        return "default";
      case "cancelled":
        return "error";
      default:
        return "default";
    }
  };

  const { subtotal, tax, total } = calculateTotal();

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
        <Typography variant="h4">Orders</Typography>
        <Box>
          <IconButton onClick={fetchOrders}>
            <Refresh />
          </IconButton>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setShowNewOrder(true)}
          >
            New Order
          </Button>
        </Box>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Order Number</TableCell>
              <TableCell>Items</TableCell>
              <TableCell>Total</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Payment</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order._id}>
                <TableCell>{order.orderNumber}</TableCell>
                <TableCell>{order.items.length} items</TableCell>
                <TableCell>${order.total.toFixed(2)}</TableCell>
                <TableCell>
                  <Chip
                    label={order.status}
                    color={getStatusColor(order.status)}
                    size="small"
                  />
                </TableCell>
                <TableCell>{order.paymentMethod}</TableCell>
                <TableCell>
                  {new Date(order.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <IconButton onClick={() => printBill(order)}>
                    <Print />
                  </IconButton>
                  {order.status !== "completed" &&
                    order.status !== "cancelled" && (
                      <FormControl size="small" sx={{ ml: 1, minWidth: 100 }}>
                        <Select
                          value={order.status}
                          onChange={(e) =>
                            updateOrderStatus(order._id, e.target.value)
                          }
                        >
                          <MenuItem value="pending">Pending</MenuItem>
                          <MenuItem value="preparing">Preparing</MenuItem>
                          <MenuItem value="ready">Ready</MenuItem>
                          <MenuItem value="completed">Completed</MenuItem>
                          <MenuItem value="cancelled">Cancelled</MenuItem>
                        </Select>
                      </FormControl>
                    )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* New Order Dialog */}
      <Dialog
        open={showNewOrder}
        onClose={() => setShowNewOrder(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>Create New Order</DialogTitle>
        <DialogContent>
          <Grid container spacing={3}>
            <Grid item xs={12} md={8}>
              <Typography variant="h6" gutterBottom>
                Menu Items
              </Typography>
              <Grid container spacing={2}>
                {menuItems.map((item) => (
                  <Grid item xs={12} sm={6} md={4} key={item._id}>
                    <Card>
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          {item.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          gutterBottom
                        >
                          {item.description}
                        </Typography>
                        <Typography variant="h6" color="primary">
                          ${item.price.toFixed(2)}
                        </Typography>
                      </CardContent>
                      <CardActions>
                        <Button size="small" onClick={() => addToCart(item)}>
                          Add to Cart
                        </Button>
                      </CardActions>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Grid>

            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 2 }}>
                <Typography variant="h6" gutterBottom>
                  Cart
                  <Badge
                    badgeContent={cart.length}
                    color="primary"
                    sx={{ ml: 1 }}
                  />
                </Typography>

                {cart.map((item) => (
                  <Box
                    key={item.menuItem}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      mb: 1,
                    }}
                  >
                    <Box>
                      <Typography variant="body2">{item.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        ${item.price.toFixed(2)} each
                      </Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center" }}>
                      <IconButton
                        size="small"
                        onClick={() => removeFromCart(item.menuItem)}
                      >
                        <Remove />
                      </IconButton>
                      <Typography sx={{ mx: 1 }}>{item.quantity}</Typography>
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
                        <Add />
                      </IconButton>
                    </Box>
                  </Box>
                ))}

                {cart.length > 0 && (
                  <Box sx={{ mt: 2, pt: 2, borderTop: "1px solid #eee" }}>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mb: 1,
                      }}
                    >
                      <Typography>Subtotal:</Typography>
                      <Typography>${subtotal.toFixed(2)}</Typography>
                    </Box>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mb: 1,
                      }}
                    >
                      <Typography>Tax (8%):</Typography>
                      <Typography>${tax.toFixed(2)}</Typography>
                    </Box>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mb: 2,
                      }}
                    >
                      <Typography variant="h6">Total:</Typography>
                      <Typography variant="h6">${total.toFixed(2)}</Typography>
                    </Box>

                    <TextField
                      fullWidth
                      label="Customer Name (Optional)"
                      value={customerInfo.name}
                      onChange={(e) =>
                        setCustomerInfo({
                          ...customerInfo,
                          name: e.target.value,
                        })
                      }
                      sx={{ mb: 2 }}
                    />

                    <TextField
                      fullWidth
                      label="Phone (Optional)"
                      value={customerInfo.phone}
                      onChange={(e) =>
                        setCustomerInfo({
                          ...customerInfo,
                          phone: e.target.value,
                        })
                      }
                      sx={{ mb: 2 }}
                    />

                    <FormControl fullWidth>
                      <InputLabel>Payment Method</InputLabel>
                      <Select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      >
                        <MenuItem value="cash">Cash</MenuItem>
                        <MenuItem value="card">Card</MenuItem>
                        <MenuItem value="digital">Digital</MenuItem>
                      </Select>
                    </FormControl>
                  </Box>
                )}
              </Paper>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowNewOrder(false)}>Cancel</Button>
          <Button
            onClick={createOrder}
            variant="contained"
            disabled={cart.length === 0 || loading}
          >
            {loading ? "Creating..." : "Create Order"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Orders;
