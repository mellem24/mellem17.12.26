import { useAuth } from "@/hooks/use-auth";
import { useOrders, useUpdateOrderStatus } from "@/hooks/use-orders";
import { useCurrentProfile } from "@/hooks/use-profiles";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Clock, CheckCircle2, PlayCircle, AlertCircle, Eye, Check, X, Upload, Image as ImageIcon, MessageSquare, User, Calendar, ExternalLink, Package, Info, History, DollarSign, ArrowUpRight } from "lucide-react";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";

export default function DesignerDashboard() {
  const { data: orders, isLoading } = useOrders();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [showWithdrawalDialog, setShowWithdrawalDialog] = useState(false);
  const { mutate: updateStatus } = useUpdateOrderStatus();

  const { data: withdrawalsHistory, isLoading: loadingWithdrawals } = useQuery({
    queryKey: [api.withdrawals.list.path],
    queryFn: async () => {
      const res = await fetch(api.withdrawals.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch withdrawals");
      return res.json();
    }
  });

  const { mutate: requestWithdrawal, isPending: requestingWithdrawal } = useMutation({
    mutationFn: async (amount: number) => {
      const res = await apiRequest("POST", api.withdrawals.create.path, { amount });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.withdrawals.list.path] });
      toast({ title: "Запрос отправлен", description: "Ваша заявка на вывод средств принята в обработку." });
      setShowWithdrawalDialog(false);
    },
    onError: (err: Error) => {
      toast({ title: "Ошибка", description: err.message, variant: "destructive" });
    }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const handleUpdateStatus = async (orderId: number, status: string) => {
    updateStatus({ id: orderId, status }, {
      onSuccess: () => {
        toast({
          title: "Статус обновлен",
          description: `Заказ #${orderId} теперь в статусе: ${status}`,
        });
        if (selectedOrder?.id === orderId) {
          setSelectedOrder(null);
        }
      }
    });
  };

  const inboxOrders = orders?.filter(o => o.status === 'confirmed') || [];
  const activeOrders = orders?.filter(o => ['processing', 'design_ready', 'pending_approval'].includes(o.status)) || [];
  const completedOrders = orders?.filter(o => ['design_approved', 'completed'].includes(o.status)) || [];

  const stats = [
    { 
      title: "Новые", 
      count: inboxOrders.length, 
      icon: AlertCircle, 
      color: "text-blue-500",
      description: "Ожидают подтверждения" 
    },
    { 
      title: "В работе", 
      count: activeOrders.length, 
      icon: PlayCircle, 
      color: "text-orange-500",
      description: "Текущие проекты" 
    },
    { 
      title: "Завершено", 
      count: completedOrders.length, 
      icon: CheckCircle2, 
      color: "text-green-500",
      description: "Успешные макеты" 
    },
  ];

  return (
    <div className="p-8 space-y-8 bg-muted/30 min-h-screen">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-display font-bold text-foreground">Кабинет дизайнера</h1>
          <p className="text-muted-foreground text-lg">Управление макетами и ретушью фотографий</p>
        </div>
        <div 
          className="bg-white p-4 rounded-xl shadow-sm border flex items-center gap-4 hover-elevate cursor-pointer transition-all active:scale-95 group"
          onClick={() => setShowWithdrawalDialog(true)}
        >
          <div className="text-right">
            <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Баланс / Выплаты</p>
            <p className="text-2xl font-display font-bold text-primary">
              {completedOrders.reduce((sum: number, o: any) => sum + Number(o.totalAmount), 0).toLocaleString()} ₽
            </p>
          </div>
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Withdrawal Management Dialog */}
      <Dialog open={showWithdrawalDialog} onOpenChange={setShowWithdrawalDialog}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden border-none shadow-2xl">
          <div className="bg-primary p-6 text-primary-foreground">
            <DialogTitle className="text-2xl font-display font-bold flex items-center gap-2">
              <DollarSign className="w-6 h-6" /> Управление выплатами
            </DialogTitle>
            <DialogDescription className="text-primary-foreground/80">
              Просмотр истории и запрос вывода средств
            </DialogDescription>
          </div>
          
          <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
            <div className="bg-muted/50 p-6 rounded-2xl border flex justify-between items-center shadow-inner">
              <div>
                <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider mb-1">Доступно к выводу</p>
                <h2 className="text-4xl font-display font-bold text-primary">
                  {completedOrders.reduce((sum: number, o: any) => sum + Number(o.totalAmount), 0).toLocaleString()} ₽
                </h2>
              </div>
              <Button 
                onClick={() => {
                  const amount = completedOrders.reduce((sum: number, o: any) => sum + Number(o.totalAmount), 0);
                  if (amount > 0) requestWithdrawal(amount);
                }}
                disabled={completedOrders.reduce((sum: number, o: any) => sum + Number(o.totalAmount), 0) <= 0 || requestingWithdrawal}
                className="h-14 px-8 rounded-xl shadow-lg shadow-primary/20 gap-2 text-lg"
              >
                {requestingWithdrawal ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowUpRight className="w-5 h-5" />}
                Вывести всё
              </Button>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2 px-1">
                <History className="w-5 h-5 text-primary" /> История запросов
              </h3>
              
              <div className="space-y-2">
                {loadingWithdrawals ? (
                  <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
                ) : !withdrawalsHistory || withdrawalsHistory.length === 0 ? (
                  <div className="text-center py-12 bg-muted/20 rounded-xl border border-dashed">
                    <p className="text-muted-foreground">История выплат пуста</p>
                  </div>
                ) : (
                  withdrawalsHistory.map((w: any) => (
                    <div key={w.id} className="flex items-center justify-between p-4 bg-white rounded-xl border shadow-sm hover:shadow-md transition-all">
                      <div className="flex items-center gap-4">
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                          w.status === 'completed' ? 'bg-green-100 text-green-600' : 
                          w.status === 'rejected' ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'
                        }`}>
                          {w.status === 'completed' ? <CheckCircle2 className="w-5 h-5" /> : 
                           w.status === 'rejected' ? <X className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className="font-bold text-lg">{Number(w.amount).toLocaleString()} ₽</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(w.createdAt), "d MMMM yyyy, HH:mm", { locale: ru })}
                          </p>
                        </div>
                      </div>
                      <Badge variant={
                        w.status === 'completed' ? 'default' : 
                        w.status === 'rejected' ? 'destructive' : 'outline'
                      } className="rounded-full px-4 py-1">
                        {w.status === 'completed' ? 'Выплачено' : 
                         w.status === 'rejected' ? 'Отклонено' : 'В обработке'}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          <DialogFooter className="p-4 bg-muted/10 border-t">
            <Button variant="ghost" onClick={() => setShowWithdrawalDialog(false)} className="w-full">
              Закрыть
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Tabs defaultValue="inbox" className="space-y-6">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <TabsList className="bg-white p-1 rounded-xl shadow-sm border h-auto flex flex-col md:w-64 w-full shrink-0">
            <TabsTrigger value="inbox" className="rounded-lg px-6 py-3 w-full justify-start data-[state=active]:bg-primary data-[state=active]:text-white transition-all gap-3">
              <AlertCircle className="w-4 h-4" />
              <div className="flex flex-col items-start">
                <span className="font-bold">Лента</span>
                <span className="text-[10px] opacity-70 uppercase tracking-wider">{inboxOrders.length} новых</span>
              </div>
            </TabsTrigger>
            <TabsTrigger value="active" className="rounded-lg px-6 py-3 w-full justify-start data-[state=active]:bg-primary data-[state=active]:text-white transition-all gap-3">
              <PlayCircle className="w-4 h-4" />
              <div className="flex flex-col items-start">
                <span className="font-bold">В работе</span>
                <span className="text-[10px] opacity-70 uppercase tracking-wider">{activeOrders.length} заказов</span>
              </div>
            </TabsTrigger>
            <TabsTrigger value="completed" className="rounded-lg px-6 py-3 w-full justify-start data-[state=active]:bg-primary data-[state=active]:text-white transition-all gap-3">
              <CheckCircle2 className="w-4 h-4" />
              <div className="flex flex-col items-start">
                <span className="font-bold">Завершено</span>
                <span className="text-[10px] opacity-70 uppercase tracking-wider">{completedOrders.length} макетов</span>
              </div>
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 w-full min-w-0">
            <TabsContent value="inbox" className="grid gap-6 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 mt-0">
              {inboxOrders.length === 0 ? (
                <EmptyState message="Нет новых заказов в ленте" />
              ) : (
                inboxOrders.map((order) => (
                  <OrderCard 
                    key={order.id} 
                    order={order} 
                    type="inbox"
                    onAccept={() => handleUpdateStatus(order.id, 'processing')}
                    onReject={() => handleUpdateStatus(order.id, 'cancelled')}
                    onView={() => setSelectedOrder(order)}
                    onPreview={setPreviewImage}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="active" className="grid gap-6 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 mt-0">
              {activeOrders.length === 0 ? (
                <EmptyState message="Нет активных заказов в работе" />
              ) : (
                activeOrders.map((order) => (
                  <OrderCard 
                    key={order.id} 
                    order={order} 
                    type="active"
                    onView={() => setSelectedOrder(order)}
                    onPreview={setPreviewImage}
                    onComplete={() => handleUpdateStatus(order.id, 'design_ready')}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="completed" className="grid gap-6 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 mt-0">
              {completedOrders.length === 0 ? (
                <EmptyState message="Нет завершенных заказов" />
              ) : (
                completedOrders.map((order) => (
                  <OrderCard 
                    key={order.id} 
                    order={order} 
                    type="completed"
                    onView={() => setSelectedOrder(order)}
                    onPreview={setPreviewImage}
                  />
                ))
              )}
            </TabsContent>
          </div>
        </div>
      </Tabs>

      {/* Full-screen Image Preview */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-5xl p-0 overflow-hidden bg-black/95 border-0">
          <div className="relative w-full h-[85vh] flex items-center justify-center">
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

      {/* Order Details Modal */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0 border-none shadow-2xl">
          {selectedOrder && (
            <div className="flex flex-col h-full">
              <DialogHeader className="p-8 pb-4 bg-primary text-primary-foreground">
                <div className="flex justify-between items-start">
                  <div>
                    <DialogTitle className="text-2xl font-display font-bold mb-1">Заказ #{selectedOrder.id}</DialogTitle>
                    <DialogDescription className="text-primary-foreground/80 flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      {format(new Date(selectedOrder.createdAt), "d MMMM yyyy, HH:mm", { locale: ru })}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="p-8 space-y-8">
                <section className="space-y-4">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <User className="w-5 h-5 text-primary" /> Информация о заказчике
                  </h3>
                  <div className="bg-muted/50 p-4 rounded-xl border grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Бизнес</p>
                      <p className="font-medium">{selectedOrder.buyer.businessName}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Контактное лицо</p>
                      <p className="font-medium">{selectedOrder.buyer.firstName} {selectedOrder.buyer.lastName}</p>
                    </div>
                  </div>
                </section>

                <section className="space-y-4">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <Package className="w-5 h-5 text-primary" /> Позиции заказа
                  </h3>
                  <div className="space-y-3">
                    {selectedOrder.items.map((item: any, i: number) => (
                      <div key={i} className="bg-white p-4 rounded-xl border shadow-sm space-y-4">
                        <div className="flex justify-between items-center">
                          <p className="font-bold text-lg">{item.product.name}</p>
                          <Badge variant="secondary" className="text-sm px-3">{item.quantity} шт.</Badge>
                        </div>
                        
                        {item.metadata?.notes && (
                          <div className="bg-amber-50 border-l-4 border-amber-400 p-3 rounded text-sm italic">
                            <p className="font-bold text-amber-900 not-italic mb-1 flex items-center gap-2">
                              <ImageIcon className="w-4 h-4" /> Техзадание:
                            </p>
                            {item.metadata.notes}
                          </div>
                        )}

                        {item.metadata?.photos && item.metadata.photos.length > 0 && (
                          <div className="grid grid-cols-4 gap-3">
                            {item.metadata.photos.map((photo: string, idx: number) => (
                              <div key={idx} className="aspect-square rounded-lg border overflow-hidden cursor-zoom-in relative group" onClick={() => setPreviewImage(photo)}>
                                <img src={photo} className="w-full h-full object-cover transition-transform group-hover:scale-110" alt="ref" />
                                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                  <ImageIcon className="text-white w-6 h-6" />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <DialogFooter className="p-8 pt-4 border-t bg-muted/20">
                <div className="flex flex-col gap-3 w-full">
                  <div className="flex gap-3 w-full">
                    {selectedOrder.items[0]?.metadata?.photos && selectedOrder.items[0].metadata.photos.length > 0 && (
                      <Button 
                        variant="secondary" 
                        className="flex-1 h-12 gap-2"
                        onClick={() => {
                          selectedOrder.items[0].metadata.photos.forEach((url: string, index: number) => {
                            const link = document.createElement('a');
                            link.href = url;
                            link.download = `order-${selectedOrder.id}-photo-${index + 1}.png`;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          });
                          toast({ title: "Скачивание началось", description: `Загрузка ${selectedOrder.items[0].metadata.photos.length} фото.` });
                        }}
                      >
                        <ImageIcon className="w-5 h-5" /> Скачать фото
                      </Button>
                    )}
                    <Button variant="outline" className="flex-1 h-12 gap-2" onClick={() => setLocation(`/orders?id=${selectedOrder.id}`)}>
                      <MessageSquare className="w-5 h-5" /> Перейти в чат
                    </Button>
                  </div>
                  
                  <div className="flex gap-3 w-full">
                    {selectedOrder.status === 'confirmed' && (
                      <Button className="flex-1 h-12 bg-green-600 hover:bg-green-700 shadow-lg shadow-green-200" onClick={() => handleUpdateStatus(selectedOrder.id, 'processing')}>
                        <Check className="w-5 h-5 mr-2" /> Принять в работу
                      </Button>
                    )}
                    {selectedOrder.status === 'processing' && (
                      <Button className="flex-1 h-12 bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200" onClick={() => handleUpdateStatus(selectedOrder.id, 'design_ready')}>
                        <Upload className="w-5 h-5 mr-2" /> Загрузить макет
                      </Button>
                    )}
                  </div>
                </div>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OrderCard({ order, type, onAccept, onReject, onView, onPreview, onComplete }: any) {
  const metadata = order.items[0]?.metadata;

  return (
    <Card className="hover-elevate overflow-hidden border-none shadow-sm transition-all group flex flex-col h-full bg-white">
      <div className="h-2 bg-primary/20 group-hover:bg-primary transition-colors" />
      <CardContent className="p-6 flex-1 flex flex-col space-y-4">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <h3 className="font-display font-bold text-xl group-hover:text-primary transition-colors">
              Заказ #{order.id}
            </h3>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
              {order.buyer.businessName}
            </p>
          </div>
        </div>

        <div className="flex-1">
          {metadata?.notes && (
            <div className="p-3 bg-muted/50 rounded-xl text-sm italic text-muted-foreground line-clamp-3 mb-4">
              {metadata.notes}
            </div>
          )}

          {metadata?.photos && metadata.photos.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {metadata.photos.map((photo: string, i: number) => (
                <div key={i} className="h-14 w-14 rounded-lg border overflow-hidden shrink-0 cursor-zoom-in relative group/img" onClick={() => onPreview(photo)}>
                  <img src={photo} alt="Ref" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity">
                    <Eye className="text-white w-4 h-4" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 border-t flex flex-wrap gap-2">
          {type === 'inbox' && (
            <>
              <Button size="sm" onClick={onAccept} className="bg-green-600 hover:bg-green-700 text-white shadow-sm flex-1">
                <Check className="h-4 w-4 mr-2" /> Принять
              </Button>
              <Button size="sm" variant="ghost" onClick={onReject} className="text-destructive hover:bg-destructive/10">
                <X className="h-4 w-4" />
              </Button>
            </>
          )}
          
          {type === 'active' && order.status === 'processing' && (
            <Button size="sm" onClick={onComplete} className="bg-blue-600 hover:bg-blue-700 text-white flex-1 shadow-sm">
              <Upload className="h-4 w-4 mr-2" /> Готово
            </Button>
          )}

          <Button size="sm" variant="outline" onClick={onView} className="flex-1 border-muted hover:bg-muted/50">
            <ExternalLink className="h-4 w-4 mr-2" /> Детали
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="col-span-full py-20 bg-white rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-muted-foreground">
      <AlertCircle className="w-12 h-12 mb-4 opacity-20" />
      <p className="text-lg font-medium">{message}</p>
    </div>
  );
}

const statusLabels: Record<string, string> = {
  new: "Новый",
  confirmed: "Подтвержден",
  processing: "В работе",
  design_ready: "Макет готов",
  pending_approval: "На согласовании",
  design_approved: "Одобрено",
  completed: "Завершен",
  cancelled: "Отменен",
};

