import { useState } from "react";
import {
  useGetBillingPlans, useGetBillingAdminStats, useGetMySubscription,
  useSubscribePlan, getGetMySubscriptionQueryKey, getGetBillingAdminStatsQueryKey,
} from "@workspace/api-client-react";
import { useAuth } from "@/components/AuthProvider";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  CheckCheck, Copy, Users, DollarSign, Globe, MapPin, Star,
  CreditCard, Smartphone, Globe2, Building2, ChevronRight, ArrowLeft,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

// ── Payment method definitions ────────────────────────────────────────────
const PAYMENT_METHODS = [
  {
    id: "JazzCash",
    label: "JazzCash",
    icon: Smartphone,
    color: "text-red-500",
    accent: "bg-red-500/10 border-red-500/30",
    dot: "bg-red-500",
    desc: "Pakistan mobile wallet",
    instructions: [
      { label: "Account Title", value: "AutoViral Systems" },
      { label: "Mobile Number", value: "0300-1234567" },
      { label: "Amount", value: "As per plan" },
      { label: "Reference", value: "Your email address" },
    ],
    note: "Send payment via JazzCash app → Send Money → enter the number above. Screenshot your transaction and email to billing@autoviral.com with your email as reference.",
  },
  {
    id: "EasyPaisa",
    label: "EasyPaisa",
    icon: Smartphone,
    color: "text-green-500",
    accent: "bg-green-500/10 border-green-500/30",
    dot: "bg-green-500",
    desc: "Pakistan mobile wallet",
    instructions: [
      { label: "Account Title", value: "AutoViral Systems" },
      { label: "Mobile Number", value: "0301-7654321" },
      { label: "Amount", value: "As per plan" },
      { label: "Reference", value: "Your email address" },
    ],
    note: "Open EasyPaisa → Send Money → enter the number above. Send the screenshot to billing@autoviral.com with your registered email.",
  },
  {
    id: "Stripe",
    label: "Stripe / Card",
    icon: Globe2,
    color: "text-blue-500",
    accent: "bg-blue-500/10 border-blue-500/30",
    dot: "bg-blue-500",
    desc: "Visa, Mastercard, Amex",
    instructions: [
      { label: "Accepted Cards", value: "Visa, Mastercard, Amex" },
      { label: "Currencies", value: "USD, EUR, GBP, PKR" },
      { label: "Checkout", value: "Secure Stripe portal" },
      { label: "Activation", value: "Instant" },
    ],
    note: "You will be redirected to Stripe's secure checkout. Subscription activates instantly after successful payment.",
  },
  {
    id: "Bank Transfer",
    label: "Bank Transfer",
    icon: Building2,
    color: "text-amber-500",
    accent: "bg-amber-500/10 border-amber-500/30",
    dot: "bg-amber-500",
    desc: "Direct bank / IBAN transfer",
    instructions: [
      { label: "Bank Name", value: "Meezan Bank" },
      { label: "Account Title", value: "AutoViral Systems Pvt Ltd" },
      { label: "Account No.", value: "0123-4567890123" },
      { label: "IBAN", value: "PK36MEZN0000100023456702" },
    ],
    note: "Transfer the exact plan amount to the details above. Email your receipt to billing@autoviral.com — manual activation within 24 hours.",
  },
];

