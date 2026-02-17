import { useAuth } from "@/hooks/use-auth";
import { useCurrentProfile, useUpdateProfile } from "@/hooks/use-profiles";
import { useOrders } from "@/hooks/use-orders";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProfileSchema } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, User, Building, Phone, MapPin, Save, DollarSign, History, ArrowUpRight, CheckCircle2, Clock, X, PhoneCall } from "lucide-react";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { BookingCalendar } from "@/components/BookingCalendar";
import { useBookings } from "@/hooks/use-bookings";

const profileSchema = insertProfileSchema.extend({
  firstName: z.string().min(1, "Имя обязательно"),
  lastName: z.string().min(1, "Фамилия обязательна"),
});

export default function Profile() {
  const { user } = useAuth();
  const { data: profile, isLoading: loadingProfile } = useCurrentProfile();
  const { data: orders } = useOrders();
  const { mutate: updateProfile, isPending: updatingProfile } = useUpdateProfile();
  const { data: myBookings, isLoading: loadingBookings } = useBookings();
  const { toast } = useToast();

  const { data: withdrawalsHistory, isLoading: loadingWithdrawals } = useQuery({
    queryKey: ["/api/withdrawals"],
    queryFn: async () => {
      const res = await fetch("/api/withdrawals", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch withdrawals");
      return res.json();
    },
    enabled: !!profile,
  });

  const { mutate: requestWithdrawal, isPending: requestingWithdrawal } = useMutation({
    mutationFn: async (amount: number) => {
      const res = await apiRequest("POST", "/api/withdrawals", { amount });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/withdrawals"] });
      toast({ title: "Запрос отправлен", description: "Ваша заявка на вывод средств принята в обработку." });
    },
    onError: (err: Error) => {
      toast({ title: "Ошибка", description: err.message, variant: "destructive" });
    }
  });

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    values: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      businessName: profile?.businessName || "",
      contactPhone: profile?.contactPhone || "",
      address: profile?.address || "",
      role: profile?.role || "buyer",
      status: profile?.status || "pending",
      tin: profile?.tin || "",
    },
  });

  const onSubmit = (data: z.infer<typeof profileSchema>) => {
    updateProfile(data, {
      onSuccess: () => {
        toast({ title: "Профиль обновлен", description: "Ваши изменения успешно сохранены." });
      },
      onError: (error: any) => {
        toast({ title: "Ошибка обновления", description: error.message, variant: "destructive" });
      }
    });
  };

  if (loadingProfile) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const completedOrders = orders?.filter(o => ['design_approved', 'completed'].includes(o.status)) || [];
  const balance = completedOrders.reduce((sum: number, o: any) => sum + Number(o.totalAmount), 0);

  const showWithdrawButton = profile?.role === 'designer' || profile?.role === 'supplier';
  const balanceLabel = profile?.role === 'buyer' ? "Ваш счет" : "Ваш баланс";
  const balanceDescription = profile?.role === 'buyer' 
    ? "Средства для оплаты заказов" 
    : "Доступно к выводу за выполненные заказы";

  return (
    <div className="max-w-5xl mx-auto space-y-8 p-4 md:p-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-display font-bold">Личный кабинет</h1>
          <p className="text-muted-foreground">Управляйте вашим профилем и финансами</p>
        </div>
        <Badge variant="outline" className="px-4 py-1 text-sm rounded-full bg-primary/5 text-primary border-primary/20">
          ID: {user?.id}
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <BookingCalendar />

          <Card className="border-none shadow-sm bg-white overflow-hidden">
            <CardHeader className="border-b bg-muted/30">
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="w-5 h-5 text-primary" /> Личные данные
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Имя</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Фамилия</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-6 pt-4 border-t">
                    <h3 className="font-bold text-lg flex items-center gap-2">
                      <Building className="w-5 h-5 text-primary" /> Информация о бизнесе
                    </h3>
                    
                    <FormField
                      control={form.control}
                      name="businessName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Название компании</FormLabel>
                          <FormControl><Input {...field} value={field.value || ""} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="contactPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2"><Phone className="w-4 h-4" /> Телефон</FormLabel>
                            <FormControl><Input {...field} value={field.value || ""} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="tin"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>ИНН</FormLabel>
                            <FormControl><Input {...field} value={field.value || ""} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2"><MapPin className="w-4 h-4" /> Адрес</FormLabel>
                          <FormControl><Input {...field} value={field.value || ""} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="pt-6 border-t flex justify-end">
                    <Button type="submit" disabled={updatingProfile} className="px-8 shadow-lg shadow-primary/20">
                      {updatingProfile ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                      Сохранить изменения
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-8">
          <Card className="border-none shadow-lg bg-primary text-primary-foreground overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wider opacity-80 flex items-center gap-2">
                <DollarSign className="w-4 h-4" /> {balanceLabel}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="text-4xl font-display font-bold">
                  {balance.toLocaleString()} ₽
                </div>
                <p className="text-xs opacity-70 mt-1">{balanceDescription}</p>
              </div>
              {showWithdrawButton ? (
                <Button 
                  onClick={() => requestWithdrawal(balance)}
                  disabled={balance <= 0 || requestingWithdrawal}
                  className="w-full bg-white text-primary hover:bg-white/90 font-bold h-12 rounded-xl"
                >
                  {requestingWithdrawal ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ArrowUpRight className="w-4 h-4 mr-2" />}
                  Вывести средства
                </Button>
              ) : (
                <Button 
                  className="w-full bg-white text-primary hover:bg-white/90 font-bold h-12 rounded-xl"
                  onClick={() => toast({ title: "Пополнение счета", description: "Функционал пополнения счета будет доступен в ближайшее время." })}
                >
                  <ArrowUpRight className="w-4 h-4 mr-2 rotate-180" /> Пополнить счет
                </Button>
              )}
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-white overflow-hidden">
            <CardHeader className="border-b bg-muted/30 py-4 px-6">
              <CardTitle className="text-base flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-primary" /> Предстоящие звонки
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y max-h-[300px] overflow-y-auto">
                {loadingBookings ? (
                  <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
                ) : !myBookings || myBookings.length === 0 ? (
                  <div className="p-8 text-center text-sm text-muted-foreground">Нет запланированных звонков</div>
                ) : (
                  myBookings.map((b: any) => (
                    <div key={b.id} className="p-4 space-y-1 hover:bg-muted/5 transition-colors">
                      <div className="flex justify-between items-start">
                        <p className="font-bold text-sm">{format(new Date(b.date), "d MMMM", { locale: ru })}</p>
                        <Badge variant="outline" className="text-[10px]">{b.timeSlot}</Badge>
                      </div>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold">{b.status === 'confirmed' ? 'Подтвержден' : b.status}</p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-white overflow-hidden">
            <CardHeader className="border-b bg-muted/30 py-4 px-6">
              <CardTitle className="text-base flex items-center gap-2">
                <History className="w-4 h-4 text-primary" /> {profile?.role === 'buyer' ? "История транзакций" : "История выплат"}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y max-h-[300px] overflow-y-auto">
                {loadingWithdrawals ? (
                  <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
                ) : !withdrawalsHistory || withdrawalsHistory.length === 0 ? (
                  <div className="p-8 text-center text-sm text-muted-foreground">История пуста</div>
                ) : (
                  withdrawalsHistory.map((w: any) => (
                    <div key={w.id} className="p-4 flex items-center justify-between hover:bg-muted/5 transition-colors">
                      <div className="space-y-1">
                        <p className="font-bold text-sm">{Number(w.amount).toLocaleString()} ₽</p>
                        <p className="text-[10px] text-muted-foreground">
                          {format(new Date(w.createdAt), "d MMM, HH:mm", { locale: ru })}
                        </p>
                      </div>
                      <div className={`h-6 w-6 rounded-full flex items-center justify-center ${
                        w.status === 'completed' ? 'bg-green-100 text-green-600' : 
                        w.status === 'rejected' ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'
                      }`}>
                        {w.status === 'completed' ? <CheckCircle2 className="w-3.5 h-3.5" /> : 
                         w.status === 'rejected' ? <X className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
