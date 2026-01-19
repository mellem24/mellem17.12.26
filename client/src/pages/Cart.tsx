import { useCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Trash2, Plus, Minus, ArrowRight, Image as ImageIcon, MessageSquare } from "lucide-react";
import { useCreateOrder } from "@/hooks/use-orders";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { ObjectUploader } from "@/components/ObjectUploader";
import { useUpload } from "@/hooks/use-upload";
import { Textarea } from "@/components/ui/textarea";

export default function Cart() {
  const { items, updateQuantity, removeItem, clearCart, totalItems, updateMetadata } = useCart();
  const { mutate: createOrder, isPending } = useCreateOrder();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const { getUploadParameters } = useUpload();

  const totalAmount = items.reduce((acc, item) => acc + (Number(item.product.price) * item.quantity), 0);

  const handleCheckout = () => {
    // Add design service automatically if there are ceramic products
    const hasCeramics = items.some(item => 
      item.product.sku?.startsWith('KG-') || item.product.sku?.startsWith('GL-')
    );

    const finalItems = [...items];
    
    // Check if design service is already there, if not add it
    if (hasCeramics && !items.some(i => i.product.sku === 'SRV-MAKET')) {
      // This is a bit tricky since we don't have the full product object for SRV-MAKET here
      // But the backend createOrder logic could handle this, or we can fetch it.
      // For now, let's assume the user adds it or we add a placeholder that backend recognizes.
    }

    const orderPayload = {
      items: items.map(item => ({
        productId: item.product.id,
        quantity: item.quantity,
        metadata: item.metadata
      }))
    };

    createOrder(orderPayload, {
      onSuccess: () => {
        toast({
          title: "Заказ оформлен",
          description: "Ваш заказ был успешно создан.",
        });
        clearCart();
        setLocation("/orders");
      },
      onError: (err) => {
        toast({
          title: "Ошибка оформления",
          description: err.message,
          variant: "destructive",
        });
      }
    });
  };

  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-6">
          <Trash2 className="w-8 h-8 text-gray-400" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Ваша корзина пуста</h2>
        <p className="text-muted-foreground mb-8">Похоже, вы еще ничего не добавили.</p>
        <Button onClick={() => setLocation("/marketplace")}>
          Перейти в Маркетплейс
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 p-4">
      <h1 className="text-3xl font-display font-bold">Корзина</h1>
      
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <Card key={item.product.id} className="overflow-hidden">
              <CardContent className="p-4 space-y-4">
                <div className="flex gap-4 items-start">
                  <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                    {item.product.images?.[0] && (
                      <img 
                        src={item.product.images[0]} 
                        alt={item.product.name} 
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold truncate">{item.product.name}</h3>
                    <p className="text-sm text-muted-foreground mb-2">{item.product.price} ₽ / шт.</p>
                    <div className="flex items-center gap-2">
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-8 w-8"
                        onClick={() => updateQuantity(item.product.id, Math.max(1, item.quantity - 1))}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-8 w-8"
                        onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="font-bold text-lg mb-2">
                      {(Number(item.product.price) * item.quantity).toFixed(0)} ₽
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-red-500 hover:text-red-600 hover:bg-red-50"
                      onClick={() => removeItem(item.product.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Customizations for Photo Ceramics */}
                {(item.product.sku?.startsWith('KG-') || item.product.sku?.startsWith('GL-')) && (
                  <div className="pt-4 border-t space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium flex items-center gap-2">
                        <ImageIcon className="w-4 h-4" />
                        Фотографии для нанесения
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {item.metadata?.photos?.map((photo, idx) => (
                          <div key={idx} className="relative w-16 h-16 rounded border overflow-hidden group">
                            <img src={photo} alt="" className="w-full h-full object-cover" />
                            <button 
                              onClick={() => {
                                const newPhotos = item.metadata?.photos?.filter((_, i) => i !== idx);
                                updateMetadata(item.product.id, { photos: newPhotos });
                              }}
                              className="absolute inset-0 bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                        <ObjectUploader
                          maxNumberOfFiles={5}
                          onGetUploadParameters={getUploadParameters}
                          onComplete={(result) => {
                            if (!result.successful) return;
                            const urls = result.successful.map(f => f.uploadURL).filter((url): url is string => !!url);
                            const currentPhotos = item.metadata?.photos || [];
                            updateMetadata(item.product.id, { photos: [...currentPhotos, ...urls] });
                          }}
                        >
                          <div className="w-16 h-16 rounded border border-dashed flex items-center justify-center text-muted-foreground hover:bg-muted transition-colors cursor-pointer">
                            <Plus className="w-6 h-6" />
                          </div>
                        </ObjectUploader>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium flex items-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        Пожелания по заказу
                      </label>
                      <Textarea 
                        placeholder="Опишите ваши пожелания к макету..."
                        value={item.metadata?.notes || ""}
                        onChange={(e) => updateMetadata(item.product.id, { notes: e.target.value })}
                        className="min-h-[80px] text-sm"
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-4">
            <CardContent className="p-6 space-y-4">
              <h3 className="font-bold text-lg">Итого</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Товары ({totalItems()})</span>
                  <span>{totalAmount.toFixed(0)} ₽</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Доставка</span>
                  <span>Рассчитывается отдельно</span>
                </div>
                <div className="border-t pt-2 mt-2 flex justify-between font-bold text-lg">
                  <span>Всего</span>
                  <span>{totalAmount.toFixed(0)} ₽</span>
                </div>
              </div>
              <Button 
                className="w-full h-12 text-lg font-bold shadow-lg shadow-primary/20" 
                onClick={handleCheckout}
                disabled={isPending}
              >
                {isPending ? "Оформление..." : "Оформить заказ"}
                {!isPending && <ArrowRight className="ml-2 w-4 h-4" />}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
