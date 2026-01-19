import { useOrders, useUpdateOrderStatus } from "@/hooks/use-orders";
import { useCurrentProfile } from "@/hooks/use-profiles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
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
    <div className="space-y-8 p-4">
      <h1 className="text-3xl font-display font-bold">Заказы</h1>

      <div className="space-y-4">
        {orders?.map((order) => (
          <Card key={order.id} className="overflow-hidden border-border/60">
            <CardHeader className="bg-gray-50/50 border-b border-border/60 py-4">
              <div className="flex justify-between items-center">
                <div className="space-y-1">
                  <div className="font-bold">Заказ #{order.id}</div>
                  <div className="text-sm text-muted-foreground">
                    {order.createdAt && format(new Date(order.createdAt), "PPP", { locale: ru })} • Итого: <span className="text-foreground font-medium">{order.totalAmount} ₽</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {profile?.role === "supplier" || profile?.role === "admin" ? (
                     <Select 
                       defaultValue={order.status} 
                       onValueChange={(val) => handleStatusChange(order.id, val)}
                     >
                       <SelectTrigger className="w-[160px] h-8 bg-white">
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent>
                         <SelectItem value="new">Новый</SelectItem>
                         <SelectItem value="confirmed">Подтвержден</SelectItem>
                         <SelectItem value="processing">В работе</SelectItem>
                         <SelectItem value="shipped">Отправлен</SelectItem>
                         <SelectItem value="completed">Завершен</SelectItem>
                         <SelectItem value="cancelled">Отменен</SelectItem>
                       </SelectContent>
                     </Select>
                  ) : (
                    <StatusBadge status={order.status} />
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-4">
                {order.items?.map((item: any, i: number) => (
                  <div key={i} className="space-y-2 pb-4 border-b last:border-0 last:pb-0">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">
                        {item.quantity} шт. × {item.product?.name || `Товар #${item.productId}`}
                      </span>
                      <span className="font-bold">{item.priceAtTime} ₽</span>
                    </div>
                    
                    {item.metadata && (
                      <div className="pl-4 border-l-2 border-muted py-1 space-y-2 bg-muted/20 rounded-r-md p-2">
                        {item.metadata.photos && item.metadata.photos.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {item.metadata.photos.map((photo: string, idx: number) => (
                              <div key={idx} className="group relative">
                                <a 
                                  href={photo} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="w-12 h-12 rounded border overflow-hidden hover:opacity-80 transition-opacity block bg-white"
                                >
                                  <img src={photo} alt="" className="w-full h-full object-cover" />
                                </a>
                                {(profile?.role === 'supplier' || profile?.role === 'admin') && (
                                  <a 
                                    href={photo}
                                    download
                                    className="absolute -top-1 -right-1 bg-primary text-primary-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                                    title="Скачать"
                                  >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        {item.metadata.notes && (
                          <p className="text-xs text-muted-foreground italic">
                            <span className="font-semibold not-italic">Пожелания:</span> {item.metadata.notes}
                          </p>
                        )}
                      </div>
                    )}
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
                    Отменить заказ
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        {orders?.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">
            Заказов не найдено.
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
  const labels: Record<string, string> = {
    new: "НОВЫЙ",
    confirmed: "ПОДТВЕРЖДЕН",
    processing: "В РАБОТЕ",
    shipped: "ОТПРАВЛЕН",
    completed: "ЗАВЕРШЕН",
    cancelled: "ОТМЕНЕН",
  };
  return (
    <Badge variant="outline" className={`border-0 ${styles[status] || "bg-gray-100"}`}>
      {labels[status] || status.toUpperCase()}
    </Badge>
  );
}
