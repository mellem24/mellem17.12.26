import { useOrders, useUpdateOrderStatus, useAddOrderMessage } from "@/hooks/use-orders";
import { useCurrentProfile } from "@/hooks/use-profiles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Loader2, Send, CheckCircle2, MessageSquare } from "lucide-react";
import { useState } from "react";
import { ObjectUploader } from "@/components/ObjectUploader";
import { useUpload } from "@/hooks/use-upload";
import { Textarea } from "@/components/ui/textarea";

export default function Orders() {
  const { data: profile } = useCurrentProfile();
  const { data: orders, isLoading } = useOrders(profile?.role === 'admin' ? undefined : profile?.role);
  const { mutate: updateStatus } = useUpdateOrderStatus();
  const { mutate: addMessage } = useAddOrderMessage();
  const { getUploadParameters } = useUpload();
  const [messageText, setMessageText] = useState<Record<number, string>>({});

  const handleStatusChange = (id: number, status: string) => {
    updateStatus({ id, status });
  };

  const handleSendMessage = (orderId: number, attachments: string[] = []) => {
    const text = messageText[orderId];
    if (!text && attachments.length === 0) return;

    addMessage({ orderId, content: text || "Эскизы загружены", attachments }, {
      onSuccess: () => {
        setMessageText(prev => ({ ...prev, [orderId]: "" }));
      }
    });
  };

  if (isLoading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-8 p-4">
      <h1 className="text-3xl font-display font-bold">Заказы</h1>

      <div className="space-y-6">
        {orders?.map((order) => (
          <Card key={order.id} className="overflow-hidden border-border/60 shadow-md">
            <CardHeader className="bg-gray-50/50 border-b border-border/60 py-4">
              <div className="flex justify-between items-center">
                <div className="space-y-1">
                  <div className="font-bold flex items-center gap-2">
                    Заказ #{order.id}
                    {order.status === 'pending_approval' && (
                      <Badge variant="destructive" className="animate-pulse">ЖДЕТ СОГЛАСОВАНИЯ</Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {order.createdAt && format(new Date(order.createdAt), "PPP", { locale: ru })} • Итого: <span className="text-foreground font-medium">{order.totalAmount} ₽</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {(profile?.role === "supplier" || profile?.role === "admin") ? (
                     <Select 
                       defaultValue={order.status} 
                       onValueChange={(val) => handleStatusChange(order.id, val)}
                     >
                       <SelectTrigger className="w-[180px] h-8 bg-white">
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent>
                         <SelectItem value="new">Фото получено</SelectItem>
                         <SelectItem value="confirmed">Подтвержден</SelectItem>
                         <SelectItem value="processing">В работе</SelectItem>
                         <SelectItem value="design_ready">Эскизы готовы</SelectItem>
                         <SelectItem value="pending_approval">На согласовании</SelectItem>
                         <SelectItem value="design_approved">Согласовано</SelectItem>
                         <SelectItem value="in_production">В печать</SelectItem>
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
            <CardContent className="p-0">
              <div className="grid md:grid-cols-2 divide-x divide-border">
                {/* Left side: Order Items and Metadata */}
                <div className="p-4 space-y-4">
                  <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">Состав заказа</h3>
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
                          <div className="pl-4 border-l-2 border-primary/30 py-1 space-y-2 bg-muted/20 rounded-r-md p-2">
                            {item.metadata.photos && item.metadata.photos.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {item.metadata.photos.map((photo: string, idx: number) => (
                                  <div key={idx} className="group relative">
                                    <a 
                                      href={photo} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="w-12 h-12 rounded border overflow-hidden hover:opacity-80 transition-opacity block bg-white shadow-sm"
                                    >
                                      <img src={photo} alt="" className="w-full h-full object-cover" />
                                    </a>
                                    {(profile?.role === 'supplier' || profile?.role === 'admin') && (
                                      <a 
                                        href={photo}
                                        download
                                        className="absolute -top-1 -right-1 bg-primary text-primary-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                                        title="Скачать исходник"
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

                  {profile?.role === 'buyer' && order.status === 'pending_approval' && (
                    <div className="mt-6 p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-3">
                      <div className="flex items-center gap-2 text-primary font-bold">
                        <CheckCircle2 className="w-5 h-5" />
                        Требуется согласование эскизов
                      </div>
                      <p className="text-xs text-muted-foreground">Проверьте эскизы в чате справа. Если всё верно — нажмите кнопку утверждения.</p>
                      <div className="flex gap-2">
                        <Button 
                          className="flex-1 bg-green-600 hover:bg-green-700"
                          onClick={() => handleStatusChange(order.id, 'design_approved')}
                        >
                          Утвердить макет
                        </Button>
                        <Button 
                          variant="outline" 
                          className="flex-1"
                          onClick={() => {
                            const chatInput = document.getElementById(`chat-input-${order.id}`);
                            chatInput?.focus();
                          }}
                        >
                          Нужны правки
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right side: Chat and Mockups */}
                <div className="flex flex-col h-[500px] bg-gray-50/30">
                  <div className="p-3 border-b bg-white flex justify-between items-center">
                    <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Чат и эскизы
                    </h3>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {order.messages?.length === 0 && (
                      <div className="text-center py-10 text-muted-foreground text-sm">
                        Здесь будет вестись обсуждение макетов и правок.
                      </div>
                    )}
                    {order.messages?.map((msg: any) => (
                      <div key={msg.id} className={`flex flex-col ${msg.senderId === profile?.userId ? 'items-end' : 'items-start'}`}>
                        <div className={`max-w-[85%] p-3 rounded-lg text-sm shadow-sm ${
                          msg.senderId === profile?.userId 
                            ? 'bg-primary text-primary-foreground rounded-tr-none' 
                            : 'bg-white border rounded-tl-none'
                        }`}>
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className="mt-2 grid grid-cols-2 gap-2">
                              {msg.attachments.map((url: string, idx: number) => (
                                <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="rounded border overflow-hidden bg-gray-50 group relative">
                                  <img src={url} alt="Эскиз" className="w-full h-32 object-contain" />
                                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                    <span className="text-[10px] bg-white/90 text-black px-1.5 py-0.5 rounded shadow">Открыть</span>
                                  </div>
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-1">
                          {format(new Date(msg.createdAt), "HH:mm, d MMM", { locale: ru })}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 bg-white border-t space-y-2">
                    <div className="flex gap-2">
                      <Textarea 
                        id={`chat-input-${order.id}`}
                        placeholder="Напишите сообщение или правки..."
                        className="min-h-[40px] resize-none text-sm"
                        value={messageText[order.id] || ""}
                        onChange={(e) => setMessageText(prev => ({ ...prev, [order.id]: e.target.value }))}
                      />
                      <Button 
                        size="icon" 
                        className="h-10 w-10 shrink-0"
                        onClick={() => handleSendMessage(order.id)}
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                    {(profile?.role === 'supplier' || profile?.role === 'admin') && (
                      <div className="flex items-center gap-2">
                        <ObjectUploader
                          maxNumberOfFiles={5}
                          onGetUploadParameters={getUploadParameters}
                          onComplete={(result) => {
                            if (!result.successful) return;
                            const urls = result.successful.map(f => f.uploadURL).filter((url): url is string => !!url);
                            handleSendMessage(order.id, urls);
                          }}
                        >
                          <Button variant="outline" size="sm" className="w-full text-xs gap-2">
                            Загрузить эскизы
                          </Button>
                        </ObjectUploader>
                      </div>
                    )}
                  </div>
                </div>
              </div>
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
    new: "ФОТО ПОЛУЧЕНО",
    confirmed: "ПОДТВЕРЖДЕН",
    processing: "В РАБОТЕ",
    design_ready: "ЭСКИЗЫ ГОТОВЫ",
    pending_approval: "НА СОГЛАСОВАНИИ",
    design_approved: "СОГЛАСОВАНО",
    in_production: "В ПЕЧАТЬ",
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
