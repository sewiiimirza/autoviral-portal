import { useState } from "react";
import { useGetAnalyticsStats, useGetPlatformPerformance, useGetTopNiches } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Eye, Clock, Users, MousePointerClick } from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell
} from "recharts";

export default function Analytics() {
  const [period, setPeriod] = useState<"weekly" | "monthly" | "yearly">("monthly");

  const { data: stats, isLoading: statsLoading } = useGetAnalyticsStats({ period });
  const { data: platformData, isLoading: platformLoading } = useGetPlatformPerformance({ period });
  const { data: topNiches, isLoading: nichesLoading } = useGetTopNiches();

  const PIE_DATA = stats ? [
    { name: "Videos", value: stats.contentBreakdown.videos },
    { name: "Images", value: stats.contentBreakdown.images },
    { name: "Docs", value: stats.contentBreakdown.docs },
  ] : [];
  const PIE_COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))"];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
          <p className="text-muted-foreground mt-1">Deep performance insights across all platforms</p>
        </div>
        <Tabs value={period} onValueChange={(v) => setPeriod(v as "weekly" | "monthly" | "yearly")}>
          <TabsList>
            <TabsTrigger value="weekly">Weekly</TabsTrigger>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
            <TabsTrigger value="yearly">Yearly</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: "Total Impressions", value: stats?.totalImpressions?.toLocaleString(), icon: Eye, color: "text-chart-1" },
          { label: "Watch Time (hrs)", value: stats?.totalWatchTimeHours?.toLocaleString(), icon: Clock, color: "text-chart-2" },
          { label: "New Subscribers", value: stats?.newSubscribers?.toLocaleString(), icon: Users, color: "text-chart-3" },
          { label: "Avg CTR", value: stats ? `${stats.averageCtr}%` : undefined, icon: MousePointerClick, color: "text-chart-4" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="bg-card border-border">
            <CardContent className="p-6">
              {statsLoading ? <Skeleton className="h-16 w-full" /> : (
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className="text-2xl font-bold mt-1">{value ?? "—"}</p>
                  </div>
                  <div className={`${color} bg-primary/10 p-2 rounded-lg`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Platform Performance */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>Platform Performance</CardTitle>
          </CardHeader>
          <CardContent>
            {platformLoading ? <Skeleton className="h-64 w-full" /> : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={platformData ?? []}>
                  <defs>
                    <linearGradient id="ytGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="ttGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                  <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Legend />
                  <Area type="monotone" dataKey="youtube" name="YouTube" stroke="hsl(var(--chart-1))" fill="url(#ytGrad)" strokeWidth={2} />
                  <Area type="monotone" dataKey="tiktok" name="TikTok" stroke="hsl(var(--chart-2))" fill="url(#ttGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Content Breakdown */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>Content Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? <Skeleton className="h-64 w-full" /> : (
              <div className="flex items-center gap-8 h-[260px]">
                <ResponsiveContainer width="50%" height="100%">
                  <PieChart>
                    <Pie data={PIE_DATA} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" paddingAngle={3}>
                      {PIE_DATA.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-3">
                  {PIE_DATA.map((item, i) => (
                    <div key={item.name} className="flex items-center gap-3">
                      <div className="w-3 h-3 rounded-full" style={{ background: PIE_COLORS[i] }} />
                      <span className="text-sm text-muted-foreground flex-1">{item.name}</span>
                      <span className="text-sm font-semibold">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Niches */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>Top Niches by Engagement</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {nichesLoading ? <Skeleton className="h-40 w-full" /> : (
            topNiches?.map((niche, i) => (
              <div key={niche.id} className="space-y-1.5">
                <div className="flex justify-between items-center text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-muted-foreground w-4">#{i + 1}</span>
                    <span className="font-medium">{niche.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary capitalize">{niche.platform}</span>
                  </div>
                  <span className="font-semibold text-primary">{niche.engagementRate}%</span>
                </div>
                <Progress value={niche.engagementRate * 5} className="h-2" />
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
