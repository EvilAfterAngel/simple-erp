import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  ShoppingBag,
  CreditCard,
  Users,
  Receipt,
  RefreshCw,
  Package,
  BarChart3,
  ShieldCheck,
  FileText,
  ArrowRight,
  CheckCircle,
  TrendingUp,
  Zap,
} from "lucide-react";

// Feature list data
const posFeatures = [
  {
    icon: ShoppingBag,
    title: "Smart Invoicing & Checkout",
    description: "Create professional invoices in seconds with automated calculations for tax, VAT, and discounts. Supports multiple payment methods.",
    color: "text-blue-500",
  },
  {
    icon: Users,
    title: "Customer Management",
    description: "Track customer balances, purchase history, and contact details. Manage loyalty programs and customer relationships.",
    color: "text-green-500",
  },
  {
    icon: RefreshCw,
    title: "Returns & Exchanges",
    description: "Streamlined workflow for returns, exchanges, and refunds with manager approval and automatic inventory adjustments.",
    color: "text-yellow-500",
  },
  {
    icon: Package,
    title: "Delivery Management",
    description: "Track delivery status, manage delivery charges, and coordinate with warehouse teams through integrated challan system.",
    color: "text-purple-500",
  },
];

const workflowStages = [
  {
    title: "Quotation to Invoice",
    description: "Convert approved quotations directly to invoices with one click.",
    icon: FileText,
  },
  {
    title: "Real-Time Inventory Check",
    description: "Verify stock availability at checkout with live warehouse data.",
    icon: ShieldCheck,
  },
  {
    title: "Multi-Payment Support",
    description: "Accept cash, card, mobile payments, and credit sales seamlessly.",
    icon: CreditCard,
  },
  {
    title: "Advanced Reporting",
    description: "Generate sales reports, customer analytics, and performance metrics.",
    icon: BarChart3,
  },
];

const customerBenefits = [
  "Track customer purchase history and preferences",
  "Manage customer credit and payment terms",
  "Automated payment reminders and follow-ups",
  "Customer loyalty and reward programs",
  "Quick customer lookup at checkout",
];

