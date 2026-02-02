import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, TrendingUp, Package, Clock, MessageSquare, ArrowRight, AlertCircle, ShoppingBag } from "lucide-react";
import { useCurrentProfile } from "@/hooks/use-profiles";
import { useAuth } from "@/hooks/use-auth";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: profile } = useCurrentProfile();
  const { data: stats, isLoading } = useQuery({
    queryKey: [api.orders.getStats.path],
    enabled: !!profile && (profile.role === "supplier" || profile.role === "admin"),
    queryFn: async () => {
      const res = await fetch(api.orders.getStats.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    }
  });

  if (!profile) return null;

  if (profile.role === "buyer") {
    return (
      <div className="p-8 space-y-8">
        <h1 className="text-3xl font-display font-bold">Добро пожаловать, {user?.firstName}!</h1>
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="hover-elevate">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5 text-primary" />
                Каталог товаров
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">Просмотрите наш ассортимент ритуальных товаров и услуг.</p>
              <Link href="/marketplace">
                <Button variant="outline" className="w-full gap-2">
                  Перейти в магазин <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
          <Card className="hover-elevate">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                Мои заказы
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">Отслеживайте статус ваших текущих заказов и историю покупок.</p>
              <Link href="/orders">
                <Button variant="outline" className="w-full gap-2">
                  Список заказов <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isLoading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <div className="p-8 space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Панель управления</h1>
          <p className="text-muted-foreground">Обзор ваших продаж и активности за последнее время</p>
        </div>
        {(profile?.role === "supplier" || profile?.role === "admin") && (
          <Link href="/products">
            <Button className="shadow-lg shadow-primary/20">
              Добавить товар
            </Button>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-primary text-primary-foreground shadow-lg border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium opacity-80 uppercase tracking-wider">Общая выручка</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats?.totalRevenue.toLocaleString()} ₽</div>
            <p className="text-xs opacity-70 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              За все время
            </p>
          </CardContent>
        </Card>
        <Card className="shadow-md border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Всего заказов</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats?.ordersCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Оформлено покупателями</p>
          </CardContent>
        </Card>
        <Card className="shadow-md border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">В работе</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary">{stats?.pendingOrdersCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Требуют внимания</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="shadow-md border-border/60">
          <CardHeader>
            <CardTitle className="text-lg">Динамика заказов</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px] w-full flex items-end gap-2 pb-4 pt-6">
               {stats?.dailyStats.slice(-14).map((day: any, i: number) => (
                 <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
                   <div 
                     className="w-full bg-primary/20 rounded-t-sm group-hover:bg-primary/40 transition-colors relative"
                     style={{ height: `${(day.count / (Math.max(...stats.dailyStats.map((d: any) => d.count)) || 1)) * 100}%` }}
                   >
                     {day.count > 0 && (
                       <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity bg-foreground text-background px-1 rounded">
                         {day.count}
                       </div>
                     )}
                   </div>
                   <span className="text-[10px] text-muted-foreground rotate-45 origin-left whitespace-nowrap">
                     {format(new Date(day.date), "dd.MM")}
                   </span>
                 </div>
               ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md border-border/60">
          <CardHeader>
            <CardTitle className="text-lg">Последняя активность</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/60">
              {stats?.recentActivity.map((activity: any) => (
                <Link key={activity.id} href="/orders">
                  <a className="flex items-start gap-4 p-4 hover:bg-muted/30 transition-colors">
                    <div className={`mt-1 p-2 rounded-full ${activity.type === 'message' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'}`}>
                      {activity.type === 'message' ? <MessageSquare className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none text-foreground">
                        Заказ #{activity.orderId}
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {activity.content}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {format(new Date(activity.createdAt), "HH:mm, d MMMM", { locale: ru })}
                      </p>
                    </div>
                  </a>
                </Link>
              ))}
              {stats?.recentActivity.length === 0 && (
                <div className="p-8 text-center text-muted-foreground text-sm">
                  Активности пока нет
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
