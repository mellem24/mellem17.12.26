import { useProducts, useCategories } from "@/hooks/use-products";
import { useCart } from "@/hooks/use-cart";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, ShoppingCart, Loader2, Info } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

export default function Marketplace() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("");
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const { data: products, isLoading } = useProducts({ search, categoryId: category });
  const { data: categories } = useCategories();
  const addItem = useCart(state => state.addItem);
  const { toast } = useToast();

  const handleAddToCart = (product: any) => {
    addItem(product);
    toast({
      title: "Добавлено в корзину",
      description: `${product.name} добавлен в вашу корзину.`,
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <h1 className="text-3xl font-display font-bold">Маркетплейс</h1>
        <div className="flex w-full md:w-auto gap-2">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Поиск товаров..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        <Button 
          variant={category === "" ? "default" : "outline"} 
          onClick={() => setCategory("")}
          className="rounded-full"
        >
          Все
        </Button>
        {categories?.map((cat) => (
          <Button 
            key={cat.id}
            variant={category === String(cat.id) ? "default" : "outline"}
            onClick={() => setCategory(String(cat.id))}
            className="rounded-full"
          >
            {cat.name}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products?.map((product: any) => (
            <Card 
              key={product.id} 
              className="group overflow-hidden border-border/60 hover:shadow-xl transition-all duration-300 cursor-pointer"
              onClick={() => setSelectedProduct(product)}
            >
              <div className="aspect-square bg-gray-100 relative overflow-hidden">
                {product.images && product.images[0] ? (
                  <img 
                    src={product.images[0]} 
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground bg-secondary/30">
                    Нет фото
                  </div>
                )}
                
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                  <Button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddToCart(product);
                    }} 
                    className="rounded-full gap-2"
                  >
                    <ShoppingCart className="w-4 h-4" /> В корзину
                  </Button>
                </div>
              </div>
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg leading-tight line-clamp-1">{product.name}</h3>
                  <Badge variant="secondary" className="font-mono flex-shrink-0">{product.price} ₽</Badge>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2 h-10 mb-3">{product.description}</p>
                
                <div className="space-y-1.5 border-t pt-3">
                  {product.sku && (
                    <div className="flex justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
                      <span>Артикул</span>
                      <span className="font-semibold text-foreground">{product.sku}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
                    <span>Материал</span>
                    <span className="font-semibold text-foreground">{(product as any).metadata?.material || 'Керамогранит'}</span>
                  </div>
                  <div className="flex justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
                    <span>Размер</span>
                    <span className="font-semibold text-foreground">{(product as any).metadata?.size || '13х18'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Product Detail Modal */}
      <Dialog open={!!selectedProduct} onOpenChange={() => setSelectedProduct(null)}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-background">
          {selectedProduct && (
            <div className="grid md:grid-cols-2">
              <div className="aspect-square bg-muted flex items-center justify-center">
                {selectedProduct.images && selectedProduct.images[0] ? (
                  <img 
                    src={selectedProduct.images[0]} 
                    alt={selectedProduct.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-muted-foreground">Нет фото</div>
                )}
              </div>
              <div className="p-8 flex flex-col h-full">
                <DialogHeader className="mb-6">
                  <div className="flex justify-between items-start mb-2">
                    <DialogTitle className="text-3xl font-display font-bold">{selectedProduct.name}</DialogTitle>
                    <Badge variant="secondary" className="text-xl font-mono py-1 px-3">
                      {selectedProduct.price} ₽
                    </Badge>
                  </div>
                  <DialogDescription className="text-base text-muted-foreground leading-relaxed">
                    {selectedProduct.description}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 flex-1">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg bg-muted/50">
                      <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Артикул</div>
                      <div className="font-bold">{selectedProduct.sku || 'N/A'}</div>
                    </div>
                    <div className="p-4 rounded-lg bg-muted/50">
                      <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Материал</div>
                      <div className="font-bold">{(selectedProduct as any).metadata?.material || 'Керамогранит'}</div>
                    </div>
                    <div className="p-4 rounded-lg bg-muted/50">
                      <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Размер</div>
                      <div className="font-bold">{(selectedProduct as any).metadata?.size || '13х18'}</div>
                    </div>
                  </div>

                  <div className="pt-4 border-t">
                    <h4 className="font-bold mb-2 flex items-center gap-2">
                      <Info className="w-4 h-4 text-primary" />
                      Особенности
                    </h4>
                    <ul className="text-sm space-y-2 text-muted-foreground">
                      <li>• Стойкость к погодным условиям</li>
                      <li>• Гарантия на изображение 50 лет</li>
                      <li>• Возможность заказа индивидуальной ретуши</li>
                    </ul>
                  </div>
                </div>

                <DialogFooter className="mt-8 flex gap-3 sm:justify-start">
                  <Button 
                    className="flex-1 h-12 text-lg font-bold shadow-lg shadow-primary/20"
                    onClick={() => {
                      handleAddToCart(selectedProduct);
                      setSelectedProduct(null);
                    }}
                  >
                    <ShoppingCart className="w-5 h-5 mr-2" /> Добавить в корзину
                  </Button>
                </DialogFooter>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
