import { useCurrentProfile } from "@/hooks/use-profiles";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Package, ShoppingBag, TrendingUp, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: profile } = useCurrentProfile();

  if (!profile) return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">
            Welcome back, {user?.firstName}
          </h1>
          <p className="text-muted-foreground mt-1">Here's what's happening with your business today.</p>
        </div>
        
        {profile.role === "buyer" && (
          <Link href="/marketplace">
            <Button size="lg" className="shadow-lg shadow-primary/20">
              Browse Marketplace
            </Button>
          </Link>
        )}
        
        {profile.role === "supplier" && (
          <Link href="/products">
            <Button size="lg" className="shadow-lg shadow-primary/20">
              Add New Product
            </Button>
          </Link>
        )}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard 
          title="Total Orders" 
          value="12" 
          description="+2 from last week" 
          icon={ShoppingBag} 
        />
        <StatsCard 
          title={profile.role === 'supplier' ? "Revenue" : "Spent"} 
          value="$2,450" 
          description="+15% from last month" 
          icon={TrendingUp} 
        />
        <StatsCard 
          title="Active Products" 
          value="8" 
          description="In stock" 
          icon={Package} 
        />
        <StatsCard 
          title="Pending Actions" 
          value="3" 
          description="Requires attention" 
          icon={AlertCircle}
          alert 
        />
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <Card className="shadow-sm border-border/60">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
                    ORD
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">Order #{1000 + i} status updated</p>
                    <p className="text-xs text-muted-foreground">2 hours ago</p>
                  </div>
                  <div className="text-xs font-medium px-2 py-1 rounded-full bg-green-100 text-green-700">
                    Shipped
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-border/60 bg-gradient-to-br from-primary/5 to-transparent">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            {profile.role === "supplier" ? (
              <>
                <Button variant="outline" className="justify-start h-12">Update Inventory</Button>
                <Button variant="outline" className="justify-start h-12">Review Orders</Button>
              </>
            ) : (
              <>
                <Button variant="outline" className="justify-start h-12">View Order History</Button>
                <Button variant="outline" className="justify-start h-12">Contact Support</Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatsCard({ title, value, description, icon: Icon, alert }: any) {
  return (
    <Card className="border-border/60 shadow-sm hover:shadow-md transition-all">
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0 pb-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <Icon className={`h-4 w-4 ${alert ? 'text-orange-500' : 'text-muted-foreground'}`} />
        </div>
        <div className="text-2xl font-bold font-display">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </CardContent>
    </Card>
  );
}
