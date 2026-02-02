import { useAuth } from "@/hooks/use-auth";
import { useOrders } from "@/hooks/use-orders";
import { useCurrentProfile } from "@/hooks/use-profiles";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Clock, CheckCircle2, PlayCircle, AlertCircle, Eye, Check, X, Upload, Image as ImageIcon } from "lucide-react";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";

export default function DesignerDashboard() {
  const { data: orders, isLoading } = useOrders();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const handleUpdateStatus = async (orderId: number, status: string) => {
    try {
      await apiRequest('PATCH', `/api/orders/${orderId}/status`, { status });
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      toast({
        title: "Статус обновлен",
        description: `Заказ #${orderId} теперь в статусе: ${status}`,
      });
    } catch (error) {
      toast({
        title: "Ошибка",
        description: "Не удалось обновить статус заказа",
        variant: "destructive",
      });
    }
  };

  const inboxOrders = orders?.filter(o => o.status === 'confirmed') || [];
  const activeOrders = orders?.filter(o => o.status === 'processing' || o.status === 'design_ready' || o.status === 'pending_approval') || [];
  const completedOrders = orders?.filter(o => o.status === 'design_approved' || o.status === 'completed') || [];

  const stats = [
    { title: "Лента", count: inboxOrders.length, icon: AlertCircle, color: "text-blue-500" },
    { title: "В работе", count: activeOrders.length, icon: PlayCircle, color: "text-orange-500" },
    { title: "Готово", count: completedOrders.length, icon: CheckCircle2, color: "text-green-500" },
    { title: "За сегодня", count: `${completedOrders.reduce((sum: number, o: any) => sum + Number(o.totalAmount), 0)} ₽`, icon: CheckCircle2, color: "text-primary" },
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
              <OrderCard 
                key={order.id} 
                order={order} 
                type="inbox"
                onAccept={() => handleUpdateStatus(order.id, 'processing')}
                onReject={() => handleUpdateStatus(order.id, 'cancelled')}
                onClick={() => setLocation(`/orders?id=${order.id}`)} 
              />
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
              <OrderCard 
                key={order.id} 
                order={order} 
                type="active"
                onClick={() => setLocation(`/orders?id=${order.id}`)} 
              />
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
              <OrderCard 
                key={order.id} 
                order={order} 
                type="completed"
                onClick={() => setLocation(`/orders?id=${order.id}`)} 
                onPreview={setPreviewImage}
              />
            ))
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-5xl p-0 overflow-hidden bg-black/95 border-0">
          <div className="relative w-full h-[80vh] flex items-center justify-center">
            {previewImage && (
              <img 
                src={previewImage} 
                alt="Просмотр" 
                className="max-w-full max-h-full object-contain"
              />
            )}
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute top-4 right-4 text-white hover:bg-white/20"
              onClick={() => setPreviewImage(null)}
            >
              <X className="w-6 h-6" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OrderCard({ order, type, onAccept, onReject, onClick, onPreview }: { order: any; type: 'inbox' | 'active' | 'completed'; onAccept?: () => void; onReject?: () => void; onClick: () => void; onPreview: (url: string) => void }) {
  const statusLabels: Record<string, string> = {
    new: "Новый",
    confirmed: "Подтвержден",
    processing: "В обработке",
    design_ready: "Макет готов",
    pending_approval: "Ожидает одобрения",
    design_approved: "Макет одобрен",
    completed: "Завершен",
  };

  const metadata = order.items[0]?.metadata;

  return (
    <Card className="hover-elevate">
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0">
              #{order.id}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold truncate">{order.items[0]?.product.name || "Заказ"}</h3>
                <Badge variant="outline">{statusLabels[order.status] || order.status}</Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1 truncate">
                Бизнес: {order.buyer.businessName}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between md:flex-col md:items-end gap-2">
            <div className="font-bold text-lg whitespace-nowrap">{Number(order.totalAmount).toLocaleString()} ₽</div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground whitespace-nowrap">
              <Clock className="h-3 w-3" />
              {new Date(order.createdAt).toLocaleDateString('ru-RU')}
            </div>
          </div>
        </div>

        {metadata?.notes && (
          <div className="mt-4 p-3 bg-muted rounded-md text-sm border-l-4 border-primary">
            <p className="font-semibold mb-1">Техзадание:</p>
            <p className="text-muted-foreground italic">{metadata.notes}</p>
          </div>
        )}

        {metadata?.photos && metadata.photos.length > 0 && (
          <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
            {metadata.photos.map((photo: string, i: number) => (
              <img 
                key={i} 
                src={photo} 
                alt="Reference" 
                className="h-16 w-16 object-cover rounded-md border cursor-zoom-in hover:opacity-80 transition-opacity"
                onClick={() => onPreview(photo)}
              />
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          {type === 'inbox' && (
            <>
              <Button size="sm" onClick={onAccept} className="bg-green-600 hover:bg-green-700 text-white">
                <Check className="h-4 w-4 mr-2" />
                Принять
              </Button>
              <Button size="sm" variant="destructive" onClick={onReject}>
                <X className="h-4 w-4 mr-2" />
                Отказаться
              </Button>
            </>
          )}
          
          {type === 'active' && (
            <Button size="sm" onClick={onClick} className="bg-blue-600 hover:bg-blue-700 text-white">
              <Upload className="h-4 w-4 mr-2" />
              Загрузить эскиз
            </Button>
          )}

          <Button size="sm" variant="outline" onClick={onClick}>
            <Eye className="h-4 w-4 mr-2" />
            Подробнее
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
