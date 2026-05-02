import { useGetDashboardStats, useGetDashboardActivity, useGetDashboardEngagementChart, useGetDashboardRevenueChart } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, ArrowDownRight, Eye, ThumbsUp, Target, DollarSign, Activity, Download, Plus } from "lucide-react";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from "recharts";
import { useState } from "react";
import { format } from "date-fns";
import { useAuth } from "@/components/AuthProvider";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { user } = useAuth();
  const [period, setPeriod] = useState<"7d" | "30d" | "1y">("30d");
  
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({ period });
  const { data: activity, isLoading: activityLoading } = useGetDashboardActivity();
  const { data: engagementChart, isLoading: engagementLoading } = useGetDashboardEngagementChart({ period });
  const { data: revenueChart, isLoading: revenueLoading } = useGetDashboardRevenueChart();

  const PIE_COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))'];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            {format(new Date(), "EEEE, MMMM do, yyyy")} • Welcome back, {user?.name}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Tabs value={period} onValueChange={(v) => setPeriod(v as any)} className="w-auto">
            <TabsList>
              <TabsTrigger value="7d">7D</TabsTrigger>
              <TabsTrigger value="30d">30D</TabsTrigger>
              <TabsTrigger value="1y">1Y</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Export
          </Button>
          {user?.role === "super_admin" && (
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              New Niche
            </Button>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Views" 
          value={stats?.totalViews.toLocaleString() || "0"} 
          change={stats?.totalViewsChange || 0} 
          icon={Eye} 
          isLoading={statsLoading}
        />
        <StatCard 
          title="Total Likes" 
          value={stats?.totalLikes.toLocaleString() || "0"} 
          change={stats?.totalLikesChange || 0} 
          icon={ThumbsUp} 
          isLoading={statsLoading}
        />
        <StatCard 
          title="Active Niches" 
          value={stats?.activeNiches.toString() || "0"} 
          change={0} 
          icon={Target} 
          isLoading={statsLoading}
          hideChange
        />
        <StatCard 
          title="Monthly Revenue" 
          value={`$${stats?.monthlyRevenue.toLocaleString() || "0"}`} 
          change={stats?.monthlyRevenueChange || 0} 
          icon={DollarSign} 
          isLoading={statsLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Engagement Chart */}
        <Card className="lg:col-span-2 shadow-sm border-border/50">
          <CardHeader>
            <CardTitle>Engagement Overview</CardTitle>
            <CardDescription>Views and likes over time</CardDescription>
          </CardHeader>
          <CardContent>
            {engagementLoading ? (
              <Skeleton className="w-full h-[300px]" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={engagementChart || []} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="label" 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis 
                      yAxisId="left"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                    />
                    <YAxis 
                      yAxisId="right"
                      orientation="right"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                      itemStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                    <Line 
                      yAxisId="left"
                      type="monotone" 
                      dataKey="views" 
                      stroke="hsl(var(--chart-1))" 
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 6, strokeWidth: 0, fill: 'hsl(var(--chart-1))' }}
                      name="Views"
                    />
                    <Line 
                      yAxisId="right"
                      type="monotone" 
                      dataKey="likes" 
                      stroke="hsl(var(--chart-2))" 
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 6, strokeWidth: 0, fill: 'hsl(var(--chart-2))' }}
                      name="Likes"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Platform Split */}
        <Card className="shadow-sm border-border/50 flex flex-col">
          <CardHeader>
            <CardTitle>Platform Distribution</CardTitle>
            <CardDescription>Views by platform</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center justify-center pb-8">
            {statsLoading ? (
              <Skeleton className="w-[250px] h-[250px] rounded-full" />
            ) : (
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'YouTube', value: stats?.platformSplit?.youtube || 0 },
                        { name: 'TikTok', value: stats?.platformSplit?.tiktok || 0 }
                      ]}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {[0, 1].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                      itemStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <Card className="shadow-sm border-border/50">
          <CardHeader>
            <CardTitle>Revenue (6 Months)</CardTitle>
          </CardHeader>
          <CardContent>
            {revenueLoading ? (
              <Skeleton className="w-full h-[250px]" />
            ) : (
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueChart || []} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="month" 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      tickFormatter={(value) => `$${value}`}
                    />
                    <Tooltip 
                      cursor={{ fill: 'hsl(var(--accent)/0.1)' }}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    />
                    <Bar 
                      dataKey="revenue" 
                      fill="hsl(var(--primary))" 
                      radius={[4, 4, 0, 0]} 
                      name="Revenue"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Activity Feed */}
        <Card className="shadow-sm border-border/50">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="w-full h-12" />)}
              </div>
            ) : (
              <div className="space-y-6">
                {activity?.map((event, i) => (
                  <div key={event.id} className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center shrink-0 mt-0.5">
                      <Activity className="w-4 h-4 text-secondary-foreground" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-none">{event.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(event.timestamp), "MMM d, h:mm a")} • by {event.actor}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ 
  title, 
  value, 
  change, 
  icon: Icon, 
  isLoading, 
  hideChange = false 
}: { 
  title: string, 
  value: string, 
  change: number, 
  icon: any, 
  isLoading: boolean,
  hideChange?: boolean
}) {
  const isPositive = change >= 0;
  
  return (
    <Card className="shadow-sm border-border/50">
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0 pb-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon className="w-4 h-4 text-primary" />
          </div>
        </div>
        {isLoading ? (
          <div className="mt-2 space-y-2">
            <Skeleton className="h-8 w-24" />
            {!hideChange && <Skeleton className="h-4 w-16" />}
          </div>
        ) : (
          <>
            <div className="text-3xl font-bold">{value}</div>
            {!hideChange && (
              <p className="text-xs mt-2 flex items-center font-medium">
                <span className={isPositive ? "text-emerald-500 flex items-center" : "text-destructive flex items-center"}>
                  {isPositive ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
                  {Math.abs(change)}%
                </span>
                <span className="text-muted-foreground ml-1">from last period</span>
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
