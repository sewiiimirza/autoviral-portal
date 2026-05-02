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
import { Search, Plus, ExternalLink, Pencil, Trash2, Zap, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const CATEGORIES = ["AI Writing", "Design", "SEO", "Automation", "Analytics"] as const;

const CATEGORY_COLORS: Record<string, string> = {
  "AI Writing": "bg-chart-1/10 text-chart-1",
  "Design": "bg-chart-2/10 text-chart-2",
  "SEO": "bg-chart-3/10 text-chart-3",
  "Automation": "bg-chart-4/10 text-chart-4",
  "Analytics": "bg-chart-5/10 text-chart-5",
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

  const [form, setForm] = useState({ name: "", description: "", category: "AI Writing", status: "active", launchUrl: "" });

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
    setForm({ name: "", description: "", category: "AI Writing", status: "active", launchUrl: "" });
    setShowModal(true);
  };

  const openEdit = (tool: Tool) => {
    setEditTool(tool);
    setForm({ name: tool.name, description: tool.description, category: tool.category, status: tool.status, launchUrl: tool.launchUrl ?? "" });
    setShowModal(true);
  };

  const handleSave = () => {
    const data = { ...form, launchUrl: form.launchUrl || null, status: form.status as "active" | "inactive", category: form.category as typeof CATEGORIES[number] };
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
          <Button size="sm" className="ml-auto" onClick={() => {}}>Get Access</Button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search tools..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" data-testid="input-search" />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-48" data-testid="select-category">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 w-full rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tools?.map((tool) => (
            <Card key={tool.id} data-testid={`card-tool-${tool.id}`} className={`bg-card border-border transition-all hover:border-primary/30 ${tool.status === "inactive" ? "opacity-60" : ""}`}>
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-sm">{tool.name}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[tool.category] ?? "bg-muted text-muted-foreground"}`}>{tool.category}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{tool.description}</p>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(tool)} data-testid={`button-edit-tool-${tool.id}`}><Pencil className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setDeletingId(tool.id)} data-testid={`button-delete-tool-${tool.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Zap className="w-3 h-3" />
                    <span>{tool.usageCount.toLocaleString()} uses</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={tool.status === "active" ? "default" : "secondary"} className="text-xs">{tool.status}</Badge>
                    {tool.launchUrl && tool.status === "active" && (
                      <Button size="sm" className="h-7 text-xs gap-1" onClick={() => window.open(tool.launchUrl!, "_blank")} data-testid={`button-launch-tool-${tool.id}`}>
                        <ExternalLink className="w-3 h-3" /> Launch
                      </Button>
                    )}
                    {tool.status === "inactive" && (
                      <Button size="sm" className="h-7 text-xs" disabled>Unavailable</Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editTool ? "Edit Tool" : "Add New Tool"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} data-testid="input-tool-name" />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} data-testid="input-tool-description" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger data-testid="select-tool-category"><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger data-testid="select-tool-status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Launch URL (optional)</Label>
              <Input value={form.launchUrl} onChange={e => setForm(f => ({ ...f, launchUrl: e.target.value }))} placeholder="https://" data-testid="input-tool-url" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createTool.isPending || updateTool.isPending} data-testid="button-save-tool">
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
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deletingId && handleDelete(deletingId)} data-testid="button-confirm-delete-tool">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
