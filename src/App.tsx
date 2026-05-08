import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect, useState } from "react";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import SuperAdmin from "./pages/SuperAdmin";
import NotFound from "./pages/NotFound";

import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminClients from "./pages/admin/AdminClients";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminPDV from "./pages/admin/AdminPDV";
import AdminPayment from "./pages/admin/AdminPayment";
import AdminRecebimentos from "./pages/admin/AdminRecebimentos";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminFinanceiro from "./pages/admin/AdminFinanceiro";

import { PublicStoreProvider } from "./contexts/PublicStoreContext";
import StoreLayout from "./pages/store/StoreLayout";
import StoreHome from "./pages/store/StoreHome";
import StoreProduct from "./pages/store/StoreProduct";
import StoreCart from "./pages/store/StoreCart";
import StoreCheckout from "./pages/store/StoreCheckout";
import StoreOrderLookup from "./pages/store/StoreOrderLookup";
import StoreOrder from "./pages/store/StoreOrder";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { StoreProvider } from "./contexts/StoreContext";
import { LicenseProvider } from "./contexts/LicenseContext";
import { AdminSplashScreen } from "./components/AdminSplashScreen";

const queryClient = new QueryClient();
const ADMIN_SPLASH_KEY = "admin_splash_after_login";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const [showSplash, setShowSplash] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setShowSplash(false);
      return;
    }

    const mustShowSplash = sessionStorage.getItem(ADMIN_SPLASH_KEY) === "1";
    setShowSplash(mustShowSplash);
  }, [isAuthenticated]);

  useEffect(() => {
    if (!showSplash) return;
    const timeout = window.setTimeout(() => {
      sessionStorage.removeItem(ADMIN_SPLASH_KEY);
      setShowSplash(false);
    }, 3000); // 1450
    return () => window.clearTimeout(timeout);
  }, [showSplash]);

  if (isLoading) {
    return <AdminSplashScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (showSplash) {
    return <AdminSplashScreen />;
  }

  return <>{children}</>;
}

function AdminLayoutWithStore() {
  return (
    <StoreProvider>
      <LicenseProvider>
        <AdminLayout />
      </LicenseProvider>
    </StoreProvider>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Marketing */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />

            {/* Painel do lojista (tenant) */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminLayoutWithStore />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="produtos" element={<AdminProducts />} />
              <Route path="categorias" element={<AdminCategories />} />
              <Route path="clientes" element={<AdminClients />} />
              <Route path="pedidos" element={<AdminOrders />} />
              <Route path="pedidos/recebimento" element={<AdminPayment />} />
              <Route path="recebimentos" element={<AdminRecebimentos />} />
              <Route path="financeiro" element={<AdminFinanceiro />} />
              <Route path="pdv" element={<AdminPDV />} />
              <Route path="configuracoes" element={<AdminSettings />} />
            </Route>

            {/* Storefront público (slug da loja) */}
            <Route
              path="/loja/:slug"
              element={
                <PublicStoreProvider>
                  <StoreLayout />
                </PublicStoreProvider>
              }
            >
              <Route index element={<StoreHome />} />
              <Route path="produto/:id" element={<StoreProduct />} />
              <Route path="carrinho" element={<StoreCart />} />
              <Route path="checkout" element={<StoreCheckout />} />
              <Route path="consultar-pedido" element={<StoreOrderLookup />} />
              <Route path="pedido/:code" element={<StoreOrder />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
