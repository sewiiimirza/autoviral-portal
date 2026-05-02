import { useState } from "react";
import { useListTools, useCreateTool, useUpdateTool, useDeleteTool, getListToolsQueryKey } from "@workspace/api-client-react";
import type { Tool } from "@workspace/api-client-react";
import { useAuth } from "@/components/AuthProvider";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Search, Plus, ExternalLink, Pencil, Trash2, Zap, AlertCircle, ImageIcon, Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const CATEGORIES = ["AI Writing", "Design", "SEO", "Automation", "Analytics"] as const;

const CATEGORY_COLORS: Record<string, string> = {
  "AI Writing": "bg-chart-1/10 text-chart-1",
  "Design": "bg-chart-2/10 text-chart-2",
  "SEO": "bg-chart-3/10 text-chart-3",
  "Automation": "bg-chart-4/10 text-chart-4",
  "Analytics": "bg-chart-5/10 text-chart-5",
};

const CATEGORY_DEFAULTS: Record<string, string> = {
  "AI Writing": "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=200&fit=crop",
  "Design": "https://images.unsplash.com/photo-1558655146-d09347e92766?w=400&h=200&fit=crop",
  "SEO": "https://images.unsplash.com/photo-1562577309-2592ab84b1bc?w=400&h=200&fit=crop",
  "Automation": "https://images.unsplash.com/photo-1518432031352-d6fc5c10da5a?w=400&h=200&fit=crop",
  "Analytics": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=200&fit=crop",
};

