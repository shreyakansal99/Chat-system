import { LockKeyhole, LogOut, Moon, Sun, User, Trash2} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, 
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,} from "@/components/ui/alert-dialog";
import { useTheme } from "@/context/ThemeContext";
import { useUserStore } from "@/store/useUserStore";

export default function Settings() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { logout, deleteAccount } = useUserStore();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleDeleteAccount = async () => {
    const success = await deleteAccount();
    if (success) {
      navigate("/signup");
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>

          <p className="mt-2 text-muted-foreground">Manage your Chat System preferences.</p>
        </div>

        {/* Appearance */}
        <Card className="border-primary/20 shadow-lg shadow-primary/5">
          <CardHeader>
            <CardTitle>Appearance</CardTitle>

            <CardDescription>
              Choose how Chat System looks.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-medium">Theme</p>
                <p className="mt-1 text-sm text-muted-foreground">Switch between light and dark mode.</p>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={toggleTheme}
                className="group shrink-0 ring-2 ring-transparent transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary hover:ring-primary/20"
              >
                {theme === "light" ? (
                  <Moon className="size-4 transition-transform group-hover:scale-125" />
                ) : (
                  <Sun className="size-4 transition-transform group-hover:scale-125" />
                )}

                {theme === "light" ? "Dark" : "Light"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Account */}
        <Card className="mt-6 border-primary/20 shadow-lg shadow-primary/5">
          <CardHeader>
            <CardTitle>Account</CardTitle>

            <CardDescription>
              Manage your account and security.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-1">
            {/* Profile */}
            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="flex w-full items-center justify-between rounded-lg p-3 text-left transition-colors hover:bg-primary/10"
            >
              <div className="flex min-w-0 items-center gap-3">
                <User className="size-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="font-medium">Profile</p>
                  <p className="mt-1 text-sm text-muted-foreground">Manage your profile information.</p>
                </div>
              </div>

              <span className="ml-4 text-lg text-muted-foreground"> → </span>
            </button>

            {/* Change Password */}
            <button
              type="button"
              onClick={() => navigate("/change-password")}
              className="flex w-full items-center justify-between rounded-lg p-3 text-left transition-colors hover:bg-primary/10"
            >
              <div className="flex min-w-0 items-center gap-3">
                <LockKeyhole className="size-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="font-medium">Change Password</p>
                  <p className="mt-1 text-sm text-muted-foreground">Update your account password.</p>
                </div>
              </div>

              <span className="ml-4 text-lg text-muted-foreground"> → </span>
            </button>
          </CardContent>
        </Card>

        {/* Log Out */}
        <Card className="mt-6 border-primary/20 shadow-lg shadow-primary/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Log Out</CardTitle>
              <CardDescription>
                Sign out of your Chat System account.
              </CardDescription>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex shrink-0 items-center gap-2 rounded-md bg-destructive/10 px-4 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/20"
            >
              <LogOut className="size-4" />
              Log Out
            </button>
          </CardHeader>
        </Card>

        {/* Delete Account */}
        <Card className="mt-6 border-primary/20 shadow-lg shadow-primary/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-destructive">Delete Account</CardTitle>
              <CardDescription>
                Permanently delete your account and all associated data.
              </CardDescription>
            </div>

            <AlertDialog>
              <AlertDialogTrigger className="inline-flex shrink-0 items-center gap-2 rounded-md bg-destructive/10 px-4 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/20">
                <Trash2 className="size-4" />
                Delete Account
              </AlertDialogTrigger>

              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete your account, all your conversations, and all messages.
                    This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteAccount}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Yes, delete my account
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardHeader>
        </Card>
      </div>
    </main>
  );
}