import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardActions,
  Grid,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Chip,
  Divider,
  Paper,
  IconButton,
  InputAdornment,
} from "@mui/material";
import {
  Add,
  Edit,
  Delete,
  Remove,
  Search as SearchIcon,
} from "@mui/icons-material";
import axios from "axios";

const MenuManagement = () => {
  const [menuItems, setMenuItems] = useState([]);
  const [showDialog, setShowDialog] = useState(false);
  const [showDealDialog, setShowDealDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    ingredients: "",
    isAvailable: true,
  });
  const [dealFormData, setDealFormData] = useState({
    name: "",
    description: "",
    price: "",
    isAvailable: true,
    dealItems: [],
  });
  const [dealItemSearch, setDealItemSearch] = useState("");
  const [menuSearch, setMenuSearch] = useState("");
  const [categories, setCategories] = useState([]);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [newCategory, setNewCategory] = useState({ name: "", displayName: "" });

  useEffect(() => {
    fetchMenuItems();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await axios.get("/api/categories");
      setCategories(res.data);
    } catch (err) {
      console.error("Error fetching categories:", err);
    }
  };

  const fetchMenuItems = async () => {
    try {
      const response = await axios.get("/api/menu");
      setMenuItems(response.data);
    } catch (error) {
      console.error("Error fetching menu items:", error);
    }
  };

  const handleOpenDialog = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        name: item.name,
        description: item.description,
        price: item.price.toString(),
        category: item.category,
        ingredients: item.ingredients.join(", "),
        isAvailable: item.isAvailable,
      });
    } else {
      setEditingItem(null);
      setFormData({
        name: "",
        description: "",
        price: "",
        category: "",
        ingredients: "",
        isAvailable: true,
      });
    }
    setShowDialog(true);
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setEditingItem(null);
  };

  const handleFormChange = (e) => {
    const { name, value, checked } = e.target;
    setFormData({
      ...formData,
      [name]: name === "isAvailable" ? checked : value,
    });
  };

  const handleSubmit = async () => {
    try {
      const submitData = {
        ...formData,
        price: parseFloat(formData.price),
        ingredients: formData.ingredients
          .split(",")
          .map((ing) => ing.trim())
          .filter((ing) => ing),
      };

      if (editingItem) {
        await axios.put(`/api/menu/${editingItem._id}`, submitData);
      } else {
        await axios.post("/api/menu", submitData);
      }

      fetchMenuItems();
      handleCloseDialog();
    } catch (error) {
      console.error("Error saving menu item:", error);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this menu item?")) {
      try {
        await axios.delete(`/api/menu/${id}`);
        fetchMenuItems();
      } catch (error) {
        console.error("Error deleting menu item:", error);
      }
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      burger: "primary",
      pizza: "secondary",
      drink: "info",
      dessert: "warning",
      side: "success",
      combo: "error",
    };
    return colors[category] || "default";
  };

  const handleOpenDealDialog = () => {
    setDealFormData({
      name: "",
      description: "",
      price: "",
      isAvailable: true,
      dealItems: [],
    });
    setShowDealDialog(true);
  };

  const handleCloseDealDialog = () => {
    setShowDealDialog(false);
    setDealFormData({
      name: "",
      description: "",
      price: "",
      isAvailable: true,
      dealItems: [],
    });
    setDealItemSearch("");
  };

  const handleDealFormChange = (e) => {
    const { name, value, checked } = e.target;
    setDealFormData({
      ...dealFormData,
      [name]: name === "isAvailable" ? checked : value,
    });
  };

  const addItemToDeal = (menuItemId) => {
    const existingItem = dealFormData.dealItems.find(
      (item) => item.menuItem === menuItemId
    );
    if (existingItem) {
      setDealFormData({
        ...dealFormData,
        dealItems: dealFormData.dealItems.map((item) =>
          item.menuItem === menuItemId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ),
      });
    } else {
      const menuItem = menuItems.find((item) => item._id === menuItemId);
      setDealFormData({
        ...dealFormData,
        dealItems: [
          ...dealFormData.dealItems,
          {
            menuItem: menuItemId,
            name: menuItem.name,
            quantity: 1,
          },
        ],
      });
    }
  };

  const removeItemFromDeal = (menuItemId) => {
    setDealFormData({
      ...dealFormData,
      dealItems: dealFormData.dealItems.filter(
        (item) => item.menuItem !== menuItemId
      ),
    });
  };

  const updateDealItemQuantity = (menuItemId, quantity) => {
    if (quantity < 1) {
      removeItemFromDeal(menuItemId);
      return;
    }
    setDealFormData({
      ...dealFormData,
      dealItems: dealFormData.dealItems.map((item) =>
        item.menuItem === menuItemId ? { ...item, quantity } : item
      ),
    });
  };

  const handleDealSubmit = async () => {
    try {
      if (
        !dealFormData.name ||
        !dealFormData.description ||
        !dealFormData.price
      ) {
        alert("Please fill in all required fields");
        return;
      }

      if (dealFormData.dealItems.length === 0) {
        alert("Please add at least one item to the deal");
        return;
      }

      const submitData = {
        name: dealFormData.name,
        description: dealFormData.description,
        price: parseFloat(dealFormData.price),
        category: "deal",
        isDeal: true,
        dealItems: dealFormData.dealItems.map((item) => ({
          menuItem: item.menuItem,
          quantity: item.quantity,
        })),
        isAvailable: dealFormData.isAvailable,
        ingredients: [], // Deals don't have individual ingredients
      };

      console.log("Submitting deal:", submitData);

      await axios.post("/api/menu", submitData);
      alert("Deal created successfully!");
      fetchMenuItems();
      handleCloseDealDialog();
    } catch (error) {
      console.error("Error saving deal:", error);
      alert(error.response?.data?.message || "Failed to create deal");
    }
  };

  const handleCreateCategory = async () => {
    try {
      if (!newCategory.name || !newCategory.displayName)
        return alert("Please fill in both fields");
      await axios.post("/api/categories", newCategory);
      setNewCategory({ name: "", displayName: "" });
      fetchCategories();
    } catch (err) {
      console.error("Error creating category:", err);
      alert(err.response?.data?.message || "Failed to create category");
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    if (!window.confirm("Are you sure you want to delete this category?"))
      return;
    try {
      await axios.delete(`/api/categories/${categoryId}`);
      fetchCategories();
    } catch (err) {
      console.error("Error deleting category:", err);
      alert(err.response?.data?.message || "Failed to delete category");
    }
  };

  const filteredAvailableItems = menuItems
    .filter((item) => !item.isDeal)
    .filter(
      (item) =>
        dealItemSearch === "" ||
        item.name.toLowerCase().includes(dealItemSearch.toLowerCase()) ||
        item.category.toLowerCase().includes(dealItemSearch.toLowerCase())
    );

  const filteredMenuItems = menuItems.filter((item) =>
    menuSearch === ""
      ? true
      : item.name.toLowerCase().includes(menuSearch.toLowerCase()) ||
        item.description.toLowerCase().includes(menuSearch.toLowerCase()) ||
        item.category.toLowerCase().includes(menuSearch.toLowerCase())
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
            Menu Management
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {menuItems.length} menu items
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<Add />}
            onClick={handleOpenDealDialog}
            color="secondary"
          >
            Add Deal
          </Button>
          <Button
            variant="outlined"
            onClick={() => setShowCategoryDialog(true)}
          >
            Manage Categories
          </Button>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpenDialog()}
          >
            Add Menu Item
          </Button>
        </Box>
      </Box>

      <Paper sx={{ p: 2, mb: 3 }}>
        <TextField
          fullWidth
          placeholder="Search menu items by name, description, or category..."
          value={menuSearch}
          onChange={(e) => setMenuSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
        />
      </Paper>

      <Grid container spacing={3}>
        {filteredMenuItems.map((item) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={item._id}>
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
                  p: 2.5,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    mb: 1.5,
                  }}
                >
                  <Typography
                    variant="h6"
                    component="div"
                    sx={{
                      fontWeight: "bold",
                      fontSize: "1.1rem",
                      lineHeight: 1.3,
                      flex: 1,
                    }}
                  >
                    {item.name}
                  </Typography>
                  <Box
                    sx={{
                      display: "flex",
                      gap: 0.5,
                      flexDirection: "column",
                      alignItems: "flex-end",
                    }}
                  >
                    <Chip
                      label={item.category}
                      color={getCategoryColor(item.category)}
                      size="small"
                    />
                    <Chip
                      label={item.isAvailable ? "Available" : "Unavailable"}
                      color={item.isAvailable ? "success" : "error"}
                      size="small"
                    />
                  </Box>
                </Box>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    mb: 2,
                    lineHeight: 1.5,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    minHeight: "3em",
                  }}
                >
                  {item.description}
                </Typography>

                <Typography
                  variant="h5"
                  color="primary"
                  sx={{
                    fontWeight: "bold",
                    mb: 1.5,
                    fontSize: "1.5rem",
                    flexShrink: 0,
                  }}
                >
                  Rs {item.price.toFixed(2)}
                </Typography>

                <Divider sx={{ mb: 1.5 }} />

                <Typography
                  variant="body2"
                  sx={{
                    fontSize: "0.75rem",
                    color: "text.secondary",
                    lineHeight: 1.5,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    minHeight: "3em",
                  }}
                >
                  <strong>Ingredients:</strong> {item.ingredients.join(", ")}
                </Typography>
              </CardContent>

              <CardActions sx={{ p: 2, pt: 0, gap: 1, flexShrink: 0 }}>
                <Button
                  variant="outlined"
                  color="primary"
                  size="small"
                  startIcon={<Edit />}
                  onClick={() => handleOpenDialog(item)}
                  sx={{ flex: 1 }}
                >
                  Edit
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  size="small"
                  startIcon={<Delete />}
                  onClick={() => handleDelete(item._id)}
                  sx={{ flex: 1 }}
                >
                  Delete
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Add/Edit Menu Item Dialog */}
      <Dialog
        open={showDialog}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingItem ? "Edit Menu Item" : "Add Menu Item"}
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Name"
            name="name"
            value={formData.name}
            onChange={handleFormChange}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label="Description"
            name="description"
            value={formData.description}
            onChange={handleFormChange}
            margin="normal"
            multiline
            rows={3}
            required
          />
          <TextField
            fullWidth
            label="Price"
            name="price"
            type="number"
            value={formData.price}
            onChange={handleFormChange}
            margin="normal"
            required
          />
          <FormControl fullWidth sx={{ mt: 2 }} required>
            <InputLabel>Category</InputLabel>
            <Select
              name="category"
              value={formData.category}
              onChange={handleFormChange}
              label="Category"
            >
              {categories.map((c) => (
                <MenuItem key={c._id} value={c.name}>
                  {c.displayName}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Ingredients (comma separated)"
            name="ingredients"
            value={formData.ingredients}
            onChange={handleFormChange}
            margin="normal"
            placeholder="beef patty, lettuce, tomato"
          />
          <FormControlLabel
            control={
              <Switch
                name="isAvailable"
                checked={formData.isAvailable}
                onChange={handleFormChange}
              />
            }
            label="Available"
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">
            {editingItem ? "Update" : "Add"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add Deal Dialog */}
      <Dialog
        open={showDealDialog}
        onClose={handleCloseDealDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Create New Deal</DialogTitle>
        <DialogContent>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Deal Name"
                name="name"
                value={dealFormData.name}
                onChange={handleDealFormChange}
                margin="normal"
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={dealFormData.description}
                onChange={handleDealFormChange}
                margin="normal"
                multiline
                rows={2}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Deal Price"
                name="price"
                type="number"
                value={dealFormData.price}
                onChange={handleDealFormChange}
                margin="normal"
                required
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    name="isAvailable"
                    checked={dealFormData.isAvailable}
                    onChange={handleDealFormChange}
                  />
                }
                label="Available"
              />
            </Grid>

            <Grid item xs={12}>
              <Divider sx={{ my: 2 }} />
              <Typography variant="h6" gutterBottom>
                Select Items for Deal
              </Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 2, maxHeight: 400, overflow: "auto" }}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Typography variant="subtitle2">Available Items</Typography>
                  <TextField
                    size="small"
                    placeholder="Search items..."
                    value={dealItemSearch}
                    onChange={(e) => setDealItemSearch(e.target.value)}
                    sx={{ width: 200 }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon fontSize="small" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Box>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  {filteredAvailableItems.map((item) => (
                    <Paper
                      key={item._id}
                      sx={{
                        p: 1.5,
                        cursor: "pointer",
                        "&:hover": { bgcolor: "action.hover" },
                      }}
                      onClick={() => addItemToDeal(item._id)}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Box>
                          <Typography
                            variant="body2"
                            sx={{ fontWeight: "bold" }}
                          >
                            {item.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Rs {item.price.toFixed(2)}
                          </Typography>
                        </Box>
                        <Chip label={item.category} size="small" />
                      </Box>
                    </Paper>
                  ))}
                  {filteredAvailableItems.length === 0 && (
                    <Box sx={{ textAlign: "center", py: 4 }}>
                      <Typography color="text.secondary">
                        No items found matching "{dealItemSearch}"
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 2, minHeight: 400 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Deal Items ({dealFormData.dealItems.length})
                </Typography>
                {dealFormData.dealItems.length === 0 ? (
                  <Box sx={{ textAlign: "center", py: 4 }}>
                    <Typography color="text.secondary">
                      Click items from the left to add to deal
                    </Typography>
                  </Box>
                ) : (
                  <Box
                    sx={{ display: "flex", flexDirection: "column", gap: 1 }}
                  >
                    {dealFormData.dealItems.map((item) => (
                      <Paper
                        key={item.menuItem}
                        sx={{ p: 1.5, bgcolor: "primary.light" }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <Typography
                            variant="body2"
                            sx={{ fontWeight: "bold" }}
                          >
                            {item.name}
                          </Typography>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            <IconButton
                              size="small"
                              onClick={() =>
                                updateDealItemQuantity(
                                  item.menuItem,
                                  item.quantity - 1
                                )
                              }
                            >
                              <Remove fontSize="small" />
                            </IconButton>
                            <Typography
                              sx={{
                                minWidth: 20,
                                textAlign: "center",
                              }}
                            >
                              {item.quantity}
                            </Typography>
                            <IconButton
                              size="small"
                              onClick={() =>
                                updateDealItemQuantity(
                                  item.menuItem,
                                  item.quantity + 1
                                )
                              }
                            >
                              <Add fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => removeItemFromDeal(item.menuItem)}
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </Box>
                        </Box>
                      </Paper>
                    ))}
                  </Box>
                )}
              </Paper>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDealDialog}>Cancel</Button>
          <Button
            onClick={handleDealSubmit}
            variant="contained"
            disabled={dealFormData.dealItems.length === 0}
          >
            Create Deal
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={showCategoryDialog}
        onClose={() => setShowCategoryDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Manage Categories</DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
            <TextField
              label="Name (key)"
              value={newCategory.name}
              onChange={(e) =>
                setNewCategory({ ...newCategory, name: e.target.value })
              }
              fullWidth
            />
            <TextField
              label="Display Name"
              value={newCategory.displayName}
              onChange={(e) =>
                setNewCategory({ ...newCategory, displayName: e.target.value })
              }
              fullWidth
            />
            <Button variant="contained" onClick={handleCreateCategory}>
              Create
            </Button>
          </Box>
          <Box>
            {categories.map((c) => (
              <Paper
                key={c._id}
                sx={{
                  p: 1,
                  mb: 1,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Box>
                  <Typography sx={{ fontWeight: "bold" }}>
                    {c.displayName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {c.name}
                  </Typography>
                </Box>
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => handleDeleteCategory(c._id)}
                  title="Delete category"
                >
                  <Delete />
                </IconButton>
              </Paper>
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowCategoryDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default MenuManagement;
