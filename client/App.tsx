import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import { currentUser } from "@/lib/auth";
import { Navigate } from "react-router-dom";
import NotFound from "./pages/NotFound";
import MainLayout from "@/components/layout/MainLayout";
import Reportes from "@/pages/Reportes";
import Item from "@/pages/Item";
import Login from "@/pages/Login";
import Users from "@/pages/Users";
import ResetPassword from "./pages/ResetPassword";

const queryClient = new QueryClient();

const AuthWrapper: React.FC<{ children: React.ReactElement }> = ({
  children,
}) => {
  const user = currentUser();
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* App wrapped with layout and auth */}
          <Route element={<MainLayout />}>
            <Route
              index
              element={
                <AuthWrapper>
                  <Index />
                </AuthWrapper>
              }
            />
            <Route
              path="reportes"
              element={
                <AuthWrapper>
                  <Reportes />
                </AuthWrapper>
              }
            />
            <Route
              path="item/:id"
              element={
                <AuthWrapper>
                  <Item />
                </AuthWrapper>
              }
            />
            <Route
              path="users"
              element={
                <AuthWrapper>
                  <Users />
                </AuthWrapper>
              }
            />
            <Route
              path="*"
              element={
                <AuthWrapper>
                  <NotFound />
                </AuthWrapper>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

createRoot(document.getElementById("root")!).render(<App />);
