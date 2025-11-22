import React, { useState } from "react";
import {
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Divider,
  Box,
  Typography,
  Button,
} from "@mui/material";
import { Notifications as NotificationsIcon } from "@mui/icons-material";
import { useNotifications } from "../contexts/NotificationContext";

const NotificationBell = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useNotifications();
  const [anchorEl, setAnchorEl] = useState(null);

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleNotificationClick = (notificationId) => {
    markAsRead(notificationId);
  };

  const displayNotifications = notifications.slice(0, 5);

  return (
    <>
      <IconButton color="inherit" onClick={handleClick} title="Notifications">
        <Badge badgeContent={unreadCount} color="error">
          <NotificationsIcon />
        </Badge>
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        {displayNotifications.length > 0 ? (
          <>
            {displayNotifications.map((notification) => (
              <MenuItem
                key={notification._id}
                onClick={() => handleNotificationClick(notification._id)}
                sx={{
                  backgroundColor: !notification.read
                    ? "action.hover"
                    : "transparent",
                  minWidth: 300,
                }}
              >
                <Box>
                  <Typography variant="subtitle2" fontWeight="bold">
                    {notification.title}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {notification.message}
                  </Typography>
                  <Typography variant="caption" display="block">
                    {new Date(notification.createdAt).toLocaleTimeString()}
                  </Typography>
                </Box>
              </MenuItem>
            ))}
            <Divider />
            <MenuItem disabled sx={{ minWidth: 300 }}>
              <Button
                size="small"
                fullWidth
                onClick={() => {
                  markAllAsRead();
                  handleClose();
                }}
              >
                Mark All as Read
              </Button>
            </MenuItem>
          </>
        ) : (
          <MenuItem disabled>No notifications</MenuItem>
        )}
      </Menu>
    </>
  );
};

export default NotificationBell;
