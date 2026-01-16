import { useOrders, useUpdateOrderStatus } from "@/hooks/use-orders";
import { useCurrentProfile } from "@/hooks/use-profiles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";

export default function Orders() {
  const { data: profile } = useCurrentProfile();
  const { data: orders, isLoading } = useOrders(profile?.role === 'admin' ? undefined : profile?.role);
  const { mutate: updateStatus } = useUpdateOrderStatus();

  const handleStatusChange = (id: number, status: string) => {
    updateStatus({ id, status });
  };

  if (isLoading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-display font-bold">Orders</h1>

      <div className="space-y-4">
        {orders?.map((order) => (
          <Card key={order.id} className="overflow-hidden border-border/60">
            <CardHeader className="bg-gray-50/50 border-b border-border/60 py-4">
              <div className="flex justify-between items-center">
                <div className="space-y-1">
                  <div className="font-bold">Order #{order.id}</div>
                  <div className="text-sm text-muted-foreground">
                    {format(new Date(order.createdAt), "PPP")} • Total: <span className="text-foreground font-medium">${order.totalAmount}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {profile?.role === "supplier" || profile?.role === "admin" ? (
                     <Select 
                       defaultValue={order.status} 
                       onValueChange={(val) => handleStatusChange(order.id, val)}
                     >
                       <SelectTrigger className="w-[140px] h-8 bg-white">
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent>
                         <SelectItem value="new">New</SelectItem>
                         <SelectItem value="confirmed">Confirmed</SelectItem>
                         <SelectItem value="processing">Processing</SelectItem>
                         <SelectItem value="shipped">Shipped</SelectItem>
                         <SelectItem value="completed">Completed</SelectItem>
                         <SelectItem value="cancelled">Cancelled</SelectItem>
                       </SelectContent>
                     </Select>
                  ) : (
                    <StatusBadge status={order.status} />
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-2">
                {order.items?.map((item: any, i: number) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{item.quantity} x Product #{item.productId}</span>
                    <span className="font-medium">${item.priceAtTime}</span>
                  </div>
                ))}
              </div>
              {profile?.role === 'buyer' && order.status === 'new' && (
                <div className="mt-4 pt-4 border-t text-right">
                  <Button 
                    variant="destructive" 
                    size="sm" 
                    onClick={() => handleStatusChange(order.id, 'cancelled')}
                  >
                    Cancel Order
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        {orders?.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">
            No orders found.
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    new: "bg-blue-100 text-blue-700",
    confirmed: "bg-purple-100 text-purple-700",
    processing: "bg-yellow-100 text-yellow-700",
    shipped: "bg-indigo-100 text-indigo-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
  };
  return (
    <Badge variant="outline" className={`border-0 ${styles[status] || "bg-gray-100"}`}>
      {status.toUpperCase()}
    </Badge>
  );
}
