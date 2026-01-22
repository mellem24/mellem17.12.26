import { useAuth } from "@/hooks/use-auth";
import { useOrders } from "@/hooks/use-orders";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Clock, CheckCircle2, PlayCircle, AlertCircle } from "lucide-react";
import { useLocation } from "wouter";

export default function DesignerDashboard() {
  const { data: orders, isLoading } = useOrders();
  const [, setLocation] = useLocation();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const inboxOrders = orders?.filter(o => o.status === 'processing' || o.status === 'confirmed') || [];
  const activeOrders = orders?.filter(o => o.status === 'design_ready' || o.status === 'pending_approval') || [];
  const completedOrders = orders?.filter(o => o.status === 'design_approved' || o.status === 'completed') || [];

  const stats = [
    { title: "Лента", count: inboxOrders.length, icon: AlertCircle, color: "text-blue-500" },
    { title: "В работе", count: activeOrders.length, icon: PlayCircle, color: "text-orange-500" },
    { title: "Готово", count: completedOrders.length, icon: CheckCircle2, color: "text-green-500" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Кабинет дизайнера</h1>
        <p className="text-muted-foreground">Управление макетами и ретушью</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.count}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="inbox" className="space-y-4">
        <TabsList>
          <TabsTrigger value="inbox">Лента ({inboxOrders.length})</TabsTrigger>
          <TabsTrigger value="active">В работе ({activeOrders.length})</TabsTrigger>
          <TabsTrigger value="completed">Завершено ({completedOrders.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="inbox" className="space-y-4">
          {inboxOrders.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                <p>Нет новых заказов в ленте</p>
              </CardContent>
            </Card>
          ) : (
            inboxOrders.map((order) => (
              <OrderCard key={order.id} order={order} onClick={() => setLocation(`/orders?id=${order.id}`)} />
            ))
          )}
        </TabsContent>

        <TabsContent value="active" className="space-y-4">
          {activeOrders.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                <p>Нет активных заказов в работе</p>
              </CardContent>
            </Card>
          ) : (
            activeOrders.map((order) => (
              <OrderCard key={order.id} order={order} onClick={() => setLocation(`/orders?id=${order.id}`)} />
            ))
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {completedOrders.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                <p>Нет завершенных заказов</p>
              </CardContent>
            </Card>
          ) : (
            completedOrders.map((order) => (
              <OrderCard key={order.id} order={order} onClick={() => setLocation(`/orders?id=${order.id}`)} />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function OrderCard({ order, onClick }: { order: any; onClick: () => void }) {
  const statusLabels: Record<string, string> = {
    new: "Новый",
    confirmed: "Подтвержден",
    processing: "В обработке",
    design_ready: "Макет готов",
    pending_approval: "Ожидает одобрения",
    design_approved: "Макет одобрен",
    completed: "Завершен",
  };

  return (
    <Card className="hover-elevate cursor-pointer" onClick={onClick}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
              #{order.id}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold">{order.items[0]?.product.name || "Заказ"}</h3>
                <Badge variant="outline">{statusLabels[order.status] || order.status}</Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Покупатель: {order.buyer.firstName} {order.buyer.lastName}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="font-bold">{Number(order.totalAmount).toLocaleString()} ₽</div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
              <Clock className="h-3 w-3" />
              {new Date(order.createdAt).toLocaleDateString('ru-RU')}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
