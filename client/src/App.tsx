import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { useCurrentProfile } from "@/hooks/use-profiles";
import { Loader2 } from "lucide-react";

import Layout from "@/components/Layout";
import Landing from "@/pages/Landing";
import Register from "@/pages/Register";
import Dashboard from "@/pages/Dashboard";
import Marketplace from "@/pages/Marketplace";
import ProductManagement from "@/pages/ProductManagement";
import Cart from "@/pages/Cart";
import Orders from "@/pages/Orders";
import AdminProfiles from "@/pages/AdminProfiles";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component, allowedRoles }: { component: any, allowedRoles?: string[] }) {
  const { user, isLoading: authLoading } = useAuth();
  const { data: profile, isLoading: profileLoading } = useCurrentProfile();
  const [, setLocation] = useLocation();

  if (authLoading || profileLoading) {
    return <div className="h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (!user) {
    window.location.href = "/api/login";
    return null;
  }

  if (!profile) {
    // No profile, redirect to register
    // Use a small timeout to avoid render cycle conflict if used inside effect, but here we return redirect
    // Better to return the Register component directly if path matches, but here we are inside a Route handler
    // If we are already on /register, don't redirect
    if (window.location.pathname !== "/register") {
       // Avoid loop
       setTimeout(() => setLocation("/register"), 0);
       return null;
    }
    // Allow rendering if we are at register, but we are inside ProtectedRoute, which wraps Component.
    // However, Register route is defined outside ProtectedRoute in Router() below.
    // If we are here, it means we are trying to render a Protected Component but have no profile.
    // So we should just redirect.
  }

  if (profile && profile.status === "pending" && window.location.pathname !== "/register") {
    return (
      <div className="h-screen flex flex-col items-center justify-center p-4 text-center">
        <h1 className="text-2xl font-bold mb-2">Account Pending Approval</h1>
        <p className="text-muted-foreground">Your profile is currently under review by an administrator.</p>
      </div>
    );
  }

  if (profile && profile.status === "rejected") {
    return (
      <div className="h-screen flex flex-col items-center justify-center p-4 text-center">
        <h1 className="text-2xl font-bold mb-2 text-red-600">Account Rejected</h1>
        <p className="text-muted-foreground">Your profile application was not approved.</p>
      </div>
    );
  }

  if (allowedRoles && profile && !allowedRoles.includes(profile.role)) {
    return <div className="p-8">Access Denied</div>;
  }

  return <Component />;
}

function Router() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <div className="h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  if (!user) {
    return (
      <Switch>
        <Route path="/" component={Landing} />
        <Route component={() => { window.location.href = "/api/login"; return null; }} />
      </Switch>
    );
  }

  return (
    <Layout>
      <Switch>
        <Route path="/" component={() => <ProtectedRoute component={Dashboard} />} />
        <Route path="/register" component={Register} />
        
        <Route path="/marketplace" component={() => <ProtectedRoute component={Marketplace} allowedRoles={['buyer']} />} />
        <Route path="/cart" component={() => <ProtectedRoute component={Cart} allowedRoles={['buyer']} />} />
        
        <Route path="/products" component={() => <ProtectedRoute component={ProductManagement} allowedRoles={['supplier']} />} />
        
        <Route path="/orders" component={() => <ProtectedRoute component={Orders} />} />
        
        <Route path="/admin/profiles" component={() => <ProtectedRoute component={AdminProfiles} allowedRoles={['admin']} />} />
        <Route path="/admin/orders" component={() => <ProtectedRoute component={Orders} allowedRoles={['admin']} />} />
        
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
