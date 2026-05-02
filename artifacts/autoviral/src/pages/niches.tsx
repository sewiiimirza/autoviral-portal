import { useState } from "react";
import {
  useListNiches, useCreateNiche, useUpdateNiche, useDeleteNiche,
  useListNichePosts, useCreateNichePost, useDeleteNichePost,
  getListNichesQueryKey, getListNichePostsQueryKey,
  type ListNichesStatus, type NichePost,
} from "@workspace/api-client-react";
import type { Niche } from "@workspace/api-client-react";
import { useAuth } from "@/components/AuthProvider";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Search, Plus, MoreHorizontal, Video, Image as ImageIcon, FileText, BarChart2, Target, Trash2, Pencil, Upload, Link as LinkIcon, Film, X } from "lucide-react";
import { SiYoutube, SiTiktok } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

const CATEGORIES = ["Technology", "Gaming", "Food & Lifestyle", "Health & Fitness", "Business", "Travel", "Fashion", "Entertainment", "Education", "Other"];

// ── Media Post Card ────────────────────────────────────────────────────────
function MediaPostCard({ post, onDelete, canDelete }: { post: NichePost; onDelete: () => void; canDelete: boolean }) {
  const isImage = post.mediaType === "image";
  const isVideo = post.mediaType === "video";
  const isDoc = post.mediaType === "doc";

  const isVideoUrl = isVideo && (post.mediaUrl.includes("youtube.com") || post.mediaUrl.includes("youtu.be") || post.mediaUrl.includes("tiktok.com") || post.mediaUrl.includes("vimeo.com"));
  const isDirectVideo = isVideo && (post.mediaUrl.endsWith(".mp4") || post.mediaUrl.endsWith(".webm") || post.mediaUrl.endsWith(".ogg") || post.mediaUrl.endsWith(".mov"));

  const getYoutubeId = (url: string) => {
    const match = url.match(/(?:v=|youtu\.be\/)([^&?/]+)/);
    return match?.[1];
  };

  const ytId = isVideo && isVideoUrl ? getYoutubeId(post.mediaUrl) : null;
  const thumbnailSrc = post.thumbnailUrl || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null);

  return (
    <div className="group relative rounded-lg overflow-hidden border border-border bg-card hover:border-primary/30 transition-all">
      {/* Media Display */}
      <div className="aspect-video relative bg-muted flex items-center justify-center overflow-hidden">
        {isImage && (
          <img src={post.mediaUrl} alt={post.title} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = ""; }} />
        )}
        {isVideo && (
          <>
            {isDirectVideo ? (
              <video src={post.mediaUrl} controls className="w-full h-full object-cover" />
            ) : thumbnailSrc ? (
              <div className="relative w-full h-full cursor-pointer" onClick={() => window.open(post.mediaUrl, "_blank")}>
                <img src={thumbnailSrc} alt={post.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                    <Film className="w-5 h-5 text-black ml-0.5" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground cursor-pointer" onClick={() => window.open(post.mediaUrl, "_blank")}>
                <Film className="w-10 h-10" />
                <span className="text-xs">Click to open</span>
              </div>
            )}
          </>
        )}
        {isDoc && (
          <a href={post.mediaUrl} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-2 text-muted-foreground hover:text-primary transition-colors w-full h-full justify-center">
            <FileText className="w-10 h-10" />
            <span className="text-xs">Open Document</span>
          </a>
        )}
      </div>
      {/* Info bar */}
      <div className="p-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={cn("shrink-0 w-5 h-5 flex items-center justify-center rounded text-xs",
            isImage && "bg-chart-1/10 text-chart-1",
            isVideo && "bg-chart-2/10 text-chart-2",
            isDoc && "bg-chart-3/10 text-chart-3",
          )}>
            {isImage && <ImageIcon className="w-3 h-3" />}
            {isVideo && <Video className="w-3 h-3" />}
            {isDoc && <FileText className="w-3 h-3" />}
          </span>
          <span className="text-xs font-medium truncate">{post.title}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-xs text-muted-foreground hidden sm:block">{format(new Date(post.createdAt), "MMM d")}</span>
          {canDelete && (
            <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive" onClick={onDelete}>
              <Trash2 className="w-3 h-3" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Niche Posts Panel ──────────────────────────────────────────────────────
function NichePostsPanel({ niche, canManage, onClose }: { niche: Niche; canManage: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [mediaTypeFilter, setMediaTypeFilter] = useState("all");
  const [showAddPost, setShowAddPost] = useState(false);
  const [postForm, setPostForm] = useState({ title: "", mediaType: "image" as "image" | "video" | "doc", inputMode: "url" as "url" | "file", mediaUrl: "", file: null as File | null });

  const mediaTypeParam = mediaTypeFilter !== "all" ? { mediaType: mediaTypeFilter as "image" | "video" | "doc" } : undefined;

  const { data: posts, isLoading } = useListNichePosts(
    niche.id,
    mediaTypeParam,
    { query: { queryKey: getListNichePostsQueryKey(niche.id, mediaTypeParam) } }
  );
  const createPost = useCreateNichePost();
  const deletePost = useDeleteNichePost();

  const invalidatePosts = () => {
    queryClient.invalidateQueries({ queryKey: getListNichePostsQueryKey(niche.id) });
    queryClient.invalidateQueries({ queryKey: getListNichesQueryKey() });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPostForm(f => ({ ...f, file }));
    const reader = new FileReader();
    reader.onload = (ev) => setPostForm(f => ({ ...f, mediaUrl: ev.target?.result as string }));
    reader.readAsDataURL(file);
  };

  const handleAddPost = () => {
    if (!postForm.title || !postForm.mediaUrl) {
      toast({ variant: "destructive", title: "Title and media are required" });
      return;
    }
    createPost.mutate({ id: niche.id, data: { title: postForm.title, mediaType: postForm.mediaType, mediaUrl: postForm.mediaUrl } }, {
      onSuccess: () => {
        invalidatePosts();
        setShowAddPost(false);
        setPostForm({ title: "", mediaType: "image", inputMode: "url", mediaUrl: "", file: null });
        toast({ title: "Post added" });
      },
      onError: () => toast({ variant: "destructive", title: "Failed to add post" }),
    });
  };

  const handleDeletePost = (postId: number) => {
    deletePost.mutate({ id: niche.id, postId }, {
      onSuccess: () => { invalidatePosts(); toast({ title: "Post removed" }); },
      onError: () => toast({ variant: "destructive", title: "Failed to remove post" }),
    });
  };

  const mediaTypeIcon = { image: <ImageIcon className="w-4 h-4" />, video: <Video className="w-4 h-4" />, doc: <FileText className="w-4 h-4" /> };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-5 border-b border-border shrink-0">
        <div>
          <h2 className="font-bold text-lg">{niche.name}</h2>
          <p className="text-sm text-muted-foreground">{niche.category} · {niche.contentCount.posts} posts</p>
        </div>
        <div className="flex items-center gap-2">
          {canManage && (
            <Button size="sm" className="gap-1.5" onClick={() => setShowAddPost(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Post
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={onClose}><X className="w-5 h-5" /></Button>
        </div>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2 px-5 py-3 border-b border-border shrink-0">
        {["all", "image", "video", "doc"].map(t => (
          <button key={t} onClick={() => setMediaTypeFilter(t)} className={cn("px-3 py-1 rounded-full text-xs font-medium transition-colors capitalize",
            mediaTypeFilter === t ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent/20"
          )}>
            {t}
          </button>
        ))}
      </div>

      {/* Posts Grid */}
      <div className="flex-1 overflow-y-auto p-5">
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-video rounded-lg" />)}
          </div>
        ) : !posts?.length ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-16">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <ImageIcon className="w-7 h-7 text-muted-foreground" />
            </div>
            <h3 className="font-semibold mb-1">No posts yet</h3>
            <p className="text-sm text-muted-foreground">
              {canManage ? 'Click "Add Post" to upload images, videos, or docs.' : "No content has been added to this niche yet."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {posts.map(post => (
              <MediaPostCard key={post.id} post={post} canDelete={canManage} onDelete={() => handleDeletePost(post.id)} />
            ))}
          </div>
        )}
      </div>

      {/* Add Post Dialog */}
      <Dialog open={showAddPost} onOpenChange={setShowAddPost}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Post to {niche.name}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Post Title</Label>
              <Input placeholder="e.g. Gaming montage April 2025" value={postForm.title} onChange={e => setPostForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Media Type</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["image", "video", "doc"] as const).map(t => (
                  <button key={t} onClick={() => setPostForm(f => ({ ...f, mediaType: t, mediaUrl: "", file: null, inputMode: "url" }))}
                    className={cn("flex flex-col items-center gap-1.5 p-3 rounded-lg border text-xs font-medium capitalize transition-colors",
                      postForm.mediaType === t ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-border/80 text-muted-foreground"
                    )}>
                    {mediaTypeIcon[t]}
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Input mode toggle */}
            <div className="flex rounded-lg border border-border overflow-hidden">
              <button onClick={() => setPostForm(f => ({ ...f, inputMode: "url", mediaUrl: "", file: null }))}
                className={cn("flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors", postForm.inputMode === "url" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
                <LinkIcon className="w-3.5 h-3.5" /> URL / Link
              </button>
              <button onClick={() => setPostForm(f => ({ ...f, inputMode: "file", mediaUrl: "", file: null }))}
                className={cn("flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors", postForm.inputMode === "file" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
                <Upload className="w-3.5 h-3.5" /> Upload File
              </button>
            </div>

            {postForm.inputMode === "url" ? (
              <div className="space-y-1.5">
                <Label>{postForm.mediaType === "image" ? "Image URL" : postForm.mediaType === "video" ? "Video URL (YouTube, TikTok, MP4 link)" : "Document URL"}</Label>
                <Input placeholder={postForm.mediaType === "video" ? "https://youtube.com/watch?v=..." : "https://..."} value={postForm.mediaUrl} onChange={e => setPostForm(f => ({ ...f, mediaUrl: e.target.value }))} />
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>Upload {postForm.mediaType === "image" ? "Image" : postForm.mediaType === "video" ? "Video" : "Document"}</Label>
                <div className={cn("border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors", postForm.file && "border-primary/50 bg-primary/5")}>
                  <input type="file"
                    accept={postForm.mediaType === "image" ? "image/*" : postForm.mediaType === "video" ? "video/*" : ".pdf,.doc,.docx,.txt,.ppt,.pptx,.xls,.xlsx"}
                    className="hidden" id="file-upload" onChange={handleFileChange} />
                  <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-2">
                    <Upload className="w-8 h-8 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">{postForm.file ? postForm.file.name : "Click to select file"}</span>
                  </label>
                </div>
                <p className="text-xs text-muted-foreground">File is stored as data URL for demo purposes</p>
              </div>
            )}

            {/* Preview for image URL */}
            {postForm.mediaType === "image" && postForm.mediaUrl && postForm.inputMode === "url" && (
              <div className="rounded-lg overflow-hidden border border-border aspect-video">
                <img src={postForm.mediaUrl} alt="preview" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddPost(false)}>Cancel</Button>
            <Button onClick={handleAddPost} disabled={createPost.isPending}>
              {createPost.isPending ? "Adding..." : "Add Post"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function Niches() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === "super_admin" || user?.role === "admin";

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ListNichesStatus>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [editNiche, setEditNiche] = useState<Niche | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [openPostsNiche, setOpenPostsNiche] = useState<Niche | null>(null);

  const [form, setForm] = useState({ name: "", category: "Technology", platform: "both" as "youtube" | "tiktok" | "both", status: "active" as "active" | "paused" });

  const { data: niches, isLoading } = useListNiches({ search, status });
  const createNiche = useCreateNiche();
  const updateNiche = useUpdateNiche();
  const deleteNiche = useDeleteNiche();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListNichesQueryKey() });

  const openCreate = () => {
    setEditNiche(null);
    setForm({ name: "", category: "Technology", platform: "both", status: "active" });
    setShowCreate(true);
  };

  const openEdit = (niche: Niche) => {
    setEditNiche(niche);
    setForm({ name: niche.name, category: niche.category, platform: niche.platform, status: niche.status });
    setShowCreate(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) { toast({ variant: "destructive", title: "Name is required" }); return; }
    if (editNiche) {
      updateNiche.mutate({ id: editNiche.id, data: form }, {
        onSuccess: () => { invalidate(); setShowCreate(false); toast({ title: "Niche updated" }); },
        onError: () => toast({ variant: "destructive", title: "Failed to update niche" }),
      });
    } else {
      createNiche.mutate({ data: form }, {
        onSuccess: () => { invalidate(); setShowCreate(false); toast({ title: "Niche created" }); },
        onError: () => toast({ variant: "destructive", title: "Failed to create niche" }),
      });
    }
  };

  const handleDelete = (id: number) => {
    deleteNiche.mutate({ id }, {
      onSuccess: () => { invalidate(); setDeletingId(null); toast({ title: "Niche deleted" }); },
      onError: () => toast({ variant: "destructive", title: "Failed to delete niche" }),
    });
  };

  return (
    <div className="flex h-[calc(100vh-0px)] overflow-hidden">
      {/* Main list */}
      <div className={cn("flex-1 overflow-y-auto transition-all", openPostsNiche ? "hidden lg:block lg:max-w-[55%]" : "")}>
        <div className="p-6 md:p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Niche Manager</h1>
              <p className="text-muted-foreground mt-1">Manage your active content categories</p>
            </div>
            {isAdmin && (
              <Button className="gap-2" onClick={openCreate}>
                <Plus className="w-4 h-4" /> Create Niche
              </Button>
            )}
          </div>

          <div className="flex flex-col md:flex-row justify-between gap-4 items-center bg-card p-2 rounded-lg border shadow-sm">
            <Tabs value={status} onValueChange={(v) => setStatus(v as ListNichesStatus)} className="w-full md:w-auto">
              <TabsList className="w-full md:w-auto">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="active">Active</TabsTrigger>
                <TabsTrigger value="paused">Paused</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search niches..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {Array.from({ length: 4 }).map(i => <Skeleton key={String(i)} className="h-52 rounded-xl" />)}
            </div>
          ) : !niches?.length ? (
            <div className="text-center py-20 bg-card rounded-lg border border-dashed">
              <Target className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium">No niches found</h3>
              <p className="text-muted-foreground mt-1">Try adjusting your search or filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {niches.map(niche => (
                <Card
                  key={niche.id}
                  className={cn(
                    "shadow-sm border-border/50 hover:shadow-md transition-all group relative overflow-hidden cursor-pointer",
                    openPostsNiche?.id === niche.id && "border-primary/50 ring-1 ring-primary/20"
                  )}
                  onClick={() => setOpenPostsNiche(openPostsNiche?.id === niche.id ? null : niche)}
                >
                  <div className={`absolute top-0 left-0 w-1 h-full ${niche.status === "active" ? "bg-primary" : "bg-muted"}`} />
                  <CardHeader className="pb-3 flex flex-row items-start justify-between">
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        {niche.name}
                        <Badge variant={niche.status === "active" ? "default" : "secondary"} className="text-xs">{niche.status}</Badge>
                      </CardTitle>
                      <CardDescription className="mt-1.5">{niche.category}</CardDescription>
                    </div>
                    {isAdmin && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2" onClick={e => e.stopPropagation()}>
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openEdit(niche); }}><Pencil className="w-4 h-4 mr-2" />Edit Niche</DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setOpenPostsNiche(niche); }}><ImageIcon className="w-4 h-4 mr-2" />Manage Posts</DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={(e) => { e.stopPropagation(); setDeletingId(niche.id); }}>
                            <Trash2 className="w-4 h-4 mr-2" />Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-2">
                      {(niche.platform === "youtube" || niche.platform === "both") && (
                        <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20 gap-1.5 py-1">
                          <SiYoutube className="w-3.5 h-3.5" /> YouTube
                        </Badge>
                      )}
                      {(niche.platform === "tiktok" || niche.platform === "both") && (
                        <Badge variant="outline" className="bg-[#00f2fe]/10 text-[#00f2fe] border-[#00f2fe]/20 gap-1.5 py-1">
                          <SiTiktok className="w-3 h-3" /> TikTok
                        </Badge>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
                      <div className="space-y-1">
                        <div className="text-xs text-muted-foreground flex items-center gap-1.5"><BarChart2 className="w-3.5 h-3.5" />Engagement Rate</div>
                        <div className="text-xl font-semibold">{niche.engagementRate}%</div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-xs text-muted-foreground flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" />Total Posts</div>
                        <div className="text-xl font-semibold">{niche.contentCount.posts}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-muted-foreground bg-secondary/50 p-2.5 rounded-md">
                      <div className="flex items-center gap-1.5 text-chart-2" title="Videos"><Video className="w-4 h-4" />{niche.contentCount.videos}</div>
                      <div className="flex items-center gap-1.5 text-chart-1" title="Images"><ImageIcon className="w-4 h-4" />{niche.contentCount.images}</div>
                      <div className="flex items-center gap-1.5 text-chart-3" title="Documents"><FileText className="w-4 h-4" />{niche.contentCount.docs}</div>
                    </div>

                    <p className="text-xs text-primary/70 font-medium">Click to view posts →</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Posts Panel */}
      {openPostsNiche && (
        <div className="w-full lg:w-[45%] border-l border-border bg-background flex flex-col h-full">
          <NichePostsPanel niche={openPostsNiche} canManage={isAdmin} onClose={() => setOpenPostsNiche(null)} />
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editNiche ? "Edit Niche" : "Create Niche"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Niche Name</Label>
              <Input placeholder="e.g. Gaming Clips" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Platform</Label>
                <Select value={form.platform} onValueChange={v => setForm(f => ({ ...f, platform: v as "youtube" | "tiktok" | "both" }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="youtube">YouTube</SelectItem>
                    <SelectItem value="tiktok">TikTok</SelectItem>
                    <SelectItem value="both">Both</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as "active" | "paused" }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createNiche.isPending || updateNiche.isPending}>
              {(createNiche.isPending || updateNiche.isPending) ? "Saving..." : editNiche ? "Update Niche" : "Create Niche"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deletingId !== null} onOpenChange={() => setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Niche</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete the niche and all its posts. This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deletingId && handleDelete(deletingId)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
