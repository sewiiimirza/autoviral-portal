import { useListNiches, ListNichesStatus } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Plus, MoreHorizontal, Video, Image as ImageIcon, FileText, BarChart2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useState } from "react";
import { SiYoutube, SiTiktok } from "react-icons/si";

export default function Niches() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ListNichesStatus>("all");
  
  const { data: niches, isLoading } = useListNiches({ search, status });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Niche Manager</h1>
          <p className="text-muted-foreground mt-1">Manage your active content categories and performance</p>
        </div>
        <Button className="gap-2">
          <Plus className="w-4 h-4" />
          Create Niche
        </Button>
      </div>

      <div className="flex flex-col md:flex-row justify-between gap-4 items-center bg-card p-2 rounded-lg border shadow-sm">
        <Tabs value={status} onValueChange={(v) => setStatus(v as any)} className="w-full md:w-auto">
          <TabsList className="w-full md:w-auto">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="paused">Paused</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search niches..." 
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="shadow-sm border-border/50">
              <CardHeader className="pb-2">
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-24 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : niches?.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-lg border border-dashed">
          <Target className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
          <h3 className="text-lg font-medium">No niches found</h3>
          <p className="text-muted-foreground mt-1">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {niches?.map(niche => (
            <Card key={niche.id} className="shadow-sm border-border/50 hover:shadow-md transition-shadow group relative overflow-hidden">
              <div className={`absolute top-0 left-0 w-1 h-full ${niche.status === 'active' ? 'bg-primary' : 'bg-muted'}`} />
              <CardHeader className="pb-3 flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    {niche.name}
                    <Badge variant={niche.status === "active" ? "default" : "secondary"} className="text-xs">
                      {niche.status}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="mt-1.5">{niche.category}</CardDescription>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2">
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>Edit Niche</DropdownMenuItem>
                    <DropdownMenuItem>View Analytics</DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive">Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex items-center gap-2">
                  {niche.platform === "youtube" || niche.platform === "both" ? (
                    <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20 gap-1.5 py-1">
                      <SiYoutube className="w-3.5 h-3.5" /> YouTube
                    </Badge>
                  ) : null}
                  {niche.platform === "tiktok" || niche.platform === "both" ? (
                    <Badge variant="outline" className="bg-[#00f2fe]/10 text-[#00f2fe] border-[#00f2fe]/20 gap-1.5 py-1">
                      <SiTiktok className="w-3 h-3" /> TikTok
                    </Badge>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <BarChart2 className="w-3.5 h-3.5" />
                      Engagement Rate
                    </div>
                    <div className="text-xl font-semibold">{niche.engagementRate}%</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      Total Posts
                    </div>
                    <div className="text-xl font-semibold">{niche.contentCount.posts}</div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground bg-secondary/50 p-2.5 rounded-md">
                  <div className="flex items-center gap-1.5" title="Videos">
                    <Video className="w-4 h-4" /> {niche.contentCount.videos}
                  </div>
                  <div className="flex items-center gap-1.5" title="Images">
                    <ImageIcon className="w-4 h-4" /> {niche.contentCount.images}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// Need to import Target at the top
import { Target } from "lucide-react";
