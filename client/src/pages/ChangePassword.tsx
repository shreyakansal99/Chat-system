import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUserStore } from "@/store/useUserStore";

export default function ChangePassword() {
  const navigate = useNavigate();
  const { changePassword, loading } = useUserStore();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordError, setNewPasswordError] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);

  const [showNewPassword, setShowNewPassword] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (newPassword.length < 8) {
      setNewPasswordError("New password must be at least 8 characters.");
      return;
    }
    setNewPasswordError("");

    const success = await changePassword(currentPassword, newPassword);

    if (success) {
      setCurrentPassword("");
      setNewPassword("");
      navigate("/settings");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="mb-2 -ml-2"
            aria-label="Back to settings"
            onClick={() => navigate("/settings")}
          >
            <ArrowLeft />
          </Button>

          <CardTitle className="text-2xl">Change Password</CardTitle>

          <CardDescription>
            Update your password to keep your account secure.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Current Password */}
            <div className="space-y-2">
              <Label htmlFor="current-password">Current Password</Label>

              <div className="relative">
                <Input
                  id="current-password"
                  type={
                    showCurrentPassword
                      ? "text"
                      : "password"
                  }
                  value={currentPassword}
                  onChange={(event) =>
                    setCurrentPassword(event.target.value)
                  }
                  placeholder="Enter your current password"
                  className="pr-10"
                  required
                />

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 size-8 -translate-y-1/2"
                  onClick={() =>
                    setShowCurrentPassword(
                      (current) => !current
                    )
                  }
                  aria-label={
                    showCurrentPassword
                      ? "Hide current password"
                      : "Show current password"
                  }
                >
                  {showCurrentPassword ? (<EyeOff />) : (<Eye />)}
                </Button>
              </div>
            </div>

            {/* New Password */}
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>

              <div className="relative">
                <Input
                  id="new-password"
                  type={
                    showNewPassword ? "text" : "password"
                  }
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    setNewPasswordError("");
                  }}
                  placeholder="Enter your new password"
                  className="pr-10"
                  aria-invalid={Boolean(newPasswordError)}
                  required
                />

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 size-8 -translate-y-1/2"
                  onClick={() => setShowNewPassword((current) => !current)}
                  aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                >
                  {showNewPassword ? (<EyeOff />) : (<Eye />)}
                </Button>
              </div>

              {newPasswordError ? (
                <p className="text-sm text-destructive">
                  {newPasswordError}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Use a strong password that you don't use
                  elsewhere.
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Changing password..." : "Change Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}