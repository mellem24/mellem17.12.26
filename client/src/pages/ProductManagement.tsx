import { useProducts, useCreateProduct, useDeleteProduct, useCategories } from "@/hooks/use-products";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProductSchema } from "@shared/schema";
import { z } from "zod";
import { Plus, Trash2, Package, Ruler, Hammer, Tag, DollarSign, ListOrdered, Info, AlertCircle } from "lucide-react";
import { useCurrentProfile } from "@/hooks/use-profiles";
import { ObjectUploader } from "@/components/ObjectUploader";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";

// Frontend form schema can be loose or strict, generally matches insertSchema
// Need to handle decimal string for price and include metadata
const productFormSchema = insertProductSchema.extend({
  price: z.string().refine(val => !isNaN(Number(val)), "Должно быть числом"),
  categoryId: z.coerce.number(), // Ensure number from select
  metadata: z.object({
    material: z.string().min(1, "Укажите материал"),
    size: z.string().min(1, "Укажите размер"),
  }).optional(),
});

export default function ProductManagement() {
  const { data: profile } = useCurrentProfile();
  const supplierId = profile?.role === "admin" ? undefined : profile?.userId;
  const { data: products, isLoading, error } = useProducts({ supplierId });
  const { mutate: deleteProduct } = useDeleteProduct();
  const { toast } = useToast();

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h2 className="text-xl font-bold">Ошибка доступа</h2>
        <p className="text-muted-foreground">У вас недостаточно прав для просмотра этого раздела или произошла ошибка загрузки.</p>
      </div>
    );
  }

  const handleDelete = (id: number) => {
    if (confirm("Вы уверены, что хотите удалить этот товар?")) {
      deleteProduct(id, {
        onSuccess: () => toast({ title: "Товар удален" })
      });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">Управление товарами</h1>
          <p className="text-muted-foreground">Добавляйте и редактируйте ваш каталог товаров</p>
        </div>
        <ProductDialog />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          Array(3).fill(0).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <div className="aspect-square bg-muted rounded-t-xl" />
              <CardContent className="p-4 space-y-2">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-4 bg-muted rounded w-1/2" />
              </CardContent>
            </Card>
          ))
        ) : products?.length === 0 ? (
          <div className="col-span-full text-center py-20 bg-muted/30 rounded-2xl border-2 border-dashed border-muted">
            <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium">Товары не найдены</h3>
            <p className="text-muted-foreground">Начните с добавления вашего первого товара.</p>
          </div>
        ) : (
          products?.map((product) => (
            <Card key={product.id} className="group overflow-hidden border-border/60 hover:shadow-lg transition-all duration-300">
              <div className="aspect-square bg-muted relative overflow-hidden">
                {product.images && product.images[0] ? (
                  <img 
                    src={product.images[0]} 
                    alt={product.name} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    Нет фото
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <Button 
                    variant="destructive" 
                    size="icon" 
                    className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity" 
                    onClick={() => handleDelete(product.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg line-clamp-1">{product.name}</h3>
                  <Badge variant="secondary" className="font-mono">{product.price} ₽</Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-4 text-[11px] uppercase tracking-wider text-muted-foreground border-t pt-3">
                  <div className="flex items-center gap-1.5">
                    <Hammer className="w-3 h-3" />
                    <span className="truncate">{(product as any).metadata?.material || 'Керамогранит'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Ruler className="w-3 h-3" />
                    <span className="truncate">{(product as any).metadata?.size || '13х18'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

function ProductDialog() {
  const { mutate, isPending } = useCreateProduct();
  const { data: categories } = useCategories();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);

  const form = useForm<z.infer<typeof productFormSchema>>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      description: "",
      price: "",
      minOrderQuantity: 1,
      sku: "",
      categoryId: undefined,
      metadata: {
        material: "Керамогранит",
        size: "13х18",
      }
    }
  });

  const onSubmit = (data: z.infer<typeof productFormSchema>) => {
    mutate({ ...data, images: uploadedImages }, {
      onSuccess: () => {
        toast({ title: "Товар успешно создан" });
        setOpen(false);
        form.reset();
        setUploadedImages([]);
      },
      onError: (err) => toast({ title: "Ошибка создания товара", description: err.message, variant: "destructive" })
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="shadow-lg shadow-primary/20"><Plus className="w-4 h-4 mr-2" /> Добавить товар</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="text-2xl font-display font-bold">Новый товар</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2"><Tag className="w-4 h-4" /> Название товара</FormLabel>
                      <FormControl><Input placeholder="Например: Плитка овальная" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="categoryId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Категория</FormLabel>
                      <Select onValueChange={(val) => field.onChange(Number(val))} value={field.value ? String(field.value) : undefined}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Выберите категорию" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories?.map((cat) => (
                            <SelectItem key={cat.id} value={String(cat.id)}>{cat.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2"><DollarSign className="w-4 h-4" /> Цена (₽)</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="minOrderQuantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2"><ListOrdered className="w-4 h-4" /> Мин. заказ</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            value={field.value ?? 1} 
                            onChange={e => field.onChange(e.target.value === "" ? 1 : Number(e.target.value))} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <div className="space-y-6">
                <div className="p-4 rounded-xl bg-muted/50 space-y-4">
                  <h4 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                    <Info className="w-4 h-4 text-primary" /> Характеристики
                  </h4>
                  <FormField
                    control={form.control}
                    name="metadata.material"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Материал</FormLabel>
                        <FormControl><Input className="h-8 text-sm" {...field} value={field.value ?? ""} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="metadata.size"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Размер</FormLabel>
                        <FormControl><Input className="h-8 text-sm" {...field} value={field.value ?? ""} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="sku"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Артикул</FormLabel>
                        <FormControl><Input className="h-8 text-sm" {...field} value={field.value || ""} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Описание</FormLabel>
                  <FormControl><Textarea rows={3} placeholder="Описание товара и его особенностей..." {...field} value={field.value || ""} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-3">
              <FormLabel>Изображения</FormLabel>
              <div className="flex gap-3 flex-wrap">
                {uploadedImages.map((url, i) => (
                  <div key={i} className="w-24 h-24 rounded-xl overflow-hidden border-2 border-border relative group">
                    <img src={url} className="w-full h-full object-cover" alt="upload" />
                    <Button 
                      variant="destructive" 
                      size="icon" 
                      className="absolute inset-0 m-auto w-8 h-8 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => setUploadedImages(prev => prev.filter((_, idx) => idx !== i))}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                <ObjectUploader
                  onGetUploadParameters={async (file) => {
                    const res = await fetch("/api/uploads/request-url", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        name: file.name,
                        size: file.size,
                        contentType: file.type,
                      }),
                    });
                    const { uploadURL, objectPath } = await res.json();
                    return {
                      method: "PUT",
                      url: uploadURL,
                      headers: { "Content-Type": file.type },
                      onSuccess: () => {
                        const finalUrl = `https://storage.googleapis.com/${import.meta.env.VITE_OBJECT_STORAGE_BUCKET}/${objectPath}`;
                        setUploadedImages(prev => [...prev, finalUrl]);
                      }
                    };
                  }}
                  onComplete={() => {
                    toast({ title: "Файлы загружены" });
                  }}
                >
                   <div className="w-24 h-24 border-2 border-dashed border-muted-foreground/25 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-primary/5 text-muted-foreground hover:text-primary transition-all">
                     <Plus className="w-6 h-6 mb-1" />
                     <span className="text-[10px] font-medium uppercase tracking-tighter">Загрузить</span>
                   </div>
                </ObjectUploader>
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button type="submit" className="w-full h-12 text-lg font-bold shadow-lg shadow-primary/20" disabled={isPending}>
                {isPending ? "Создание..." : "Создать товар"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
