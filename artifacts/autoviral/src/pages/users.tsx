import { useState } from "react";
import {
  useListUsers, useCreateUser, useUpdateUser, useDeleteUser, useSuspendUser,
  getListUsersQueryKey
} from "@workspace/api-client-react";
import type { User } from "@workspace/api-client-react";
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
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Plus, MoreHorizontal, UserX, Pencil, Trash2, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const ROLE_COLORS: Record<string, string> = {
  super_admin: "bg-chart-4/10 text-chart-4",
  admin: "bg-chart-1/10 text-chart-1",
  user: "bg-muted text-muted-foreground",
};

export default function Users() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useListUsers();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();
  const suspendUser = useSuspendUser();

  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "admin", canAccessNicheManager: false, canAccessAnalytics: false });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });

  const openCreate = () => {
    setEditUser(null);
    setForm({ name: "", email: "", password: "", role: "admin", canAccessNicheManager: false, canAccessAnalytics: false });
    setShowModal(true);
  };

  const openEdit = (user: User) => {
    setEditUser(user);
    setForm({
      name: user.name, email: user.email, password: "",
      role: user.role,
      canAccessNicheManager: user.permissions?.canAccessNicheManager ?? false,
      canAccessAnalytics: user.permissions?.canAccessAnalytics ?? false,
    });
    setShowModal(true);
  };

  const handleSave = () => {
    if (editUser) {
      updateUser.mutate({ id: editUser.id, data: {
        name: form.name, role: form.role as "admin" | "user",
        permissions: { canAccessNicheManager: form.canAccessNicheManager, canAccessAnalytics: form.canAccessAnalytics },
      }}, {
        onSuccess: () => { invalidate(); setShowModal(false); toast({ title: "User updated" }); },
        onError: () => toast({ variant: "destructive", title: "Failed to update user" }),
      });
    } else {
      createUser.mutate({ data: {
        name: form.name, email: form.email, password: form.password,
        role: form.role as "admin" | "user",
        permissions: { canAccessNicheManager: form.canAccessNicheManager, canAccessAnalytics: form.canAccessAnalytics },
      }}, {
        onSuccess: () => { invalidate(); setShowModal(false); toast({ title: "User created" }); },
        onError: () => toast({ variant: "destructive", title: "Failed to create user" }),
      });
    }
  };

  const handleDelete = (id: number) => {
    deleteUser.mutate({ id }, {
      onSuccess: () => { invalidate(); setDeletingId(null); toast({ title: "User deleted" }); },
      onError: (e: any) => toast({ variant: "destructive", title: e?.message || "Failed to delete user" }),
    });
  };

  const handleSuspend = (id: number) => {
    suspendUser.mutate({ id }, {
      onSuccess: () => { invalidate(); toast({ title: "User suspended" }); },
      onError: () => toast({ variant: "destructive", title: "Failed to suspend user" }),
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground mt-1">Manage admins and users across the platform</p>
        </div>
        <Button onClick={openCreate} className="gap-2" data-testid="button-create-user">
          <Plus className="w-4 h-4" /> Create Admin
        </Button>
      </div>

      <Card className="bg-card border-border overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="hidden md:table-cell">Plan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden lg:table-cell">Permissions</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users?.map((user) => (
                  <TableRow key={user.id} data-testid={`row-user-${user.id}`} className="border-border">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                            {user.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium leading-tight">{user.name}</p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[user.role]}`}>
                        {user.role.replace("_", " ")}
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <span className="text-sm text-muted-foreground">{user.plan ?? "Free"}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.status === "active" ? "default" : "secondary"}>{user.status}</Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {user.permissions?.canAccessNicheManager && <span className="bg-chart-1/10 text-chart-1 px-1.5 py-0.5 rounded">Niches</span>}
                        {user.permissions?.canAccessAnalytics && <span className="bg-chart-2/10 text-chart-2 px-1.5 py-0.5 rounded">Analytics</span>}
                        {!user.permissions?.canAccessNicheManager && !user.permissions?.canAccessAnalytics && user.role !== "super_admin" && <span className="text-muted-foreground/50">None</span>}
                        {user.role === "super_admin" && <span className="bg-chart-4/10 text-chart-4 px-1.5 py-0.5 rounded flex items-center gap-1"><Shield className="w-3 h-3" />Full Access</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      {user.role !== "super_admin" && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-actions-user-${user.id}`}>
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEdit(user)}><Pencil className="w-4 h-4 mr-2" />Edit Permissions</DropdownMenuItem>
                            {user.status === "active" && (
                              <DropdownMenuItem onClick={() => handleSuspend(user.id)}><UserX className="w-4 h-4 mr-2" />Suspend</DropdownMenuItem>
                            )}
                            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeletingId(user.id)}>
                              <Trash2 className="w-4 h-4 mr-2" />Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editUser ? "Edit User" : "Create Admin User"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} data-testid="input-user-name" />
              </div>
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={form.role} onValueChange={v => setForm(f => ({ ...f, role: v }))}>
                  <SelectTrigger data-testid="select-user-role"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="user">User</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {!editUser && (
              <>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} data-testid="input-user-email" />
                </div>
                <div className="space-y-1.5">
                  <Label>Password</Label>
                  <Input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} data-testid="input-user-password" />
                </div>
              </>
            )}
            {form.role === "admin" && (
              <div className="space-y-3 rounded-lg border border-border p-4">
                <p className="text-sm font-medium">Permissions</p>
                <div className="flex items-center justify-between">
                  <Label className="cursor-pointer">Niche Manager Access</Label>
                  <Switch checked={form.canAccessNicheManager} onCheckedChange={v => setForm(f => ({ ...f, canAccessNicheManager: v }))} data-testid="switch-niche-permission" />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="cursor-pointer">Analytics Access</Label>
                  <Switch checked={form.canAccessAnalytics} onCheckedChange={v => setForm(f => ({ ...f, canAccessAnalytics: v }))} data-testid="switch-analytics-permission" />
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createUser.isPending || updateUser.isPending} data-testid="button-save-user">
              {(createUser.isPending || updateUser.isPending) ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deletingId !== null} onOpenChange={() => setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete this user. This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deletingId && handleDelete(deletingId)} data-testid="button-confirm-delete-user">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