export default function PointOfSaleLandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground w-full">
      {/* Navigation */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center justify-between">
          <Link href="/" className="flex items-center space-x-2">
            <ShoppingBag className="h-6 w-6 text-primary" />
            <span className="font-bold text-lg">LANIAKEA POS</span>
          </Link>
          <nav className="hidden md:flex items-center space-x-6">
            <Link href="#features" className="text-sm font-medium hover:text-primary">
              Features
            </Link>
            <Link href="#workflow" className="text-sm font-medium hover:text-primary">
              Workflow
            </Link>
            <Link href="#testimonials" className="text-sm font-medium hover:text-primary">
              Testimonials
            </Link>
            <Link href="/login" className="text-sm font-medium hover:text-primary">
              Login
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow py-12 px-4 sm:py-20 lg:py-24 w-full">
        <div className="container mx-auto space-y-20">
          
          {/* 1. Hero Section */}
          <section className="text-center max-w-4xl mx-auto space-y-6">
            <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
              <Zap className="mr-2 h-4 w-4" />
              Modern Retail Solution
            </span>
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight">
              Streamline Your Retail Operations
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto">
              LANIAKEA POS provides a complete retail management system—from checkout and customer management to returns, exchanges, and real-time inventory sync.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
              <Button size="lg" className="h-12 text-lg group">
                Book a Demo <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button size="lg" variant="outline" className="h-12 text-lg" asChild>
                <Link href="#features">Explore Features</Link>
              </Button>
            </div>
          </section>

          {/* 2. Core POS Features */}
          <section id="features" className="py-12">
            <div className="text-center mb-12 space-y-3">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Complete Point of Sale Solution
              </h2>
              <p className="text-lg text-muted-foreground">
                Everything you need to run your retail business efficiently
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              {posFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <Card key={index} className="flex flex-col h-full hover:shadow-2xl transition-shadow duration-500 border-2 border-transparent hover:border-primary/50">
                    <CardHeader className="flex-grow">
                      <Icon className={`h-8 w-8 mb-4 ${feature.color}`} />
                      <CardTitle>{feature.title}</CardTitle>
                      <CardDescription className="pt-2">{feature.description}</CardDescription>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          </section>
          
          {/* 3. Customer Management Focus */}
          <section className="bg-gradient-to-br from-primary/5 to-primary/10 p-8 md:p-12 rounded-2xl shadow-inner">
            <div className="grid md:grid-cols-2 gap-10">
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-primary">Powerful Customer Management</h3>
                <p className="text-muted-foreground text-lg">
                  Build lasting customer relationships with our comprehensive CRM features built directly into the POS system.
                </p>
                <ul className="space-y-3 pt-4">
                  {customerBenefits.map((benefit, index) => (
                    <li key={index} className="flex items-start space-x-3">
                      <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-1" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
                <Button className="mt-6" asChild>
                  <Link href="#demo">
                    See Customer Management in Action
                  </Link>
                </Button>
              </div>
              <div className="bg-card rounded-xl p-6 shadow-lg border flex items-center justify-center">
                <div className="text-center">
                  <Users className="h-16 w-16 text-primary mx-auto mb-4" />
                  <h4 className="font-bold text-lg mb-2">360° Customer View</h4>
                  <p className="text-sm text-muted-foreground">
                    Full purchase history, credit status, and customer preferences in one place
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 4. POS Workflow Diagram */}
          <section id="workflow" className="py-12">
            <div className="text-center mb-12 space-y-3">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Seamless Retail Workflow
              </h2>
              <p className="text-lg text-muted-foreground">
                From quotation to delivery—every step optimized for efficiency
              </p>
            </div>
            
            <div className="relative bg-gradient-to-br from-card to-background rounded-2xl p-8 shadow-xl border">
              {/* Workflow Visualization */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
                {[
                  { icon: FileText, label: "Quotation", desc: "Create & Approve" },
                  { icon: ArrowRight, label: "", desc: "" },
                  { icon: ShoppingBag, label: "Invoice", desc: "Checkout & Payment" },
                  { icon: ArrowRight, label: "", desc: "" },
                  { icon: Package, label: "Delivery", desc: "Track & Fulfill" },
                ].map((stage, idx) => (
                  <div key={idx} className="text-center">
                    {stage.label ? (
                      <div className="space-y-2 p-4 bg-primary/5 rounded-lg">
                        <stage.icon className="h-10 w-10 mx-auto text-primary" />
                        <h4 className="font-bold">{stage.label}</h4>
                        <p className="text-xs text-muted-foreground">{stage.desc}</p>
                      </div>
                    ) : (
                      <stage.icon className="h-6 w-6 mx-auto text-muted-foreground" />
                    )}
                  </div>
                ))}
              </div>
              
              {/* Workflow Stages Details */}
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
                {workflowStages.map((stage, index) => (
                  <div key={index} className="text-center space-y-3">
                    <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                      <stage.icon className="h-6 w-6 text-primary" />
                    </div>
                    <h4 className="font-bold">{stage.title}</h4>
                    <p className="text-sm text-muted-foreground">{stage.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 5. Returns & Exchanges Management */}
          <section className="py-12">
            <div className="grid md:grid-cols-2 gap-10 items-center">
              <div className="order-2 md:order-1">
                <div className="bg-card rounded-xl p-6 shadow-lg border">
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <div className="h-10 w-10 bg-green-100 rounded-full flex items-center justify-center">
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      </div>
                      <div>
                        <h4 className="font-bold">Approval Workflow</h4>
                        <p className="text-sm text-muted-foreground">Manager approval for returns & exchanges</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <RefreshCw className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-bold">Inventory Sync</h4>
                        <p className="text-sm text-muted-foreground">Automatic stock updates on returns</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="h-10 w-10 bg-purple-100 rounded-full flex items-center justify-center">
                        <Receipt className="h-6 w-6 text-purple-600" />
                      </div>
                      <div>
                        <h4 className="font-bold">Refund Processing</h4>
                        <p className="text-sm text-muted-foreground">Multiple refund methods supported</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="order-1 md:order-2 space-y-4">
                <h3 className="text-2xl font-bold">Effortless Returns & Exchanges</h3>
                <p className="text-lg text-muted-foreground">
                  Handle customer returns and exchanges with our streamlined approval workflow. Automatic inventory adjustments and multiple refund options make the process smooth for both staff and customers.
                </p>
                <ul className="space-y-2">
                  <li className="flex items-center space-x-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span>Manager approval workflow for all returns</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span>Automatic inventory restocking</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span>Multiple refund methods (cash, credit, original payment)</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* 6. Testimonials */}
          <section id="testimonials" className="py-12">
            <div className="text-center mb-12 space-y-3">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Trusted by Retailers
              </h2>
              <p className="text-lg text-muted-foreground">
                See what our customers say about LANIAKEA POS
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  quote: "Reduced checkout time by 40% and eliminated manual errors in our billing process.",
                  author: "Sarah Chen",
                  role: "Store Manager, Fashion Boutique",
                },
                {
                  quote: "Customer returns are now handled in minutes instead of hours. The approval workflow is a game-changer.",
                  author: "Michael Rodriguez",
                  role: "Owner, Electronics Store",
                },
                {
                  quote: "Real-time inventory sync with our warehouse has completely eliminated overselling issues.",
                  author: "Priya Sharma",
                  role: "Operations Head, Department Store",
                },
              ].map((testimonial, idx) => (
                <Card key={idx} className="relative overflow-hidden">
                  <CardContent className="pt-6">
                    <div className="absolute top-4 right-4 text-4xl opacity-10">"</div>
                    <p className="italic mb-6 relative z-10">"{testimonial.quote}"</p>
                    <div>
                      <p className="font-bold">{testimonial.author}</p>
                      <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* 7. Pricing Tiers */}
          <section className="py-12" id="pricing">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold tracking-tight">Simple Pricing for Every Business</h2>
              <p className="text-lg text-muted-foreground mt-2">
                Choose the plan that fits your retail needs
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {/* Starter Tier */}
              <Card className="text-center p-6 hover:shadow-xl transition-shadow">
                <CardHeader>
                  <CardTitle>Starter</CardTitle>
                  <CardDescription>For small shops & boutiques</CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold">$49</span>
                    <span className="text-muted-foreground">/month</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-left mb-6">
                    <li className="flex items-center">✓ Up to 2 checkout counters</li>
                    <li className="flex items-center">✓ Basic customer management</li>
                    <li className="flex items-center">✓ Inventory tracking</li>
                    <li className="flex items-center">✓ Basic sales reports</li>
                  </ul>
                  <Button variant="outline" className="w-full">Start Free Trial</Button>
                </CardContent>
              </Card>
              
              {/* Professional Tier */}
              <Card className="text-center p-6 border-primary border-2 relative hover:shadow-xl transition-shadow">
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <span className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-medium">
                    Most Popular
                  </span>
                </div>
                <CardHeader>
                  <CardTitle>Professional</CardTitle>
                  <CardDescription>For growing retail chains</CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold">$99</span>
                    <span className="text-muted-foreground">/month</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-left mb-6">
                    <li className="flex items-center">✓ Up to 5 checkout counters</li>
                    <li className="flex items-center">✓ Advanced CRM features</li>
                    <li className="flex items-center">✓ Returns & exchanges workflow</li>
                    <li className="flex items-center">✓ Delivery management</li>
                    <li className="flex items-center">✓ Advanced analytics</li>
                  </ul>
                  <Button className="w-full">Start Free Trial</Button>
                </CardContent>
              </Card>
              
              {/* Enterprise Tier */}
              <Card className="text-center p-6 hover:shadow-xl transition-shadow">
                <CardHeader>
                  <CardTitle>Enterprise</CardTitle>
                  <CardDescription>For large retail networks</CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold">$199</span>
                    <span className="text-muted-foreground">/month</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-left mb-6">
                    <li className="flex items-center">✓ Unlimited checkout counters</li>
                    <li className="flex items-center">✓ Multi-location support</li>
                    <li className="flex items-center">✓ Custom integrations</li>
                    <li className="flex items-center">✓ Priority support</li>
                    <li className="flex items-center">✓ Dedicated account manager</li>
                  </ul>
                  <Button variant="outline" className="w-full">Contact Sales</Button>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* 8. Final CTA */}
          <section className="text-center py-12">
            <div className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-2xl p-8 md:p-12">
              <h2 className="text-4xl font-bold tracking-tight">
                Ready to Transform Your Retail Operations?
              </h2>
              <p className="mt-4 text-xl text-muted-foreground max-w-2xl mx-auto">
                Join hundreds of retailers who have streamlined their operations with LANIAKEA POS.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" className="h-14 text-xl px-8">
                  Start Your Free 14-Day Trial
                </Button>
                <Button size="lg" variant="outline" className="h-14 text-xl" asChild>
                  <Link href="#demo">Watch Demo Video</Link>
                </Button>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                No credit card required • Cancel anytime
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-card border-t py-8 w-full">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <ShoppingBag className="h-6 w-6 text-primary" />
                <span className="font-bold text-lg">LANIAKEA POS</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Modern retail management solution for businesses of all sizes.
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="#features" className="hover:text-primary">Features</Link></li>
                <li><Link href="#pricing" className="hover:text-primary">Pricing</Link></li>
                <li><Link href="#demo" className="hover:text-primary">Demo</Link></li>
                <li><Link href="/api-docs" className="hover:text-primary">API</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/about" className="hover:text-primary">About</Link></li>
                <li><Link href="/blog" className="hover:text-primary">Blog</Link></li>
                <li><Link href="/careers" className="hover:text-primary">Careers</Link></li>
                <li><Link href="/contact" className="hover:text-primary">Contact</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">Resources</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/docs" className="hover:text-primary">Documentation</Link></li>
                <li><Link href="/help" className="hover:text-primary">Help Center</Link></li>
                <li><Link href="/community" className="hover:text-primary">Community</Link></li>
                <li><Link href="/status" className="hover:text-primary">System Status</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t pt-8 text-center text-sm text-muted-foreground">
            <div className="flex justify-center space-x-6 mb-4">
              <Link href="#" className="hover:text-primary">Terms of Service</Link>
              <Link href="#" className="hover:text-primary">Privacy Policy</Link>
              <Link href="/login" className="hover:text-primary">Client Login</Link>
            </div>
            <p>© {new Date().getFullYear()} LANIAKEA. All rights reserved. Point of Sale System.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}