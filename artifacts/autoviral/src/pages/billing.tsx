import { useState } from "react";
import {
  useGetBillingPlans, useGetBillingAdminStats, useGetMySubscription,
  useSubscribePlan, getGetMySubscriptionQueryKey, getGetBillingAdminStatsQueryKey
} from "@workspace/api-client-react";
import { useAuth } from "@/components/AuthProvider";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { CheckCircle2, Users, DollarSign, Globe, MapPin, Star, CreditCard, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const PAYMENT_METHODS = ["Stripe", "JazzCash", "EasyPaisa", "Bank Transfer"];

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
  const [paymentMethod, setPaymentMethod] = useState("Stripe");
  const [showModal, setShowModal] = useState(false);

  const openSubscribe = (planId: number) => {
    setSelectedPlan(planId);
    setShowModal(true);
  };

  const handleSubscribe = () => {
    if (!selectedPlan) return;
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

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Billing</h1>
        <p className="text-muted-foreground mt-1">{isSuperAdmin ? "Platform revenue & subscription management" : "Manage your subscription plan"}</p>
      </div>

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

      {/* Current subscription (for non-super-admin) */}
      {!isSuperAdmin && !subLoading && subscription && (
        <Card className="bg-card border-border">
          <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center gap-6">
            <div className="bg-primary/10 p-4 rounded-xl"><CreditCard className="w-6 h-6 text-primary" /></div>
            <div className="flex-1">
              <div className="flex items-center gap-3 flex-wrap">
                <h3 className="text-lg font-semibold">{subscription.planName}</h3>
                <Badge variant={subscription.status === "active" ? "default" : "secondary"}>{subscription.status}</Badge>
              </div>
              <p className="text-muted-foreground text-sm mt-1">
                {subscription.renewalDate
                  ? `Renews on ${format(new Date(subscription.renewalDate), "MMMM d, yyyy")}`
                  : "No renewal date"}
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
        <h2 className="text-lg font-semibold mb-4">{isSuperAdmin ? "Plan Management" : "Available Plans"}</h2>
        {plansLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans?.map((plan) => (
              <Card key={plan.id} data-testid={`card-plan-${plan.id}`} className={`bg-card border-border relative transition-all ${plan.isBestValue ? "border-primary/50 ring-1 ring-primary/20" : "hover:border-border"}`}>
                {plan.isBestValue && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="gap-1"><Star className="w-3 h-3" /> Best Value</Badge>
                  </div>
                )}
                <CardHeader className="text-center pt-6">
                  <CardTitle className="text-xl">{plan.name}</CardTitle>
                  <div className="mt-3">
                    <span className="text-4xl font-black">${plan.price}</span>
                    <span className="text-muted-foreground text-sm ml-1">/{plan.duration.replace("1month", "mo").replace("3months", "3 mo").replace("yearly", "yr")}</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    {plan.paymentMethods.map(pm => (
                      <div key={pm} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        {pm}
                      </div>
                    ))}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Zap className="w-4 h-4 text-primary shrink-0" />
                      Full Tools Access
                    </div>
                  </div>
                  {!isSuperAdmin && (
                    <Button
                      className="w-full"
                      variant={plan.isBestValue ? "default" : "outline"}
                      onClick={() => openSubscribe(plan.id)}
                      data-testid={`button-subscribe-${plan.id}`}
                    >
                      {subscription?.status === "active" ? "Switch Plan" : "Subscribe"}
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete Subscription</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Payment Method</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger data-testid="select-payment-method"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <p className="text-sm text-muted-foreground">
              {plans?.find(p => p.id === selectedPlan)?.name} — ${plans?.find(p => p.id === selectedPlan)?.price}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button onClick={handleSubscribe} disabled={subscribe.isPending} data-testid="button-confirm-subscribe">
              {subscribe.isPending ? "Processing..." : "Confirm Subscription"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
