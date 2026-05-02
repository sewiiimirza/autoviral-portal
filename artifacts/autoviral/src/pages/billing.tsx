import { useState } from "react";
import {
  useGetBillingPlans, useGetBillingAdminStats, useGetMySubscription,
  useSubscribePlan, getGetMySubscriptionQueryKey, getGetBillingAdminStatsQueryKey
} from "@workspace/api-client-react";
import { useAuth } from "@/components/AuthProvider";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { CheckCircle2, Users, DollarSign, Globe, MapPin, Star, CreditCard, Zap, Copy, CheckCheck, Smartphone, Globe2, Building2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const PAYMENT_METHODS = [
  {
    id: "JazzCash",
    label: "JazzCash",
    icon: Smartphone,
    color: "text-red-500",
    bg: "bg-red-500/10 border-red-500/20",
    desc: "Pakistan mobile wallet",
    instructions: [
      { label: "Account Title", value: "AutoViral Systems" },
      { label: "Mobile Number", value: "0300-1234567" },
      { label: "Amount", value: "As per plan" },
      { label: "Reference", value: "Your email address" },
    ],
    note: "Send payment via JazzCash app → Send Money → Enter number above. Screenshot your transaction and email it to billing@autoviral.com with your email as reference.",
  },
  {
    id: "EasyPaisa",
    label: "EasyPaisa",
    icon: Smartphone,
    color: "text-green-500",
    bg: "bg-green-500/10 border-green-500/20",
    desc: "Pakistan mobile wallet",
    instructions: [
      { label: "Account Title", value: "AutoViral Systems" },
      { label: "Mobile Number", value: "0301-7654321" },
      { label: "Amount", value: "As per plan" },
      { label: "Reference", value: "Your email address" },
    ],
    note: "Open EasyPaisa → Send Money → Enter number above. Send screenshot to billing@autoviral.com with your registered email.",
  },
  {
    id: "Stripe",
    label: "Stripe",
    icon: Globe2,
    color: "text-blue-500",
    bg: "bg-blue-500/10 border-blue-500/20",
    desc: "International card payments",
    instructions: [
      { label: "Accepted Cards", value: "Visa, Mastercard, Amex" },
      { label: "Currencies", value: "USD, EUR, GBP, PKR" },
      { label: "Checkout", value: "Secure Stripe portal" },
      { label: "Instant", value: "Auto-activated" },
    ],
    note: "You will be redirected to Stripe's secure checkout. Your subscription activates instantly after payment.",
  },
  {
    id: "Bank Transfer",
    label: "Bank Transfer",
    icon: Building2,
    color: "text-amber-500",
    bg: "bg-amber-500/10 border-amber-500/20",
    desc: "Direct bank transfer",
    instructions: [
      { label: "Bank Name", value: "Meezan Bank" },
      { label: "Account Title", value: "AutoViral Systems Pvt Ltd" },
      { label: "Account No.", value: "0123-4567890123" },
      { label: "IBAN", value: "PK36MEZN0000100023456702" },
    ],
    note: "Transfer the exact plan amount. Email your transfer receipt to billing@autoviral.com — manual activation within 24 hours.",
  },
];

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button onClick={handleCopy} className="text-muted-foreground hover:text-primary transition-colors">
      {copied ? <CheckCheck className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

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

  const selectedMethodInfo = PAYMENT_METHODS.find(m => m.id === paymentMethod);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Billing</h1>
        <p className="text-muted-foreground mt-1">{isSuperAdmin ? "Platform revenue & subscription management" : "Choose a plan to unlock full access"}</p>
      </div>

      {/* Admin Stats */}
      {isSuperAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {adminLoading ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />) : (
            <>
              {[
                { label: "Total Subscriptions", value: adminStats?.totalSubscriptions, icon: Users },
                { label: "Monthly Revenue", value: `$${adminStats?.monthlyRevenue?.toLocaleString()}`, icon: DollarSign },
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
            </>
          )}
        </div>
      )}

      {/* Current subscription */}
      {!isSuperAdmin && !subLoading && subscription && subscription.status === "active" && (
        <Card className="bg-card border-border border-primary/20">
          <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center gap-6">
            <div className="bg-primary/10 p-4 rounded-xl"><CreditCard className="w-6 h-6 text-primary" /></div>
            <div className="flex-1">
              <div className="flex items-center gap-3 flex-wrap">
                <h3 className="text-lg font-semibold">{subscription.planName}</h3>
                <Badge>{subscription.status}</Badge>
              </div>
              <p className="text-muted-foreground text-sm mt-1">
                {subscription.renewalDate ? `Renews on ${format(new Date(subscription.renewalDate), "MMMM d, yyyy")}` : "No renewal date"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-primary">${subscription.price}</p>
              <p className="text-xs text-muted-foreground">{subscription.duration}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Plans */}
      <div>
        <h2 className="text-lg font-semibold mb-4">{isSuperAdmin ? "Platform Plans" : "Choose Your Plan"}</h2>
        {plansLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans?.map((plan) => (
              <Card key={plan.id} className={cn("bg-card border-border relative transition-all", plan.isBestValue ? "border-primary/50 ring-1 ring-primary/20" : "hover:border-border")}>
                {plan.isBestValue && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="gap-1"><Star className="w-3 h-3" /> Best Value</Badge>
                  </div>
                )}
                <CardHeader className="text-center pt-7">
                  <CardTitle className="text-xl">{plan.name}</CardTitle>
                  <div className="mt-3">
                    <span className="text-4xl font-black">${plan.price}</span>
                    <span className="text-muted-foreground text-sm ml-1">/{plan.duration.replace("1month", "mo").replace("3months", "3 mo").replace("yearly", "yr")}</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Zap className="w-4 h-4 text-primary shrink-0" />Full Tools Hub Access
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Zap className="w-4 h-4 text-primary shrink-0" />Analytics Dashboard
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Zap className="w-4 h-4 text-primary shrink-0" />Priority Support
                    </div>
                    <div className="pt-2 border-t border-border">
                      <p className="text-xs text-muted-foreground font-medium mb-1.5">Payment Options:</p>
                      {plan.paymentMethods.map(pm => (
                        <div key={pm} className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />{pm}
                        </div>
                      ))}
                    </div>
                  </div>
                  {!isSuperAdmin && (
                    <Button className="w-full" variant={plan.isBestValue ? "default" : "outline"} onClick={() => openSubscribe(plan.id, plan.name, plan.price)}>
                      {subscription?.status === "active" ? "Switch Plan" : "Subscribe Now"}
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Payment Methods Info */}
      {!isSuperAdmin && (
        <div>
          <h2 className="text-lg font-semibold mb-4">Payment Methods</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PAYMENT_METHODS.map(method => {
              const Icon = method.icon;
              return (
                <Card key={method.id} className={cn("bg-card border", method.bg)}>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <Icon className={cn("w-5 h-5", method.color)} />
                      <span className="font-semibold text-sm">{method.label}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{method.desc}</p>
                    <div className="space-y-1 pt-1">
                      {method.instructions.slice(0, 2).map(i => (
                        <div key={i.label} className="flex justify-between text-xs">
                          <span className="text-muted-foreground">{i.label}:</span>
                          <span className="font-medium truncate ml-2">{i.value}</span>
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

      {/* Subscription Dialog */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {step === "select-method" ? "Choose Payment Method" : `Pay via ${paymentMethod}`}
            </DialogTitle>
          </DialogHeader>

          {step === "select-method" ? (
            <div className="space-y-3 py-2">
              <p className="text-sm text-muted-foreground">Plan: <strong>{selectedPlanName}</strong> — <strong>${selectedPlanPrice}</strong></p>
              <div className="space-y-2">
                {PAYMENT_METHODS.map(method => {
                  const Icon = method.icon;
                  return (
                    <button key={method.id} onClick={() => setPaymentMethod(method.id)}
                      className={cn("w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-all",
                        paymentMethod === method.id ? "border-primary bg-primary/5" : "border-border hover:border-border/80"
                      )}>
                      <div className={cn("p-2 rounded-lg", method.bg)}>
                        <Icon className={cn("w-4 h-4", method.color)} />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{method.label}</p>
                        <p className="text-xs text-muted-foreground">{method.desc}</p>
                      </div>
                      {paymentMethod === method.id && <CheckCircle2 className="w-4 h-4 text-primary ml-auto" />}
                    </button>
                  );
                })}
              </div>
              <DialogFooter className="pt-2">
                <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button onClick={() => setStep("instructions")} disabled={!paymentMethod}>Continue</Button>
              </DialogFooter>
            </div>
          ) : selectedMethodInfo ? (
            <div className="space-y-4 py-2">
              <div className={cn("rounded-lg p-4 border space-y-3", selectedMethodInfo.bg)}>
                <div className="flex items-center gap-2">
                  <selectedMethodInfo.icon className={cn("w-5 h-5", selectedMethodInfo.color)} />
                  <span className="font-semibold">{selectedMethodInfo.label}</span>
                </div>
                {selectedMethodInfo.instructions.map(item => (
                  <div key={item.label} className="flex items-center justify-between bg-card/50 rounded px-3 py-2">
                    <span className="text-xs text-muted-foreground">{item.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold">{item.value}</span>
                      <CopyButton value={item.value} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="bg-muted/50 rounded-lg p-3 text-xs text-muted-foreground">
                <p className="font-semibold text-foreground mb-1">Instructions:</p>
                <p>{selectedMethodInfo.note}</p>
              </div>
              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setStep("select-method")}>Back</Button>
                <Button onClick={handleSubscribe} disabled={subscribe.isPending}>
                  {subscribe.isPending ? "Activating..." : "I've Made the Payment"}
                </Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
