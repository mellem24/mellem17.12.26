import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, ShieldCheck, Truck, BarChart3 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function Landing() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showTestLogin, setShowTestLogin] = useState(false);
  const { toast } = useToast();

  const handleTestLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await fetch("/api/login-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      
      if (res.ok) {
        window.location.href = "/";
      } else {
        const data = await res.json();
        toast({
          variant: "destructive",
          title: "Ошибка входа",
          description: data.message || "Неверный логин или пароль",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: "Не удалось подключиться к серверу",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Navbar */}
      <header className="fixed w-full bg-white/80 backdrop-blur-md z-50 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <span className="font-display font-extrabold text-2xl text-primary tracking-tight">Mellem</span>
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              className="font-semibold"
              onClick={() => setShowTestLogin(true)}
            >
              Войти
            </Button>
            <a href="/api/login">
              <Button size="lg" className="font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all">
                Регистрация
              </Button>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 pt-32 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 animate-enter">
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-display font-bold text-foreground leading-[1.1]">
                Будущее <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-600">
                  B2B торговли
                </span>
              </h1>
              <p className="text-xl text-muted-foreground leading-relaxed max-w-lg">
                Mellem объединяет премиальных поставщиков с проверенными профессиональными покупателями. 
                Оптимизируйте закупки, управляйте заказами и развивайте свой бизнес безопасно.
              </p>
              
              {!showTestLogin ? (
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  <a href="/api/login">
                    <Button size="lg" className="w-full sm:w-auto h-14 px-8 text-lg rounded-2xl">
                      Войти через Replit <ArrowRight className="ml-2 w-5 h-5" />
                    </Button>
                  </a>
                  <Button 
                    variant="outline" 
                    size="lg" 
                    className="w-full sm:w-auto h-14 px-8 text-lg rounded-2xl border-2"
                    onClick={() => setShowTestLogin(true)}
                  >
                    Тестовый вход
                  </Button>
                </div>
              ) : (
                <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100 shadow-sm max-w-md animate-in fade-in slide-in-from-bottom-4 duration-300">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-lg">Тестовый вход</h3>
                    <Button variant="ghost" size="sm" onClick={() => setShowTestLogin(false)}>Отмена</Button>
                  </div>
                  <form onSubmit={handleTestLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="username">Логин (покупатель/поставщик/дизайнер/админ)</Label>
                      <Input
                        id="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="покупатель"
                        required
                        className="bg-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password">Пароль</Label>
                      <Input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="1234"
                        required
                        className="bg-white"
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={isLoading}
                    >
                      {isLoading ? "Вход..." : "Войти"}
                    </Button>
                    <p className="text-xs text-muted-foreground text-center">Пароль для всех аккаунтов: 1234</p>
                  </form>
                </div>
              )}
              
              <div className="flex items-center gap-6 pt-8 text-sm font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-primary" />
                  Проверенные партнеры
                </div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  Умная аналитика
                </div>
              </div>
            </div>

            <div className="relative hidden lg:block">
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-transparent rounded-[3rem] blur-3xl -z-10" />
              <div className="relative rounded-[2rem] overflow-hidden border border-gray-200 shadow-2xl shadow-gray-200/50 bg-white">
                <img 
                  src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80" 
                  alt="Modern B2B Platform" 
                  className="w-full h-auto object-cover opacity-90 hover:scale-105 transition-transform duration-700"
                />
                
                <div className="absolute bottom-8 left-8 right-8 bg-white/90 backdrop-blur-xl p-6 rounded-2xl border border-white/50 shadow-lg">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-bold">ДП</div>
                    <div>
                      <div className="font-bold text-gray-900">Новый заказ #4291</div>
                      <div className="text-sm text-gray-500">Только что получен от ООО "ТехКорп"</div>
                    </div>
                    <div className="ml-auto font-bold text-primary">12 450.00 ₽</div>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-primary w-3/4 rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Features Grid */}
      <section className="bg-gray-50 py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-display font-bold mb-4">Создано для профессионалов</h2>
            <p className="text-lg text-muted-foreground">Все, что вам нужно для управления сложными B2B отношениями на одной интуитивно понятной платформе.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: ShieldCheck, title: "Проверенная сеть", desc: "Доступ к курируемому сообществу проверенных поставщиков и покупателей." },
              { icon: Truck, title: "Отслеживание заказов", desc: "Обновления статуса выполнения и отслеживание доставки в реальном времени." },
              { icon: BarChart3, title: "Бизнес-аналитика", desc: "Детальная отчетность о расходах, показателях продаж и тенденциях." }
            ].map((feature, i) => (
              <div key={i} className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-6">
                  <feature.icon className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      
      <footer className="bg-white border-t border-gray-100 py-12">
        <div className="max-w-7xl mx-auto px-4 text-center text-muted-foreground">
          <p>© 2024 Mellem B2B Marketplace. Все права защищены.</p>
        </div>
      </footer>
    </div>
  );
}
