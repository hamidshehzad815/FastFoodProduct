import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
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
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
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
              <ProtectedRoute requiredRole="admin">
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
    </AuthProvider>
  );
}

export default App;
