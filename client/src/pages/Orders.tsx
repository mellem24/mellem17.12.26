import { useOrders, useUpdateOrderStatus, useAddOrderMessage, useApproveDesign } from "@/hooks/use-orders";
import { useCurrentProfile } from "@/hooks/use-profiles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Loader2, Send, CheckCircle2, MessageSquare, ChevronDown, ChevronUp, Image as ImageIcon, X } from "lucide-react";
import { useState } from "react";
import { ObjectUploader } from "@/components/ObjectUploader";
import { useUpload } from "@/hooks/use-upload";
import { Textarea } from "@/components/ui/textarea";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function Orders() {
  const { data: profile } = useCurrentProfile();
  const { data: orders, isLoading } = useOrders(profile?.role === 'admin' ? undefined : profile?.role);
  const { mutate: updateStatus } = useUpdateOrderStatus();
  const { mutate: addMessage } = useAddOrderMessage();
  const { mutate: approveDesign } = useApproveDesign();
  const { getUploadParameters } = useUpload();
  const [messageText, setMessageText] = useState<Record<number, string>>({});
  const [openOrders, setOpenOrders] = useState<Record<number, boolean>>({});
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const toggleOrder = (id: number) => {
    setOpenOrders(prev => ({ ...prev, [id]: !prev[id] }));
  };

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
    <div className="space-y-8 p-4 max-w-5xl mx-auto">
      <h1 className="text-3xl font-display font-bold">Заказы</h1>

      <div className="space-y-4">
        {orders?.map((order) => (
          <Collapsible
            key={order.id}
            open={openOrders[order.id]}
            onOpenChange={() => toggleOrder(order.id)}
            className="w-full"
          >
            <Card className="overflow-hidden border-border/60 shadow-sm hover:shadow-md transition-shadow">
              <CollapsibleTrigger asChild>
                <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-primary/10 rounded-full text-primary">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-bold">Заказ #{order.id}</div>
                      <div className="text-xs text-muted-foreground">
                        {order.createdAt && format(new Date(order.createdAt), "d MMMM, HH:mm", { locale: ru })}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-6">
                    <div className="text-right hidden sm:block">
                      <div className="font-bold text-sm">{order.totalAmount} ₽</div>
                      <StatusBadge status={order.status} />
                    </div>
                    {openOrders[order.id] ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>
              </CollapsibleTrigger>

              <CollapsibleContent>
                <CardContent className="p-0 border-t">
                  <div className="grid md:grid-cols-2 divide-x divide-border">
                    {/* Left side: Order Items and Metadata */}
                    <div className="p-4 space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Детали заказа</h3>
                        {(profile?.role === "supplier" || profile?.role === "admin") && (
                           <Select 
                             defaultValue={order.status} 
                             onValueChange={(val) => handleStatusChange(order.id, val)}
                           >
                             <SelectTrigger className="w-[160px] h-7 text-xs bg-white">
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
                        )}
                      </div>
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
                                <div className="flex flex-wrap gap-2">
                                    {item.metadata.photos?.map((photo: string, idx: number) => (
                                      <div key={idx} className="group relative">
                                        <a 
                                          href={photo} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="w-12 h-12 rounded border overflow-hidden hover:opacity-80 transition-opacity block bg-white shadow-sm"
                                        >
                                          <img src={photo} alt="" className="w-full h-full object-cover" />
                                        </a>
                                      </div>
                                    ))}
                                  </div>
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

                      {profile?.role === 'buyer' && (order.status === 'pending_approval' as any) && (
                        <div className="mt-6 p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-3">
                          <div className="flex items-center gap-2 text-primary font-bold text-sm">
                            <CheckCircle2 className="w-4 h-4" />
                            Требуется согласование
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              size="sm"
                              className="flex-1 bg-green-600 hover:bg-green-700 h-8"
                              onClick={() => approveDesign(order.id)}
                            >
                              Утвердить
                            </Button>
                            <Button 
                              size="sm"
                              variant="outline" 
                              className="flex-1 h-8"
                              onClick={() => {
                                const chatInput = document.getElementById(`chat-input-${order.id}`);
                                chatInput?.focus();
                              }}
                            >
                              Правки
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right side: Chat and Mockups */}
                    <div className="flex flex-col h-[400px] bg-gray-50/30">
                      <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {order.messages?.length === 0 && (
                          <div className="text-center py-10 text-muted-foreground text-xs">
                            Здесь будет вестись обсуждение макетов.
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
                                    <div key={idx} className="rounded border overflow-hidden bg-gray-50 group relative cursor-zoom-in" onClick={() => setPreviewImage(url)}>
                                      <img src={url} alt="Эскиз" className="w-full h-24 object-contain" />
                                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                        <span className="text-[10px] bg-white/90 text-black px-1.5 py-0.5 rounded shadow flex items-center gap-1">
                                          <ImageIcon className="w-3 h-3" /> Просмотр
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                            <span className="text-[10px] text-muted-foreground mt-1">
                              {format(new Date(msg.createdAt), "HH:mm", { locale: ru })}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="p-3 bg-white border-t space-y-2">
                        <div className="flex gap-2">
                          <Textarea 
                            id={`chat-input-${order.id}`}
                            placeholder="Напишите сообщение..."
                            className="min-h-[40px] h-10 resize-none text-sm"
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
                        {(profile?.role === 'supplier' || profile?.role === 'admin' || profile?.role === 'designer') && (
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
                              <Button variant="outline" size="sm" className="w-full text-[10px] h-7 gap-2">
                                Прикрепить эскизы
                              </Button>
                            </ObjectUploader>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>
        ))}
        {orders?.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">
            Заказов не найдено.
          </div>
        )}
      </div>

      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-5xl p-0 overflow-hidden bg-black/95 border-0">
          <div className="relative w-full h-[80vh] flex items-center justify-center">
            {previewImage && (
              <img 
                src={previewImage} 
                alt="Просмотр макета" 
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

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    new: "bg-blue-100 text-blue-700",
    confirmed: "bg-purple-100 text-purple-700",
    processing: "bg-yellow-100 text-yellow-700",
    shipped: "bg-indigo-100 text-indigo-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
    design_ready: "bg-orange-100 text-orange-700",
    pending_approval: "bg-pink-100 text-pink-700",
    design_approved: "bg-emerald-100 text-emerald-700",
  };
  const labels: Record<string, string> = {
    new: "ФОТО ПОЛУЧЕНО",
    confirmed: "ПОДТВЕРЖДЕН",
    processing: "В РАБОТЕ",
    design_ready: "ЭСКИЗЫ ГОТОВЫ",
    pending_approval: "СОГЛАСОВАНИЕ",
    design_approved: "УТВЕРЖДЕНО",
    in_production: "В ПЕЧАТЬ",
    shipped: "ОТПРАВЛЕН",
    completed: "ЗАВЕРШЕН",
    cancelled: "ОТМЕНЕН",
  };
  return (
    <Badge variant="outline" className={`border-0 text-[10px] h-5 ${styles[status] || "bg-gray-100"}`}>
      {labels[status] || status.toUpperCase()}
    </Badge>
  );
}
