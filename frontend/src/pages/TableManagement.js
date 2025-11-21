import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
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
  IconButton,
  Alert,
} from "@mui/material";
import {
  Add,
  Edit,
  Delete,
  Refresh,
  TableRestaurant,
} from "@mui/icons-material";
import axios from "axios";

const TableManagement = () => {
  const [tables, setTables] = useState([]);
  const [showDialog, setShowDialog] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formData, setFormData] = useState({
    tableNumber: "",
    status: "available",
  });

  useEffect(() => {
    fetchTables();
  }, []);

  const fetchTables = async () => {
    try {
      const response = await axios.get("/api/tables");
      setTables(response.data);
    } catch (error) {
      console.error("Error fetching tables:", error);
      setError("Failed to fetch tables");
    }
  };

  const handleOpenDialog = (table = null) => {
    if (table) {
      setEditingTable(table);
      setFormData({
        tableNumber: table.tableNumber,
        status: table.status,
      });
    } else {
      setEditingTable(null);
      setFormData({
        tableNumber: "",
        status: "available",
      });
    }
    setShowDialog(true);
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setEditingTable(null);
    setError("");
  };

  const handleFormChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async () => {
    if (!formData.tableNumber) {
      setError("Table number is required");
      return;
    }

    try {
      if (editingTable) {
        await axios.put(`/api/tables/${editingTable._id}`, formData);
        setSuccess("Table updated successfully");
      } else {
        await axios.post("/api/tables", formData);
        setSuccess("Table created successfully");
      }

      fetchTables();
      handleCloseDialog();
      setTimeout(() => setSuccess(""), 3000);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to save table");
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this table?")) {
      try {
        await axios.delete(`/api/tables/${id}`);
        setSuccess("Table deleted successfully");
        fetchTables();
        setTimeout(() => setSuccess(""), 3000);
      } catch (error) {
        setError(error.response?.data?.message || "Failed to delete table");
      }
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "available":
        return "success";
      case "occupied":
        return "error";
      case "reserved":
        return "warning";
      case "maintenance":
        return "default";
      default:
        return "default";
    }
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
            Table Management
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage restaurant tables and seating
          </Typography>
        </Box>
        <Box>
          <IconButton onClick={fetchTables} sx={{ mr: 1 }}>
            <Refresh />
          </IconButton>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpenDialog()}
          >
            Add Table
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess("")}>
          {success}
        </Alert>
      )}

      <Grid container spacing={3}>
        {tables.map((table) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={table._id}>
            <Card>
              <CardContent>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    mb: 2,
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <TableRestaurant
                      sx={{ fontSize: 32, color: "primary.main" }}
                    />
                    <Typography variant="h5" sx={{ fontWeight: "bold" }}>
                      Table {table.tableNumber}
                    </Typography>
                  </Box>
                  <Chip
                    label={table.status}
                    color={getStatusColor(table.status)}
                    size="small"
                  />
                </Box>

                {table.currentOrder && (
                  <Chip
                    label={`Order: ${table.currentOrder.orderNumber}`}
                    size="small"
                    color="info"
                    sx={{ mt: 1 }}
                  />
                )}

                <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
                  <IconButton
                    size="small"
                    onClick={() => handleOpenDialog(table)}
                    color="primary"
                  >
                    <Edit />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => handleDelete(table._id)}
                    color="error"
                    disabled={table.status === "occupied"}
                  >
                    <Delete />
                  </IconButton>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {tables.length === 0 && (
        <Box sx={{ textAlign: "center", py: 8 }}>
          <TableRestaurant sx={{ fontSize: 64, color: "grey.400", mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No tables found
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Start by adding your first table
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpenDialog()}
          >
            Add Table
          </Button>
        </Box>
      )}

      {/* Add/Edit Dialog */}
      <Dialog
        open={showDialog}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{editingTable ? "Edit Table" : "Add Table"}</DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <TextField
            fullWidth
            label="Table Number"
            name="tableNumber"
            value={formData.tableNumber}
            onChange={handleFormChange}
            margin="normal"
            required
          />
          {editingTable && (
            <FormControl fullWidth margin="normal">
              <InputLabel>Status</InputLabel>
              <Select
                name="status"
                value={formData.status}
                onChange={handleFormChange}
              >
                <MenuItem value="available">Available</MenuItem>
                <MenuItem value="occupied">Occupied</MenuItem>
              </Select>
            </FormControl>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">
            {editingTable ? "Update" : "Add"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default TableManagement;
