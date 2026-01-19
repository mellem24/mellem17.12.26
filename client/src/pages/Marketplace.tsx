import { useProducts, useCategories } from "@/hooks/use-products";
import { useCart } from "@/hooks/use-cart";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, ShoppingCart, Loader2 } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function Marketplace() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("");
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
            <Card key={product.id} className="group overflow-hidden border-border/60 hover:shadow-xl transition-all duration-300">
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
                
                {/* Accent Size Badge (XS, S, M, L, XL, etc) */}
                <div className="absolute top-2 left-2 z-10">
                  <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center text-xs font-bold border-2 border-white uppercase">
                    {(product as any).metadata?.sizeLabel || (product.sku?.includes('XS') ? 'XS' : product.sku?.includes('XL') ? 'XL' : product.sku?.includes('XXL') ? 'XXL' : product.sku?.includes('S') ? 'S' : product.sku?.includes('M') ? 'M' : product.sku?.includes('L') ? 'L' : 'M')}
                  </div>
                </div>

                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                  <Button onClick={() => handleAddToCart(product)} className="rounded-full gap-2">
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
    </div>
  );
}
