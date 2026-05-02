import { useAuth } from "@/components/AuthProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { Layout } from "@/components/Layout";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Niches from "@/pages/niches";
import Analytics from "@/pages/analytics";
import Tools from "@/pages/tools";
import Billing from "@/pages/billing";
import Users from "@/pages/users";
import Profile from "@/pages/profile";
import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useEffect } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30000,
    },
  },
});

function ProtectedRoute({ component: Component, roles }: { component: React.ComponentType; roles?: string[] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Redirect to={user.role === "user" ? "/tools" : "/dashboard"} />;
  }

  return (
    <Layout>
      <Component />
    </Layout>
  );
}

function AppContent() {
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!document.documentElement.classList.contains("dark")) {
      document.documentElement.classList.add("dark");
    }
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/login">
        {user ? <Redirect to={user.role === "user" ? "/tools" : "/dashboard"} /> : <Login />}
      </Route>
      <Route path="/">
        {user ? <Redirect to={user.role === "user" ? "/tools" : "/dashboard"} /> : <Redirect to="/login" />}
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute component={Dashboard} roles={["super_admin", "admin"]} />
      </Route>
      <Route path="/niches">
        <ProtectedRoute component={Niches} roles={["super_admin", "admin"]} />
      </Route>
      <Route path="/analytics">
        <ProtectedRoute component={Analytics} roles={["super_admin", "admin"]} />
      </Route>
      <Route path="/tools">
        <ProtectedRoute component={Tools} roles={["super_admin", "admin", "user"]} />
      </Route>
      <Route path="/billing">
        <ProtectedRoute component={Billing} roles={["super_admin", "admin", "user"]} />
      </Route>
      <Route path="/users">
        <ProtectedRoute component={Users} roles={["super_admin"]} />
      </Route>
      <Route path="/profile">
        <ProtectedRoute component={Profile} roles={["super_admin", "admin", "user"]} />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
