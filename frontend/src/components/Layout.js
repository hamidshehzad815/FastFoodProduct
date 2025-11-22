import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Box,
  Button,
} from "@mui/material";
import {
  Dashboard,
  AddShoppingCart,
  Restaurant,
  TableRestaurant,
  Assessment,
  People,
  Menu as MenuIcon,
  Logout,
  ChevronLeft,
  ChevronRight,
} from "@mui/icons-material";
import { useAuth } from "../contexts/AuthContext";
import NotificationBell from "./NotificationBell";

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleSidebarToggle = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const menuItems = [
    {
      text: "Dashboard",
      icon: <Dashboard />,
      path: "/",
      roles: ["admin", "waiter"],
    },
    {
      text: "New Order",
      icon: <AddShoppingCart />,
      path: "/new-order",
      roles: ["admin", "waiter", "cashier"],
    },
    {
      text: "Orders",
      icon: <AddShoppingCart />,
      path: "/order-history",
      roles: ["admin", "cashier"],
    },
    {
      text: "Menu Management",
      icon: <Restaurant />,
      path: "/menu-management",
      roles: ["admin"],
    },
    {
      text: "Table Management",
      icon: <TableRestaurant />,
      path: "/table-management",
      roles: ["admin"],
    },
    {
      text: "Sales Reports",
      icon: <Assessment />,
      path: "/sales-reports",
      roles: ["admin"],
    },
    {
      text: "User Management",
      icon: <People />,
      path: "/user-management",
      roles: ["admin"],
    },
  ];

  const filteredMenuItems = menuItems.filter((item) =>
    item.roles.includes(user?.role)
  );

  const drawer = (
    <Box>
      <Toolbar
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography variant="h6" noWrap>
          Amir Food Point
        </Typography>
        <IconButton onClick={handleSidebarToggle}>
          {sidebarOpen ? <ChevronLeft /> : <ChevronRight />}
        </IconButton>
      </Toolbar>
      <List>
        {filteredMenuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              selected={location.pathname === item.path}
              onClick={() => navigate(item.path)}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: "flex" }}>
      <AppBar
        position="fixed"
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          width: { sm: sidebarOpen ? `calc(100% - 240px)` : "100%" },
          ml: { sm: sidebarOpen ? "240px" : 0 },
          transition: "all 0.3s",
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={handleSidebarToggle}
            sx={{ mr: 2, display: { xs: "none", sm: "block" } }}
          >
            <MenuIcon />
          </IconButton>
          <IconButton
            color="inherit"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { xs: "block", sm: "none" } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap sx={{ flexGrow: 1 }}>
            {user?.username} ({user?.role})
          </Typography>
          <NotificationBell />
          <Button color="inherit" onClick={handleLogout} startIcon={<Logout />}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{
          width: { sm: sidebarOpen ? 240 : 0 },
          flexShrink: { sm: 0 },
          transition: "all 0.3s",
        }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", sm: "none" },
            "& .MuiDrawer-paper": { boxSizing: "border-box", width: 240 },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="persistent"
          open={sidebarOpen}
          sx={{
            display: { xs: "none", sm: "block" },
            "& .MuiDrawer-paper": { boxSizing: "border-box", width: 240 },
          }}
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: "100%",
          mt: 8,
          transition: "all 0.3s",
        }}
      >
        {children}
      </Box>
    </Box>
  );
};

export default Layout;
