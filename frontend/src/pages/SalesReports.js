import React, { useState, useEffect } from "react";
import {
  Box,
  Paper,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  TextField,
  Button,
} from "@mui/material";
import { TrendingUp, Receipt, AttachMoney } from "@mui/icons-material";
import axios from "axios";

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
        <Box sx={{ color: color, fontSize: 40 }}>{icon}</Box>
      </Box>
    </CardContent>
  </Card>
);

const SalesReports = () => {
  const [period, setPeriod] = useState("daily");
  const [salesData, setSalesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fetchSalesData = async () => {
    setLoading(true);
    try {
      let url = `/api/sales/summary?period=${period}`;

      // If custom period with dates selected
      if (period === "custom" && startDate && endDate) {
        url = `/api/sales/summary?period=custom&startDate=${startDate}&endDate=${endDate}`;
      }

      const response = await axios.get(url);
      setSalesData(response.data);
    } catch (error) {
      console.error("Error fetching sales data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDateSearch = () => {
    if (startDate && endDate) {
      fetchSalesData();
    }
  };

  const clearDateFilter = () => {
    setStartDate("");
    setEndDate("");
    setPeriod("daily");
  };

  useEffect(() => {
    fetchSalesData();
  }, [period]); // eslint-disable-line react-hooks/exhaustive-deps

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
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4">Sales Reports</Typography>
          <Typography variant="caption" color="text.secondary">
            Restaurant Day: 11:00 AM - 2:00 AM (Orders after midnight count as
            previous day)
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
          <FormControl sx={{ minWidth: 120 }}>
            <InputLabel>Period</InputLabel>
            <Select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              label="Period"
            >
              <MenuItem value="daily">Daily</MenuItem>
              <MenuItem value="weekly">Weekly</MenuItem>
              <MenuItem value="monthly">Monthly</MenuItem>
              <MenuItem value="custom">Custom Date Range</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Box>

      {period === "custom" && (
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                type="date"
                label="Start Date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                type="date"
                label="End Date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={2}>
              <Button
                fullWidth
                variant="contained"
                onClick={handleDateSearch}
                disabled={!startDate || !endDate}
              >
                Search
              </Button>
            </Grid>
            <Grid item xs={12} sm={2}>
              <Button fullWidth onClick={clearDateFilter}>
                Clear
              </Button>
            </Grid>
          </Grid>
        </Paper>
      )}

      {salesData && (
        <>
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={4}>
              <StatCard
                title="Total Sales"
                value={`Rs ${
                  salesData.summary.totalSales?.toFixed(2) || "0.00"
                }`}
                icon={<AttachMoney />}
                color="green"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <StatCard
                title="Total Orders"
                value={salesData.summary.totalOrders || 0}
                icon={<Receipt />}
                color="blue"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <StatCard
                title="Avg Order Value"
                value={`Rs ${
                  salesData.summary.averageOrderValue?.toFixed(2) || "0.00"
                }`}
                icon={<TrendingUp />}
                color="orange"
              />
            </Grid>
          </Grid>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 2 }}>
                <Typography variant="h6" gutterBottom>
                  Payment Method Breakdown
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Payment Method</TableCell>
                        <TableCell align="right">Orders</TableCell>
                        <TableCell align="right">Total</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {salesData.paymentMethodBreakdown.map((method) => (
                        <TableRow key={method._id}>
                          <TableCell component="th" scope="row">
                            {method._id.charAt(0).toUpperCase() +
                              method._id.slice(1)}
                          </TableCell>
                          <TableCell align="right">{method.count}</TableCell>
                          <TableCell align="right">
                            Rs {method.total.toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 2 }}>
                <Typography variant="h6" gutterBottom>
                  Top Selling Items
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Item</TableCell>
                        <TableCell align="right">Quantity Sold</TableCell>
                        <TableCell align="right">Revenue</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {salesData.topItems.slice(0, 5).map((item) => (
                        <TableRow key={item._id}>
                          <TableCell component="th" scope="row">
                            {item.menuItem.name}
                          </TableCell>
                          <TableCell align="right">
                            {item.totalQuantity}
                          </TableCell>
                          <TableCell align="right">
                            Rs {item.totalRevenue.toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </Grid>
          </Grid>
        </>
      )}
    </Box>
  );
};

export default SalesReports;
