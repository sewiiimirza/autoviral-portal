import { useState, useEffect } from "react";
import { useGetProfile, useUpdateProfile, useChangePassword, getGetProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { User, Mail, Lock, CreditCard, Calendar, Moon, Sun, Shield, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function Profile() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDark, setIsDark] = useState(document.documentElement.classList.contains("dark"));

  const { data: profile, isLoading } = useGetProfile();
  const updateProfile = useUpdateProfile();
  const changePassword = useChangePassword();

  const [profileForm, setProfileForm] = useState({ name: "", email: "" });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setProfileForm({ name: profile.name, email: profile.email });
    }
  }, [profile]);

  const toggleDark = (checked: boolean) => {
    setIsDark(checked);
    if (checked) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const handleSaveProfile = () => {
    updateProfile.mutate({ data: profileForm }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() });
        setProfileSaved(true);
        setTimeout(() => setProfileSaved(false), 2000);
        toast({ title: "Profile updated" });
      },
      onError: () => toast({ variant: "destructive", title: "Failed to update profile" }),
    });
  };

  const handleChangePassword = () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({ variant: "destructive", title: "Passwords do not match" });
      return;
    }
    changePassword.mutate({ data: { currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword } }, {
      onSuccess: () => {
        setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
        toast({ title: "Password changed successfully" });
      },
      onError: () => toast({ variant: "destructive", title: "Incorrect current password" }),
    });
  };

  const initials = profile?.name?.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() ?? "??";

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <p className="text-muted-foreground mt-1">Manage your account settings and preferences</p>
      </div>

      {/* Avatar & Identity */}
      <Card className="bg-card border-border">
        <CardContent className="p-6 flex items-center gap-6">
          {isLoading ? <Skeleton className="h-20 w-20 rounded-full" /> : (
            <Avatar className="h-20 w-20 ring-2 ring-primary/20">
              {profile?.avatarUrl && <AvatarImage src={profile.avatarUrl} alt={profile.name} />}
              <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold">{initials}</AvatarFallback>
            </Avatar>
          )}
          <div className="flex-1">
            {isLoading ? <Skeleton className="h-6 w-40 mb-2" /> : (
              <>
                <h2 className="text-xl font-bold">{profile?.name}</h2>
                <p className="text-muted-foreground text-sm">{profile?.email}</p>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-chart-4/10 text-chart-4 font-medium">
                    <Shield className="w-3 h-3" />{profile?.role?.replace("_", " ")}
                  </span>
                  {profile?.plan && (
                    <Badge variant="outline" className="text-xs gap-1">
                      <CreditCard className="w-3 h-3" />{profile.plan}
                    </Badge>
                  )}
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Edit Profile */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><User className="w-5 h-5 text-primary" /> Profile Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" value={profileForm.name} onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))} data-testid="input-profile-name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <Input id="email" type="email" value={profileForm.email} onChange={e => setProfileForm(f => ({ ...f, email: e.target.value }))} data-testid="input-profile-email" />
            </div>
          </div>
          <Button onClick={handleSaveProfile} disabled={updateProfile.isPending} className="gap-2" data-testid="button-save-profile">
            {profileSaved ? <><Check className="w-4 h-4" />Saved</> : updateProfile.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Lock className="w-5 h-5 text-primary" /> Change Password</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Current Password</Label>
            <Input type="password" value={passwordForm.currentPassword} onChange={e => setPasswordForm(f => ({ ...f, currentPassword: e.target.value }))} data-testid="input-current-password" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>New Password</Label>
              <Input type="password" value={passwordForm.newPassword} onChange={e => setPasswordForm(f => ({ ...f, newPassword: e.target.value }))} data-testid="input-new-password" />
            </div>
            <div className="space-y-1.5">
              <Label>Confirm New Password</Label>
              <Input type="password" value={passwordForm.confirmPassword} onChange={e => setPasswordForm(f => ({ ...f, confirmPassword: e.target.value }))} data-testid="input-confirm-password" />
            </div>
          </div>
          <Button variant="outline" onClick={handleChangePassword} disabled={changePassword.isPending} data-testid="button-change-password">
            {changePassword.isPending ? "Updating..." : "Update Password"}
          </Button>
        </CardContent>
      </Card>

      {/* Subscription info */}
      {profile?.plan && (
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><CreditCard className="w-5 h-5 text-primary" /> Subscription</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="font-semibold">{profile.plan}</p>
              {profile.renewalDate && (
                <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Renews {format(new Date(profile.renewalDate), "MMMM d, yyyy")}
                </p>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={() => window.location.href = "/billing"} data-testid="button-manage-plan">Manage Plan</Button>
          </CardContent>
        </Card>
      )}

      {/* Dark Mode Toggle */}
      <Card className="bg-card border-border">
        <CardContent className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isDark ? <Moon className="w-5 h-5 text-primary" /> : <Sun className="w-5 h-5 text-yellow-500" />}
            <div>
              <p className="font-medium">Appearance</p>
              <p className="text-sm text-muted-foreground">{isDark ? "Dark mode active" : "Light mode active"}</p>
            </div>
          </div>
          <Switch checked={isDark} onCheckedChange={toggleDark} data-testid="switch-dark-mode" />
        </CardContent>
      </Card>
    </div>
  );
}
