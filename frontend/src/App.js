import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import NewOrder from "./pages/NewOrder";
import OrderHistory from "./pages/OrderHistory";
import MenuManagement from "./pages/MenuManagement";
import TableManagement from "./pages/TableManagement";
import SalesReports from "./pages/SalesReports";
import UserManagement from "./pages/UserManagement";

function App() {
  const HomeRedirect = () => {
    const { user } = useAuth();
    const location = useLocation();

    // While auth is resolving, render nothing (AuthProvider sets loading)
    if (!user) return <Dashboard />; // fallback: render dashboard until user is set

    // Only auto-redirect immediately after login (Login sets state.fromLogin = true).
    // This allows users (e.g., waiters) to manually click Dashboard later.
    const cameFromLogin = location.state && location.state.fromLogin;

    if (cameFromLogin) {
      // Cashiers should land on Orders only
      if (user.role === "cashier") {
        return <Navigate to="/order-history" replace />;
      }

      // Waiters should land on New Order
      if (user.role === "waiter") {
        return <Navigate to="/new-order" replace />;
      }
    }

    // Admin (and others) see dashboard
    return <Dashboard />;
  };

  return (
    <AuthProvider>
      <NotificationProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout>
                    <HomeRedirect />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/new-order"
              element={
                <ProtectedRoute>
                  <Layout>
                    <NewOrder />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/order-history"
              element={
                <ProtectedRoute requiredRole={["admin", "cashier", "waiter"]}>
                  <Layout>
                    <OrderHistory />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/menu-management"
              element={
                <ProtectedRoute requiredRole="admin">
                  <Layout>
                    <MenuManagement />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/table-management"
              element={
                <ProtectedRoute requiredRole="admin">
                  <Layout>
                    <TableManagement />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/sales-reports"
              element={
                <ProtectedRoute requiredRole="admin">
                  <Layout>
                    <SalesReports />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/user-management"
              element={
                <ProtectedRoute requiredRole="admin">
                  <Layout>
                    <UserManagement />
                  </Layout>
                </ProtectedRoute>
              }
            />
          </Routes>
        </Router>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
