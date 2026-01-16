import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, ShieldCheck, Truck, BarChart3 } from "lucide-react";
import heroImage from "@/assets/hero-placeholder.svg"; // Fallback if no image

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Navbar */}
      <header className="fixed w-full bg-white/80 backdrop-blur-md z-50 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <span className="font-display font-extrabold text-2xl text-primary tracking-tight">Mellem</span>
          <div className="flex items-center gap-4">
            <a href="/api/login">
              <Button size="lg" className="font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all">
                Sign In / Register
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
                The Future of <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-600">
                  B2B Commerce
                </span>
              </h1>
              <p className="text-xl text-muted-foreground leading-relaxed max-w-lg">
                Mellem connects premium suppliers with verified professional buyers. 
                Streamline your procurement, manage orders, and grow your business securely.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <a href="/api/login">
                  <Button size="xl" className="w-full sm:w-auto h-14 px-8 text-lg rounded-2xl">
                    Get Started <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </a>
                <Button variant="outline" size="xl" className="w-full sm:w-auto h-14 px-8 text-lg rounded-2xl border-2">
                  View Demo
                </Button>
              </div>
              
              <div className="flex items-center gap-6 pt-8 text-sm font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-primary" />
                  Verified Partners
                </div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  Smart Analytics
                </div>
              </div>
            </div>

            <div className="relative hidden lg:block">
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-transparent rounded-[3rem] blur-3xl -z-10" />
              {/* Abstract dashboard representation */}
              <div className="relative rounded-[2rem] overflow-hidden border border-gray-200 shadow-2xl shadow-gray-200/50 bg-white">
                {/* Use a placeholder or Unsplash image */}
                {/* business meeting office modern */}
                <img 
                  src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80" 
                  alt="Modern B2B Platform" 
                  className="w-full h-auto object-cover opacity-90 hover:scale-105 transition-transform duration-700"
                />
                
                {/* Floating UI Card Element */}
                <div className="absolute bottom-8 left-8 right-8 bg-white/90 backdrop-blur-xl p-6 rounded-2xl border border-white/50 shadow-lg">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-bold">JD</div>
                    <div>
                      <div className="font-bold text-gray-900">New Order #4291</div>
                      <div className="text-sm text-gray-500">Just received from TechCorp Inc.</div>
                    </div>
                    <div className="ml-auto font-bold text-primary">$12,450.00</div>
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
            <h2 className="text-3xl font-display font-bold mb-4">Built for Professionals</h2>
            <p className="text-lg text-muted-foreground">Everything you need to manage complex B2B relationships in one intuitive platform.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: ShieldCheck, title: "Verified Network", desc: "Access a curated community of vetted suppliers and buyers." },
              { icon: Truck, title: "Order Tracking", desc: "Real-time updates on fulfillment status and delivery tracking." },
              { icon: BarChart3, title: "Business Insights", desc: "Detailed reporting on spending, sales performance, and trends." }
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
          <p>© 2024 Mellem B2B Marketplace. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
