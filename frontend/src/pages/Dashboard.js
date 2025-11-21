import React, { useState, useEffect } from "react";
import {
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  Box,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  CardActions,
  Divider,
  TextField,
  InputAdornment,
} from "@mui/material";
import {
  TrendingUp,
  Receipt,
  Restaurant,
  People,
  Edit,
  Refresh,
  Add,
  Remove,
  Delete as DeleteIcon,
  Search as SearchIcon,
} from "@mui/icons-material";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";

const StatCard = ({ title, value, icon, color }) => (
  <Card>
    <CardContent>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Box>
          <Typography color="textSecondary" gutterBottom variant="body2">
            {title}
          </Typography>
          <Typography variant="h4" component="div">
            {value}
          </Typography>
        </Box>
        <Box sx={{ color: color }}>{icon}</Box>
      </Box>
    </CardContent>
  </Card>
);

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeUsers, setActiveUsers] = useState(0);
  const [editingOrder, setEditingOrder] = useState(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editCart, setEditCart] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [searchMenuItem, setSearchMenuItem] = useState("");
  const { user } = useAuth();

  const fetchDashboardData = async () => {
    try {
      if (!user) return; // wait until auth user is loaded
      const requests = [axios.get("/api/orders?limit=10&status=pending")];

      if (user.role === "admin") {
        requests.push(
          axios.get("/api/sales/summary?period=daily"),
          axios.get("/api/auth/active-users")
        );
      }

      const responses = await Promise.all(requests);

      setRecentOrders(responses[0].data.orders);

      if (user.role === "admin") {
        setStats(responses[1].data.summary);
        setActiveUsers(responses[2].data.count);
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchMenuItems();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const displayedOrders =
    user && user.role === "waiter"
      ? recentOrders.filter((o) => String(o.cashier?._id) === String(user._id))
      : recentOrders;

  const fetchMenuItems = async () => {
    try {
      const response = await axios.get("/api/menu?available=true");
      setMenuItems(response.data);
    } catch (error) {
      console.error("Error fetching menu items:", error);
      setMenuItems([]);
    }
  };

  const handleEditOrder = (order) => {
    if (order.status === "completed" || order.status === "cancelled") {
      alert("Cannot edit completed or cancelled orders");
      return;
    }

    // Check if this order belongs to the current user (only for cashiers)
    if (user.role === "cashier" && order.cashier?._id !== user._id) {
      alert("You can only edit your own orders");
      return;
    }

    // Waiters may only edit their own pending orders
    if (user.role === "waiter") {
      if (String(order.cashier?._id) !== String(user._id)) {
        alert("You can only edit orders assigned to you");
        return;
      }
      if (order.status !== "pending") {
        alert("You can only edit pending orders");
        return;
      }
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

      alert("Order updated successfully!");
      fetchDashboardData();
      handleCloseEditDialog();
    } catch (error) {
      console.error("Error updating order:", error);
      alert(error.response?.data?.message || "Failed to update order");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "warning";
      case "completed":
        return "success";
      case "cancelled":
        return "error";
      default:
        return "default";
    }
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

  const { subtotal: editSubtotal, total: editTotal } = calculateEditTotal();

  const filteredMenuItems = menuItems.filter(
    (item) =>
      !item.isDeal &&
      (searchMenuItem === "" ||
        item.name.toLowerCase().includes(searchMenuItem.toLowerCase()) ||
        item.description.toLowerCase().includes(searchMenuItem.toLowerCase()))
  );

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="400px"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom>
        Welcome back, {user?.username}!
      </Typography>
      <Typography
        variant="caption"
        color="text.secondary"
        display="block"
        sx={{ mb: 2 }}
      >
        Restaurant Day: 11:00 AM - 2:00 AM (Orders after midnight count as
        previous day)
      </Typography>

      {user.role === "admin" && stats && (
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Today's Sales"
              value={`Rs ${stats.totalSales?.toFixed(2) || "0.00"}`}
              icon={<TrendingUp />}
              color="green"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Total Orders"
              value={stats.totalOrders || 0}
              icon={<Receipt />}
              color="blue"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Avg Order Value"
              value={`Rs ${stats.averageOrderValue?.toFixed(2) || "0.00"}`}
              icon={<Restaurant />}
              color="orange"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Active Users"
              value={activeUsers}
              icon={<People />}
              color="purple"
            />
          </Grid>
        </Grid>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 2,
              }}
            >
              <Typography variant="h6" gutterBottom>
                {user.role === "cashier" ? "My Recent Orders" : "Recent Orders"}
              </Typography>
              <IconButton onClick={fetchDashboardData} size="small">
                <Refresh />
              </IconButton>
            </Box>

            {loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
              <>
                {/* Waiter/Cashier View - Table Format with Edit Option */}
                {user.role === "cashier" || user.role === "waiter" ? (
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Order #</TableCell>
                          <TableCell>Table</TableCell>
                          <TableCell>Customer</TableCell>
                          <TableCell>Items</TableCell>
                          <TableCell>Total</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Time</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {displayedOrders.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={8}>
                              <Typography color="text.secondary">
                                No recent orders to show
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ) : (
                          displayedOrders.map((order) => (
                            <TableRow key={order._id}>
                              <TableCell>
                                <Typography
                                  variant="body2"
                                  sx={{ fontWeight: "bold" }}
                                >
                                  #
                                  {order.orderNumber.split("-")[1] ||
                                    order.orderNumber.substring(
                                      order.orderNumber.length - 8
                                    )}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                {order.table && order.table.tableNumber ? (
                                  <Chip
                                    label={`Table ${order.table.tableNumber}`}
                                    size="small"
                                    color="primary"
                                  />
                                ) : (
                                  <Chip
                                    label="Takeaway"
                                    size="small"
                                    color="default"
                                  />
                                )}
                              </TableCell>
                              <TableCell>
                                {order.customerInfo?.name || "Walk-in"}
                              </TableCell>
                              <TableCell>{order.items.length} items</TableCell>
                              <TableCell>
                                <Typography
                                  variant="body1"
                                  sx={{ fontWeight: "bold" }}
                                >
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
                                <Typography variant="caption">
                                  {new Date(
                                    order.createdAt
                                  ).toLocaleTimeString()}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                {order.status !== "completed" &&
                                  order.status !== "cancelled" && (
                                    <IconButton
                                      onClick={() => handleEditOrder(order)}
                                      size="small"
                                      title="Edit Order"
                                      color="primary"
                                    >
                                      <Edit />
                                    </IconButton>
                                  )}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  /* Admin View - Card Format (Keep as is) */
                  <Grid container spacing={2}>
                    {recentOrders.map((order) => (
                      <Grid item xs={12} md={6} key={order._id}>
                        <Card>
                          <CardContent>
                            <Box
                              sx={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                mb: 1,
                              }}
                            >
                              <Typography variant="h6">
                                {order.orderNumber}
                              </Typography>
                              <Chip
                                label={order.status}
                                color={getStatusColor(order.status)}
                                size="small"
                              />
                            </Box>
                            <Typography variant="body2" color="text.secondary">
                              {order.items.length} items • Rs{" "}
                              {order.total.toFixed(2)}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {new Date(order.createdAt).toLocaleString()}
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </>
            )}
          </Paper>
        </Grid>

        {user.role === "admin" && (
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box>
                <Typography variant="body2" color="text.secondary">
                  • Create new order
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • View menu items
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Check order status
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Manage menu
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • View reports
                </Typography>
              </Box>
            </Paper>
          </Grid>
        )}
      </Grid>

      {/* Edit Order Dialog - For Both Waiters and Admin */}
      <Dialog
        open={showEditDialog}
        onClose={handleCloseEditDialog}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          Edit Order - {editingOrder?.orderNumber}
          {editingOrder?.table && (
            <Chip
              label={`Table ${editingOrder.table.tableNumber}`}
              size="small"
              color="primary"
              sx={{ ml: 2 }}
            />
          )}
        </DialogTitle>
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
              {menuItems.length === 0 ? (
                <Box sx={{ textAlign: "center", py: 4 }}>
                  <CircularProgress />
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 2 }}
                  >
                    Loading menu items...
                  </Typography>
                </Box>
              ) : (
                <Grid container spacing={2}>
                  {filteredMenuItems.map((item) => (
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
              )}
              {filteredMenuItems.length === 0 && menuItems.length > 0 && (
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
                              <DeleteIcon fontSize="small" />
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
                                <Remove fontSize="small" />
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
                                <Add fontSize="small" />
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
    </Box>
  );
};

export default Dashboard;