function CopyBtn({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="ml-2 text-muted-foreground hover:text-primary transition-colors shrink-0"
    >
      {copied ? <CheckCheck className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────
export default function Billing() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isSuperAdmin = user?.role === "super_admin";

  const { data: plans, isLoading: plansLoading } = useGetBillingPlans();
  const { data: adminStats, isLoading: adminLoading } = useGetBillingAdminStats();
  const { data: subscription, isLoading: subLoading } = useGetMySubscription();
  const subscribe = useSubscribePlan();

  const [selectedPlan, setSelectedPlan] = useState<number | null>(null);
  const [selectedPlanName, setSelectedPlanName] = useState("");
  const [selectedPlanPrice, setSelectedPlanPrice] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [step, setStep] = useState<"select-method" | "instructions">("select-method");

  const openSubscribe = (planId: number, planName: string, price: number) => {
    setSelectedPlan(planId);
    setSelectedPlanName(planName);
    setSelectedPlanPrice(price);
    setPaymentMethod(null);
    setStep("select-method");
    setShowModal(true);
  };

  const pickMethod = (id: string) => {
    setPaymentMethod(id);
    setStep("instructions");
  };

  const handleSubscribe = () => {
    if (!selectedPlan || !paymentMethod) return;
    subscribe.mutate({ data: { planId: selectedPlan, paymentMethod } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMySubscriptionQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetBillingAdminStatsQueryKey() });
        setShowModal(false);
        toast({ title: "Subscription activated!", description: "Your plan is now active." });
      },
      onError: () => toast({ variant: "destructive", title: "Subscription failed" }),
    });
  };

  const methodInfo = PAYMENT_METHODS.find(m => m.id === paymentMethod);

  const formatDuration = (d: string) =>
    d === "1month" ? "/mo" : d === "3months" ? "/3 mo" : d === "yearly" ? "/yr" : `/${d}`;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Billing</h1>
        <p className="text-muted-foreground mt-1">
          {isSuperAdmin ? "Platform revenue & subscription management" : "Choose a plan and pay via your preferred method"}
        </p>
      </div>

      {/* Admin Stats */}
      {isSuperAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {adminLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
            : [
                { label: "Total Subscriptions", value: adminStats?.totalSubscriptions, icon: Users },
                { label: "Monthly Revenue", value: `$${adminStats?.monthlyRevenue?.toLocaleString() ?? 0}`, icon: DollarSign },
                { label: "Pakistan Users", value: adminStats?.pakistanUsers, icon: MapPin },
                { label: "Global Users", value: adminStats?.globalUsers, icon: Globe },
              ].map(({ label, value, icon: Icon }) => (
                <Card key={label} className="bg-card border-border">
                  <CardContent className="p-5 flex items-center gap-4">
                    <div className="bg-primary/10 p-3 rounded-lg"><Icon className="w-5 h-5 text-primary" /></div>
                    <div>
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="text-2xl font-bold">{value ?? "—"}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
        </div>
      )}

      {/* Active subscription banner */}
      {!isSuperAdmin && !subLoading && subscription?.status === "active" && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="bg-primary/10 p-3 rounded-xl shrink-0"><CreditCard className="w-6 h-6 text-primary" /></div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold">{subscription.planName}</h3>
                <Badge>Active</Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {subscription.renewalDate
                  ? `Renews on ${format(new Date(subscription.renewalDate), "MMMM d, yyyy")}`
                  : "No renewal date set"}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-bold text-primary">${subscription.price}</p>
              <p className="text-xs text-muted-foreground">{subscription.duration}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Plan cards ── */}
      <div>
        <h2 className="text-lg font-semibold mb-1">{isSuperAdmin ? "Platform Plans" : "Choose Your Plan"}</h2>
        {!isSuperAdmin && (
          <p className="text-sm text-muted-foreground mb-5">Click any plan to select a payment method</p>
        )}
        {plansLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans?.map((plan) => (
              <div
                key={plan.id}
                onClick={() => !isSuperAdmin && openSubscribe(plan.id, plan.name, plan.price)}
                className={cn(
                  "relative rounded-xl border bg-card transition-all overflow-hidden",
                  !isSuperAdmin && "cursor-pointer hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 active:scale-[0.99]",
                  plan.isBestValue ? "border-primary/50 ring-1 ring-primary/20" : "border-border",
                )}
              >
                {plan.isBestValue && (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-primary/80 to-primary/50" />
                )}

                <div className="p-6 text-center border-b border-border">
                  {plan.isBestValue && (
                    <div className="flex justify-center mb-3">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold bg-primary/10 text-primary px-2.5 py-1 rounded-full">
                        <Star className="w-3 h-3" /> Best Value
                      </span>
                    </div>
                  )}
                  <h3 className="text-lg font-bold">{plan.name}</h3>
                  <div className="mt-2">
                    <span className="text-4xl font-black">${plan.price}</span>
                    <span className="text-muted-foreground text-sm ml-1">{formatDuration(plan.duration)}</span>
                  </div>
                </div>

                {/* Payment methods on the card */}
                <div className="p-5 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Payment Methods</p>
                  {PAYMENT_METHODS.map(m => {
                    const Icon = m.icon;
                    const available = plan.paymentMethods.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        className={cn(
                          "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm",
                          available
                            ? "bg-muted/50 text-foreground"
                            : "opacity-30 text-muted-foreground"
                        )}
                      >
                        <Icon className={cn("w-4 h-4 shrink-0", available ? m.color : "")} />
                        <span className="font-medium">{m.label}</span>
                        <span className="text-xs text-muted-foreground ml-auto">{m.desc}</span>
                      </div>
                    );
                  })}

                  {!isSuperAdmin && (
                    <button
                      onClick={(e) => { e.stopPropagation(); openSubscribe(plan.id, plan.name, plan.price); }}
                      className={cn(
                        "mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all",
                        plan.isBestValue
                          ? "bg-primary text-primary-foreground hover:bg-primary/90"
                          : "border border-border hover:border-primary/50 hover:bg-primary/5 text-foreground"
                      )}
                    >
                      {subscription?.status === "active" ? "Switch Plan" : "Subscribe Now"}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment methods reference section */}
      {!isSuperAdmin && (
        <div>
          <h2 className="text-lg font-semibold mb-4">Payment Details Reference</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PAYMENT_METHODS.map(m => {
              const Icon = m.icon;
              return (
                <Card key={m.id} className={cn("border", m.accent)}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <Icon className={cn("w-4 h-4", m.color)} />
                      <span className="font-semibold text-sm">{m.label}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{m.desc}</p>
                    <div className="space-y-1.5">
                      {m.instructions.slice(0, 2).map(item => (
                        <div key={item.label} className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">{item.label}:</span>
                          <div className="flex items-center">
                            <span className="text-xs font-mono font-semibold">{item.value}</span>
                            <CopyBtn value={item.value} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Subscribe Dialog ── */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {step === "select-method"
                ? `Subscribe to ${selectedPlanName}`
                : `Pay via ${methodInfo?.label}`}
            </DialogTitle>
          </DialogHeader>

          {step === "select-method" ? (
            <div className="space-y-3 py-1">
              <div className="flex items-center justify-between bg-muted/40 rounded-lg px-4 py-2.5">
                <span className="text-sm text-muted-foreground">Plan</span>
                <span className="font-bold text-primary">${selectedPlanPrice} — {selectedPlanName}</span>
              </div>
              <p className="text-xs text-muted-foreground px-1">Select how you'd like to pay:</p>
              <div className="space-y-2">
                {PAYMENT_METHODS.map(m => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      onClick={() => pickMethod(m.id)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl border border-border hover:border-primary/50 hover:bg-primary/5 text-left transition-all group"
                    >
                      <div className={cn("p-2.5 rounded-lg", m.accent)}>
                        <Icon className={cn("w-4 h-4", m.color)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold">{m.label}</p>
                        <p className="text-xs text-muted-foreground">{m.desc}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                    </button>
                  );
                })}
              </div>
              <DialogFooter>
                <Button variant="outline" className="w-full" onClick={() => setShowModal(false)}>Cancel</Button>
              </DialogFooter>
            </div>
          ) : methodInfo ? (
            <div className="space-y-4 py-1">
              {/* Amount banner */}
              <div className="flex items-center justify-between bg-muted/40 rounded-lg px-4 py-2.5">
                <span className="text-sm text-muted-foreground">Amount to pay</span>
                <span className="font-bold text-primary">${selectedPlanPrice}</span>
              </div>

              {/* Payment details */}
              <div className={cn("rounded-xl border p-4 space-y-2", methodInfo.accent)}>
                <div className="flex items-center gap-2 mb-3">
                  <methodInfo.icon className={cn("w-5 h-5", methodInfo.color)} />
                  <span className="font-bold">{methodInfo.label}</span>
                </div>
                {methodInfo.instructions.map(item => (
                  <div key={item.label} className="flex items-center justify-between bg-background/60 rounded-lg px-3 py-2.5">
                    <span className="text-xs text-muted-foreground">{item.label}</span>
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-mono font-bold">{item.value}</span>
                      <CopyBtn value={item.value} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Instructions */}
              <div className="bg-muted/50 rounded-lg p-3 text-xs text-muted-foreground leading-relaxed">
                <p className="font-semibold text-foreground mb-1">How to pay:</p>
                <p>{methodInfo.note}</p>
              </div>

              <DialogFooter className="gap-2 flex-col sm:flex-row">
                <Button variant="outline" className="gap-2" onClick={() => setStep("select-method")}>
                  <ArrowLeft className="w-4 h-4" /> Change Method
                </Button>
                <Button className="flex-1" onClick={handleSubscribe} disabled={subscribe.isPending}>
                  {subscribe.isPending ? "Activating..." : "I've Made the Payment ✓"}
                </Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
