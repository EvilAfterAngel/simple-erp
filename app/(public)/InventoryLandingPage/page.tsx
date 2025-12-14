import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  Package,
  ShoppingCart,
  TrendingUp,
  Scale,
  ShieldCheck,
  Warehouse,
  ClipboardCheck,
  DollarSign,
  Layers,
  ArrowRight,
  Monitor, // New icon for the "Modern Solution" badge
} from "lucide-react";

// Feature list data
const coreFeatures = [
  {
    icon: ShoppingCart,
    title: "Procurement Workflow (P2P)",
    description: "Manage requisitions, purchase orders (PO), goods receipt notes (GRN), and automated stock level updates in a single, auditable flow.",
    color: "text-blue-500",
  },
  {
    icon: Scale,
    title: "Weighted Average Costing",
    description: "Accurately track product costs in real-time. Every purchase and return automatically updates your Weighted Average Cost (WAC).",
    color: "text-green-500",
  },
  {
    icon: Warehouse,
    title: "Multi-Warehouse Management",
    description: "Maintain real-time stock levels, manage transfers, and track minimum reorder quantities across unlimited physical locations.",
    color: "text-yellow-500",
  },
  {
    icon: ShieldCheck,
    title: "Supplier Ledger & Payables",
    description: "Full visibility into supplier balances, payment history, returns, refunds, and exchanges, ensuring accurate financial reconciliation.",
    color: "text-red-500",
  },
];

const moduleHighlights = [
    {
        title: "Real-Time Stock Audit",
        description: "Granular logging of all inventory changes: purchases, sales, damages, adjustments, and transfers.",
        icon: Layers,
    },
    {
        title: "Automated Reordering",
        description: "Automatically suggests and generates draft Purchase Orders when stock drops below defined minimum levels.",
        icon: TrendingUp,
    },
    {
        title: "Damage & Adjustment Tracking",
        description: "Dedicated workflows for tracking damaged goods and recording manual inventory adjustments (shrinkage, count corrections).",
        icon: ClipboardCheck,
    },
    {
        title: "Integrated Financials",
        description: "Seamless integration with bank, MFS, and cash accounts for processing supplier payments and refunds.",
        icon: DollarSign,
    },
]

export default function WarehouseLangingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground w-full">
      
      {/* Navigation (Placeholder) */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center justify-between">
          <Link href="/" className="flex items-center space-x-2">
            <Package className="h-6 w-6 text-primary" />
            <span className="font-bold text-lg">LANIAKEA ERP</span>
          </Link>
          {/* Added simple navigation links back for better UX */}
          <nav className="flex items-center space-x-4">
            <Link href="#features" className="text-sm font-medium hover:text-primary transition-colors hidden sm:inline">
              Features
            </Link>
            <Button asChild>
              <Link href="/login">Client Login</Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow py-12 px-4 sm:py-20 lg:py-24 w-full">
        <div className="container mx-auto space-y-20">
          
          {/* 1. Hero Section */}
          <section className="text-center max-w-4xl mx-auto space-y-6">
            
            {/* CLEANED UP BADGE: Replaced massive SVG with a simple icon */}
            <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
               <Monitor className="h-4 w-4 mr-2" />
               The Modern Inventory Solution
            </span>

            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight">
              Master Your Stock. Optimize Your Cash Flow.
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto">
              LANIAKEA ERP provides comprehensive control over your entire inventory lifecycle, from automated purchase orders (P2P) to real-time financial auditing (WAC).
            </p>
            <div className="flex justify-center space-x-4 pt-4">
              <Button size="lg" className="h-12 text-lg" asChild>
                <Link href="/demo-request">
                    Start Your Free Demo <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-12 text-lg" asChild>
                <Link href="#features">Explore Features</Link>
              </Button>
            </div>
          </section>

          {/* 2. Core Feature Pillars */}
          <section id="features" className="py-12">
            <div className="text-center mb-12 space-y-3">
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                    Powerful Inventory & Procurement Capabilities
                </h2>
                <p className="text-lg text-muted-foreground">
                    Stop guessing. Start controlling. Our modular design provides precision at every step.
                </p>
            </div>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              {coreFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <Card key={index} className="flex flex-col h-full hover:shadow-xl transition-shadow duration-300">
                    <CardHeader className="flex-grow">
                      {/* Using primary background for a strong visual impact */}
                      <div className={`p-3 rounded-md w-fit mb-4 bg-primary/20`}>
                        <Icon className={`h-6 w-6 ${feature.color}`} />
                      </div>
                      
                      <CardTitle>{feature.title}</CardTitle>
                      <CardDescription className="pt-2">{feature.description}</CardDescription>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          </section>
          
          {/* 3. Detailed Modules Highlight (Callout Section) */}
          <section className="bg-muted p-8 md:p-12 rounded-xl shadow-lg">
            <div className="grid md:grid-cols-2 gap-10 items-center">
                <div className="space-y-6 order-2 md:order-1">
                    <h3 className="text-3xl font-bold text-primary">Unmatched Cost and Audit Control</h3>
                    <p className="text-muted-foreground text-lg">
                        Our system provides the deep financial tracking necessary for serious businesses, ensuring compliance and maximizing profit margins.
                    </p>
                    <ul className="space-y-4 pt-4">
                        {moduleHighlights.map((highlight, index) => {
                            const Icon = highlight.icon;
                            return (
                                <li key={index} className="flex items-start space-x-3">
                                    <Icon className="h-5 w-5 text-green-600 flex-shrink-0 mt-1" />
                                    <div>
                                        <h4 className="font-semibold">{highlight.title}</h4>
                                        <p className="text-sm text-muted-foreground">{highlight.description}</p>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </div>

                {/* Placeholder Diagram (Visual representation of the process) */}
                <div className="flex items-center justify-center h-full min-h-[300px] bg-card rounded-xl p-8 shadow-inner border order-1 md:order-2">
                    <div className="text-center text-muted-foreground space-y-3">
                        <Warehouse className="h-16 w-16 mx-auto mb-3 text-primary/70" />
                        <p className="font-medium text-lg">The P2P Workflow in Action</p>
                        <p className="text-sm text-center max-w-xs mx-auto">
                            Visualizing the seamless transition from Purchase Order to Goods Receipt, stock update, and financial settlement.
                        </p>
                    </div>
                </div>
            </div>
          </section>

          {/* 4. Final Call to Action */}
          <section className="text-center py-12 bg-primary/10 rounded-xl shadow-inner">
            <h2 className="text-4xl font-bold tracking-tight text-primary-foreground/90">
                Ready to Upgrade Your Inventory System?
            </h2>
            <p className="mt-4 text-xl text-muted-foreground">
                Eliminate errors, save time, and gain control over your most valuable assets.
            </p>
            <div className="mt-8">
              <Button size="lg" className="h-14 text-xl shadow-md hover:shadow-lg transition-shadow" asChild>
                <Link href="/demo-request">
                    Request a Live Demo Today
                </Link>
              </Button>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-card border-t py-8 w-full">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
            <div className="flex justify-center space-x-6 mb-4">
                <Link href="#" className="hover:text-primary">Terms of Service</Link>
                <Link href="#" className="hover:text-primary">Privacy Policy</Link>
                <Link href="/login" className="hover:text-primary">Client Login</Link>
            </div>
            <p className="pt-2">© {new Date().getFullYear()} LANIAKEA. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}