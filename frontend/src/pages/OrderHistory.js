import React, { useState, useEffect } from "react";
import {
  Box,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Collapse,
  FormControl,
  Select,
  MenuItem,
  TextField,
  Grid,
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Card,
  CardContent,
  CardActions,
  Divider,
  InputAdornment,
} from "@mui/material";
import {
  Print,
  Refresh,
  Edit,
  Search as SearchIcon,
  Add,
  Remove,
  Delete,
  ExpandMore,
  ExpandLess,
} from "@mui/icons-material";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState(() => {
    // Set default to today's date
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [userFilter, setUserFilter] = useState("");
  const [editingOrder, setEditingOrder] = useState(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editCart, setEditCart] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [searchMenuItem, setSearchMenuItem] = useState("");
  const [expandedRows, setExpandedRows] = useState({});
  const { user } = useAuth();

  useEffect(() => {
    fetchOrders();
    fetchMenuItems();
  }, []);

  // note: action-specific helpers below control edit/complete permissions

  const canEditAction = (order) => {
    if (!user) return false;
    // Admins and cashiers can edit non-completed/non-cancelled orders
    if (["admin", "cashier"].includes(user.role)) {
      return order.status !== "completed" && order.status !== "cancelled";
    }
    // Waiters can only edit pending orders they own
    if (user.role === "waiter") {
      return (
        order.status === "pending" &&
        String(order.cashier?._id) === String(user._id)
      );
    }
    return false;
  };

  const canCompleteAction = (order) => {
    if (!user) return false;
    // Only admin and cashier can mark complete from the table
    return (
      ["admin", "cashier"].includes(user.role) &&
      order.status !== "completed" &&
      order.status !== "cancelled"
    );
  };

  const fetchOrders = async () => {
    try {
      const response = await axios.get("/api/orders");
      // Show all orders for admin (including pending)
      setOrders(response.data.orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      setError("Failed to fetch orders");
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

  const toggleRow = (orderId) => {
    setExpandedRows((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await axios.patch(`/api/orders/${orderId}/status`, { status });
      fetchOrders();
    } catch (error) {
      console.error("Error updating order status:", error);
      setError(
        error.response?.data?.message || "Failed to update order status"
      );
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
            <h2>Amir Food Point</h2>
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
                  <td>Rs ${item.price.toFixed(2)}</td>
                  <td>Rs ${(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              `
                )
                .join("")}
              <tr>
                <td colspan="3" class="total">Total:</td>
                <td class="total">Rs ${order.total.toFixed(2)}</td>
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

  const printChefOrder = (order) => {
    const printWindow = window.open("", "_blank");
    const chefContent = `
      <html>
        <head>
          <title>Chef Order - ${order.orderNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px; }
            .order-number { font-size: 2em; font-weight: bold; margin: 10px 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th, td { border-bottom: 1px solid #ddd; padding: 12px 8px; text-align: left; font-size: 1.1em; }
            th { background-color: #f5f5f5; }
            .item-name { font-weight: bold; }
            .quantity { font-size: 1.3em; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>CHEF ORDER</h2>
            <div class="order-number">Order #${
              order.orderNumber.split("-")[1] ||
              order.orderNumber.substring(order.orderNumber.length - 8)
            }</div>
            <p>${new Date(order.createdAt).toLocaleTimeString()}</p>
            ${
              order.table && order.table.tableNumber
                ? `<p><strong>Table ${order.table.tableNumber}</strong></p>`
                : "<p>TAKEAWAY</p>"
            }
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th style="text-align: center; width: 80px;">Qty</th>
              </tr>
            </thead>
            <tbody>
              ${order.items
                .map(
                  (item) => `
                <tr>
                  <td class="item-name">${item.menuItem.name}</td>
                  <td class="quantity" style="text-align: center;">${item.quantity}</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </body>
      </html>
    `;

    printWindow.document.write(chefContent);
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

  const filteredOrders = orders.filter((order) => {
    const matchesStatus = !statusFilter || order.status === statusFilter;
    const matchesSearch =
      !searchTerm ||
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerInfo?.name
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase());

    const matchesDate =
      !dateFilter ||
      new Date(order.createdAt).toLocaleDateString() ===
        new Date(dateFilter).toLocaleDateString();

    const matchesUser = !userFilter || order.cashier?._id === userFilter;

    return matchesStatus && matchesSearch && matchesDate && matchesUser;
  });

  // Get unique users from orders
  const uniqueUsers = [
    ...new Map(
      orders
        .map((order) =>
          order.cashier ? [order.cashier._id, order.cashier] : null
        )
        .filter(Boolean)
    ).values(),
  ];

  const handleEditOrder = (order) => {
    if (order.status === "completed" || order.status === "cancelled") {
      alert("Cannot edit completed or cancelled orders");
      return;
    }

    setEditingOrder(order);
    setEditCart(
      order.items.map((item) => ({
        menuItem: item.menuItem._id,
        name: item.menuItem.name,
        price: item.price,
        quantity: item.quantity,
      }))
    );
    setShowEditDialog(true);
  };

  const handleCloseEditDialog = () => {
    setShowEditDialog(false);
    setEditingOrder(null);
    setEditCart([]);
  };

  const addItemToEditCart = (menuItem) => {
    const existingItem = editCart.find(
      (item) => item.menuItem === menuItem._id
    );
    if (existingItem) {
      setEditCart(
        editCart.map((item) =>
          item.menuItem === menuItem._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setEditCart([
        ...editCart,
        {
          menuItem: menuItem._id,
          name: menuItem.name,
          price: menuItem.price,
          quantity: 1,
        },
      ]);
    }
  };

  const removeItemFromEditCart = (menuItemId) => {
    const existingItem = editCart.find((item) => item.menuItem === menuItemId);
    if (existingItem && existingItem.quantity > 1) {
      setEditCart(
        editCart.map((item) =>
          item.menuItem === menuItemId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
      );
    } else {
      setEditCart(editCart.filter((item) => item.menuItem !== menuItemId));
    }
  };

  const deleteItemFromEditCart = (menuItemId) => {
    setEditCart(editCart.filter((item) => item.menuItem !== menuItemId));
  };

  const calculateEditTotal = () => {
    const subtotal = editCart.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    return { subtotal, total: subtotal };
  };

  const handleUpdateOrder = async () => {
    if (editCart.length === 0) {
      alert("Order must have at least one item");
      return;
    }

    try {
      const updateData = {
        items: editCart.map((item) => ({
          menuItem: item.menuItem,
          quantity: item.quantity,
        })),
      };

      await axios.put(`/api/orders/${editingOrder._id}/items`, updateData);

      fetchOrders();
      handleCloseEditDialog();
    } catch (error) {
      console.error("Error updating order:", error);
      setError(error.response?.data?.message || "Failed to update order");
    }
  };

  const { subtotal: editSubtotal, total: editTotal } = calculateEditTotal();

  const filteredEditMenuItems = menuItems.filter(
    (item) =>
      !item.isDeal &&
      (searchMenuItem === "" ||
        item.name.toLowerCase().includes(searchMenuItem.toLowerCase()) ||
        item.description.toLowerCase().includes(searchMenuItem.toLowerCase()))
  );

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
            Order History
          </Typography>
          <Typography variant="body1" color="text.secondary">
            View and manage all orders
          </Typography>
          {/* <Typography variant="caption" color="text.secondary">
            Restaurant Day: 11:00 AM - 2:00 AM (Orders after midnight count as
            previous day)
          </Typography> */}
        </Box>
        <IconButton onClick={fetchOrders}>
          <Refresh />
        </IconButton>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              label="Search orders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Order number or customer name"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                displayEmpty
              >
                <MenuItem value="">All Status</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                {/* <MenuItem value="preparing">Preparing</MenuItem> */}
                {/* <MenuItem value="ready">Ready</MenuItem> */}
                <MenuItem value="completed">Completed</MenuItem>
                {/* <MenuItem value="cancelled">Cancelled</MenuItem> */}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <Select
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                displayEmpty
              >
                <MenuItem value="">All Waiters</MenuItem>
                {uniqueUsers.map((user) => (
                  <MenuItem key={user._id} value={user._id}>
                    {user.username} ({user.role})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              type="date"
              label="Filter by Date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              InputLabelProps={{
                shrink: true,
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <Button
              fullWidth
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("");
                setDateFilter(new Date().toISOString().split("T")[0]); // Reset to today
                setUserFilter("");
              }}
            >
              Clear Filters
            </Button>
          </Grid>
        </Grid>
        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" color="text.secondary">
            {filteredOrders.length} orders found
            {dateFilter && ` for ${new Date(dateFilter).toLocaleDateString()}`}
          </Typography>
        </Box>
      </Paper>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell />
              <TableCell>Order Number</TableCell>
              <TableCell>Table</TableCell>
              <TableCell>Waiter</TableCell>
              {/* <TableCell>Customer</TableCell> */}
              <TableCell>Items</TableCell>
              <TableCell>Total</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Payment</TableCell>
              <TableCell>Date & Time</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredOrders.map((order) => (
              <React.Fragment key={order._id}>
                <TableRow>
                  <TableCell>
                    <IconButton
                      size="small"
                      onClick={() => toggleRow(order._id)}
                    >
                      {expandedRows[order._id] ? (
                        <ExpandLess />
                      ) : (
                        <ExpandMore />
                      )}
                    </IconButton>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: "bold" }}>
                      #
                      {order.orderNumber.split("-")[1] ||
                        order.orderNumber.substring(
                          order.orderNumber.length - 8
                        )}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      display="block"
                    >
                      {new Date(order.createdAt).toLocaleDateString()}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {order.table && order.table.tableNumber ? (
                      <Chip
                        label={`Table ${order.table.tableNumber}`}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                    ) : (
                      <Chip
                        label="Takeaway"
                        size="small"
                        color="default"
                        variant="outlined"
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography
                        variant="body2"
                        sx={{ fontWeight: "bold", color: "primary.main" }}
                      >
                        {order.cashier?.username || "Unknown"}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>{order.items.length} items</TableCell>
                  <TableCell>
                    <Typography variant="body1" sx={{ fontWeight: "bold" }}>
                      Rs {order.total.toFixed(2)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={order.status}
                      color={getStatusColor(order.status)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={order.paymentMethod}
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(order.createdAt).toLocaleTimeString()}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                      <IconButton
                        onClick={() => printBill(order)}
                        size="small"
                        title="Print Bill"
                      >
                        <Print />
                      </IconButton>
                      <IconButton
                        onClick={() => printChefOrder(order)}
                        size="small"
                        title="Print Kitchen"
                      >
                        <Delete />
                      </IconButton>
                    </Box>
                    {canEditAction(order) && (
                      <IconButton
                        onClick={() => handleEditOrder(order)}
                        size="small"
                        title="Edit Order"
                        color="primary"
                        sx={{ ml: 1 }}
                      >
                        <Edit />
                      </IconButton>
                    )}
                    {canCompleteAction(order) && (
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        onClick={() =>
                          updateOrderStatus(order._id, "completed")
                        }
                        sx={{ ml: 1 }}
                      >
                        Complete
                      </Button>
                    )}
                  </TableCell>
                </TableRow>

                <TableRow>
                  <TableCell
                    style={{ paddingBottom: 0, paddingTop: 0 }}
                    colSpan={10}
                  >
                    <Collapse
                      in={!!expandedRows[order._id]}
                      timeout="auto"
                      unmountOnExit
                    >
                      <Box sx={{ margin: 2 }}>
                        <Typography variant="subtitle2" gutterBottom>
                          Items
                        </Typography>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell>Item</TableCell>
                              <TableCell>Qty</TableCell>
                              <TableCell>Price</TableCell>
                              <TableCell>Total</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {order.items.map((it) => (
                              <TableRow key={it._id || it.menuItem._id}>
                                <TableCell>
                                  {it.menuItem?.name || it.name}
                                </TableCell>
                                <TableCell>{it.quantity}</TableCell>
                                <TableCell>Rs {it.price.toFixed(2)}</TableCell>
                                <TableCell>
                                  Rs {(it.price * it.quantity).toFixed(2)}
                                </TableCell>
                              </TableRow>
                            ))}
                            <TableRow>
                              <TableCell colSpan={3} align="right">
                                <strong>Total</strong>
                              </TableCell>
                              <TableCell>
                                <strong>Rs {order.total.toFixed(2)}</strong>
                              </TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </Box>
                    </Collapse>
                  </TableCell>
                </TableRow>
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Edit Order Dialog */}
      <Dialog
        open={showEditDialog}
        onClose={handleCloseEditDialog}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>Edit Order - {editingOrder?.orderNumber}</DialogTitle>
        <DialogContent>
          <Grid container spacing={3}>
            <Grid item xs={12} md={7}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 2,
                }}
              >
                <Typography variant="h6">Add Items</Typography>
                <TextField
                  size="small"
                  placeholder="Search items..."
                  value={searchMenuItem}
                  onChange={(e) => setSearchMenuItem(e.target.value)}
                  sx={{ width: 250 }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
              </Box>
              <Grid container spacing={2}>
                {filteredEditMenuItems.map((item) => (
                  <Grid item xs={12} sm={6} md={4} key={item._id}>
                    <Card
                      sx={{
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      <CardContent sx={{ flexGrow: 1, p: 2 }}>
                        <Typography
                          variant="subtitle2"
                          gutterBottom
                          sx={{
                            fontWeight: "bold",
                            minHeight: "2.5em",
                            lineHeight: 1.2,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                          }}
                        >
                          {item.name}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          display="block"
                          sx={{
                            minHeight: "3em",
                            lineHeight: 1.3,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            mb: 1,
                          }}
                        >
                          {item.description}
                        </Typography>
                        <Typography
                          variant="h6"
                          color="primary"
                          sx={{ fontWeight: "bold" }}
                        >
                          Rs {item.price.toFixed(2)}
                        </Typography>
                      </CardContent>
                      <CardActions sx={{ p: 1, pt: 0 }}>
                        <Button
                          size="small"
                          onClick={() => addItemToEditCart(item)}
                          fullWidth
                          variant="outlined"
                        >
                          Add
                        </Button>
                      </CardActions>
                    </Card>
                  </Grid>
                ))}
              </Grid>
              {filteredEditMenuItems.length === 0 && menuItems.length > 0 && (
                <Box sx={{ textAlign: "center", py: 4 }}>
                  <Typography variant="body2" color="text.secondary">
                    No items found matching "{searchMenuItem}"
                  </Typography>
                </Box>
              )}
            </Grid>

            <Grid item xs={12} md={5}>
              <Paper sx={{ p: 2 }}>
                <Typography variant="h6" gutterBottom>
                  Order Items ({editCart.length})
                </Typography>

                {editCart.length === 0 ? (
                  <Box sx={{ textAlign: "center", py: 4 }}>
                    <Typography color="text.secondary">
                      No items in order
                    </Typography>
                  </Box>
                ) : (
                  <>
                    <Box sx={{ maxHeight: 300, overflow: "auto", mb: 2 }}>
                      {editCart.map((item) => (
                        <Paper
                          key={item.menuItem}
                          sx={{
                            p: 1.5,
                            mb: 1,
                            bgcolor: "grey.50",
                          }}
                        >
                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              mb: 1,
                            }}
                          >
                            <Typography
                              variant="body2"
                              sx={{ fontWeight: "bold" }}
                            >
                              {item.name}
                            </Typography>
                            <IconButton
                              size="small"
                              onClick={() =>
                                deleteItemFromEditCart(item.menuItem)
                              }
                              color="error"
                            >
                              <Delete />
                            </IconButton>
                          </Box>
                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              Rs {item.price.toFixed(2)} each
                            </Typography>
                            <Box sx={{ display: "flex", alignItems: "center" }}>
                              <IconButton
                                size="small"
                                onClick={() =>
                                  removeItemFromEditCart(item.menuItem)
                                }
                              >
                                <Remove />
                              </IconButton>
                              <Typography sx={{ mx: 1 }}>
                                {item.quantity}
                              </Typography>
                              <IconButton
                                size="small"
                                onClick={() =>
                                  addItemToEditCart({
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
                          <Typography
                            variant="body2"
                            color="primary"
                            sx={{ fontWeight: "bold", mt: 1 }}
                          >
                            Total: Rs {(item.price * item.quantity).toFixed(2)}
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
                        <Typography>Rs {editSubtotal.toFixed(2)}</Typography>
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
                        <Typography variant="h6">Total:</Typography>
                        <Typography variant="h6" color="primary">
                          Rs {editTotal.toFixed(2)}
                        </Typography>
                      </Box>
                    </Box>
                  </>
                )}
              </Paper>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseEditDialog}>Cancel</Button>
          <Button
            onClick={handleUpdateOrder}
            variant="contained"
            disabled={editCart.length === 0}
          >
            Update Order
          </Button>
        </DialogActions>
      </Dialog>

      {filteredOrders.length === 0 && (
        <Box sx={{ textAlign: "center", py: 4 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No orders found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {searchTerm || statusFilter
              ? "Try adjusting your filters"
              : "No orders have been placed yet"}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default OrderHistory;