export default function Tools() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === "super_admin" || user?.role === "admin";

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editTool, setEditTool] = useState<Tool | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [imageInputMode, setImageInputMode] = useState<"url" | "upload">("url");

  const [form, setForm] = useState({
    name: "", description: "", category: "AI Writing",
    status: "active", launchUrl: "", imageUrl: "",
  });

  const params: Record<string, string> = {};
  if (search) params.search = search;
  if (category !== "all") params.category = category;

  const { data: tools, isLoading } = useListTools(params);
  const createTool = useCreateTool();
  const updateTool = useUpdateTool();
  const deleteTool = useDeleteTool();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListToolsQueryKey() });

  const openCreate = () => {
    setEditTool(null);
    setForm({ name: "", description: "", category: "AI Writing", status: "active", launchUrl: "", imageUrl: "" });
    setImageInputMode("url");
    setShowModal(true);
  };

  const openEdit = (tool: Tool) => {
    setEditTool(tool);
    setForm({
      name: tool.name, description: tool.description, category: tool.category,
      status: tool.status, launchUrl: tool.launchUrl ?? "", imageUrl: tool.imageUrl ?? "",
    });
    setImageInputMode("url");
    setShowModal(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setForm(f => ({ ...f, imageUrl: ev.target?.result as string }));
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    const data = {
      name: form.name,
      description: form.description,
      category: form.category as typeof CATEGORIES[number],
      status: form.status as "active" | "inactive",
      launchUrl: form.launchUrl || null,
      imageUrl: form.imageUrl || null,
    };
    if (editTool) {
      updateTool.mutate({ id: editTool.id, data }, {
        onSuccess: () => { invalidate(); setShowModal(false); toast({ title: "Tool updated" }); },
        onError: () => toast({ variant: "destructive", title: "Failed to update tool" }),
      });
    } else {
      createTool.mutate({ data }, {
        onSuccess: () => { invalidate(); setShowModal(false); toast({ title: "Tool created" }); },
        onError: () => toast({ variant: "destructive", title: "Failed to create tool" }),
      });
    }
  };

  const handleDelete = (id: number) => {
    deleteTool.mutate({ id }, {
      onSuccess: () => { invalidate(); setDeletingId(null); toast({ title: "Tool deleted" }); },
      onError: () => toast({ variant: "destructive", title: "Failed to delete tool" }),
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tools Hub</h1>
          <p className="text-muted-foreground mt-1">Powerful tools to supercharge your content pipeline</p>
        </div>
        {isAdmin && (
          <Button onClick={openCreate} className="gap-2">
            <Plus className="w-4 h-4" /> Add Tool
          </Button>
        )}
      </div>

      {!user?.plan && user?.role === "user" && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-5 flex items-center gap-4">
          <AlertCircle className="w-5 h-5 text-primary shrink-0" />
          <div>
            <p className="font-semibold text-sm">Subscription Required</p>
            <p className="text-sm text-muted-foreground">Subscribe to a plan to access all tools.</p>
          </div>
          <Button size="sm" className="ml-auto" onClick={() => window.location.href = "/billing"}>Get Access</Button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search tools..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="All Categories" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64 w-full rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tools?.map((tool) => {
            const coverImage = tool.imageUrl || CATEGORY_DEFAULTS[tool.category];
            return (
              <Card key={tool.id} className={cn("bg-card border-border transition-all hover:border-primary/30 overflow-hidden flex flex-col", tool.status === "inactive" && "opacity-60")}>
                {/* Cover image */}
                <div className="h-32 relative overflow-hidden bg-muted">
                  {coverImage && (
                    <img src={coverImage} alt={tool.name} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-card/80 to-transparent" />
                  <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between">
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium backdrop-blur-sm", CATEGORY_COLORS[tool.category] ?? "bg-muted text-muted-foreground")}>{tool.category}</span>
                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-6 w-6 bg-card/80 hover:bg-card" onClick={() => openEdit(tool)}><Pencil className="w-3 h-3" /></Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 bg-card/80 hover:bg-card text-destructive hover:text-destructive" onClick={() => setDeletingId(tool.id)}><Trash2 className="w-3 h-3" /></Button>
                      </div>
                    )}
                  </div>
                </div>

                <CardContent className="p-4 flex-1 flex flex-col space-y-3">
                  <div>
                    <h3 className="font-semibold text-sm">{tool.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{tool.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border mt-auto">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Zap className="w-3 h-3" />{tool.usageCount.toLocaleString()} uses
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={tool.status === "active" ? "default" : "secondary"} className="text-xs">{tool.status}</Badge>
                      {tool.launchUrl && tool.status === "active" ? (
                        <Button size="sm" className="h-7 text-xs gap-1" onClick={() => window.open(tool.launchUrl!, "_blank")}>
                          <ExternalLink className="w-3 h-3" /> Launch
                        </Button>
                      ) : tool.status === "inactive" ? (
                        <Button size="sm" className="h-7 text-xs" disabled>Unavailable</Button>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editTool ? "Edit Tool" : "Add New Tool"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2 max-h-[70vh] overflow-y-auto pr-1">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Launch URL (optional)</Label>
              <Input value={form.launchUrl} onChange={e => setForm(f => ({ ...f, launchUrl: e.target.value }))} placeholder="https://" />
            </div>

            {/* Image section */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5"><ImageIcon className="w-4 h-4" /> Cover Image (optional)</Label>
              <div className="flex rounded-lg border border-border overflow-hidden">
                <button onClick={() => setImageInputMode("url")} className={cn("flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors", imageInputMode === "url" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
                  URL / Link
                </button>
                <button onClick={() => setImageInputMode("upload")} className={cn("flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors", imageInputMode === "upload" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
                  <Upload className="w-3.5 h-3.5" /> Upload
                </button>
              </div>

              {imageInputMode === "url" ? (
                <Input value={form.imageUrl} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))} placeholder="https://example.com/image.jpg" />
              ) : (
                <div className={cn("border-2 border-dashed border-border rounded-lg p-4 text-center cursor-pointer hover:border-primary/50 transition-colors", form.imageUrl && form.imageUrl.startsWith("data:") && "border-primary/50 bg-primary/5")}>
                  <input type="file" accept="image/*" className="hidden" id="tool-image-upload" onChange={handleFileChange} />
                  <label htmlFor="tool-image-upload" className="cursor-pointer flex flex-col items-center gap-2">
                    <Upload className="w-6 h-6 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">{form.imageUrl && form.imageUrl.startsWith("data:") ? "Image selected ✓" : "Click to select image"}</span>
                  </label>
                </div>
              )}

              {form.imageUrl && (
                <div className="rounded-lg overflow-hidden border border-border h-28">
                  <img src={form.imageUrl} alt="preview" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createTool.isPending || updateTool.isPending}>
              {(createTool.isPending || updateTool.isPending) ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deletingId !== null} onOpenChange={() => setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tool</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove this tool. This action cannot be undone.</AlertDialogDescription>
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
