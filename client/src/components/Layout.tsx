import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useCurrentProfile } from "@/hooks/use-profiles";
import { useCart } from "@/hooks/use-cart";
import { 
  LogOut, 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Users, 
  ShoppingBag,
  Menu,
  X,
  Store
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { cn } from "@/lib/utils";

export default function Layout({ children, showNavbar = true }: { children: React.ReactNode, showNavbar?: boolean }) {
  const { user, logout } = useAuth();
  const { data: profile } = useCurrentProfile();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [location] = useLocation();
  const cartTotal = useCart((state) => state.totalItems());

  const navItems = [
    { 
      label: "Дашборд", 
      href: "/", 
      icon: LayoutDashboard,
      show: profile?.role === "supplier" || profile?.role === "admin" || profile?.role === "designer"
    },
    { 
      label: "Маркетплейс", 
      href: "/marketplace", 
      icon: Store,
      show: profile?.role === "buyer" 
    },
    { 
      label: "Мои товары", 
      href: "/products", 
      icon: Package,
      show: profile?.role === "supplier" 
    },
    { 
      label: "Мои заказы", 
      href: "/orders", 
      icon: ShoppingBag,
      show: profile?.role === "buyer" || profile?.role === "supplier" || profile?.role === "designer"
    },
    { 
      label: "Профили", 
      href: "/admin/profiles", 
      icon: Users,
      show: profile?.role === "admin" 
    },
    { 
      label: "Все заказы", 
      href: "/admin/orders", 
      icon: ShoppingBag,
      show: profile?.role === "admin" 
    },
  ];

  if (!showNavbar) return <div className="animate-enter">{children}</div>;

  if (!user) return <div className="animate-enter">{children}</div>;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-border p-4 flex justify-between items-center sticky top-0 z-20">
        <span className="font-display font-bold text-xl text-primary">Mellem</span>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-10 w-64 bg-white border-r border-border transform transition-transform duration-200 ease-in-out md:translate-x-0 md:static md:block",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="h-full flex flex-col p-4">
          <div className="h-14 flex items-center px-4 mb-6">
            <span className="font-display font-extrabold text-2xl text-primary tracking-tight">Mellem</span>
            <span className="ml-2 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium uppercase">
              {profile?.role === 'admin' ? 'Админ' : profile?.role === 'supplier' ? 'Поставщик' : profile?.role === 'designer' ? 'Дизайнер' : 'Покупатель'}
            </span>
          </div>

          <nav className="flex-1 space-y-1">
            {navItems.filter(item => item.show).map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href}>
                  <div className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                    isActive 
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}>
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-border mt-auto space-y-4">
            {profile?.role === "buyer" && (
              <Link href="/cart">
                <div className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium bg-secondary/50 text-foreground hover:bg-secondary cursor-pointer relative">
                  <ShoppingCart className="w-5 h-5" />
                  Корзина
                  {cartTotal > 0 && (
                    <span className="absolute right-4 top-3 w-5 h-5 flex items-center justify-center bg-primary text-white text-xs rounded-full">
                      {cartTotal}
                    </span>
                  )}
                </div>
              </Link>
            )}

            <Link href="/profile">
              <div className="flex items-center gap-3 px-4 py-2 hover:bg-secondary rounded-lg transition-colors cursor-pointer group">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  {user.firstName?.[0] || "U"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{user.firstName} {user.lastName}</p>
                  <p className="text-xs text-muted-foreground truncate">{profile?.businessName}</p>
                </div>
              </div>
            </Link>

            <Button 
              variant="outline" 
              className="w-full justify-start gap-2"
              onClick={() => logout()}
            >
              <LogOut className="w-4 h-4" />
              Выйти
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto h-[calc(100vh-64px)] md:h-screen">
        <div className="p-4 md:p-8 max-w-7xl mx-auto animate-enter">
          {children}
        </div>
      </main>

      {/* Overlay for mobile */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-0 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </div>
  );
}
