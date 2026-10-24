import { Eye, EyeOff, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

import { useUserStore } from "../store/useUserStore";

export default function Signup() {
  const navigate = useNavigate();
  const { signup, loading } = useUserStore();

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("@");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [emailError, setEmailError] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const validateEmail = (value: string) => {
    if (!value) {
      return "Gmail is required.";
    }

    if (!/^[^\s@]+@gmail\.com$/i.test(value)) {
      return "Please enter a valid Gmail address.";
    }

    return "";
  };

  const validateUsername = (value: string) => {
    if (!value.startsWith("@")) {
      return "Username must start with @.";
    }

    const usernameWithoutAt = value.slice(1);

    if (usernameWithoutAt.length < 5) {
      return "Username must be at least 5 characters.";
    }

    if (usernameWithoutAt.length > 20) {
      return "Username must be at most 20 characters.";
    }

    if (!/^[A-Za-z0-9_]+$/.test(usernameWithoutAt)) {
      return "Only letters, numbers, and _ are allowed.";
    }

    return "";
  };

  const validatePassword = (value: string) => {
    if (value.length < 8) {
      return "Password must be at least 8 characters.";
    }

    return "";
  };

  const handleUsernameChange = (value: string) => {
    if (!value.startsWith("@")) {
      value = `@${value.replace(/^@+/, "")}`;
    }

    setUsername(value);
    setUsernameError("");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const newEmailError = validateEmail(email);
    const newUsernameError = validateUsername(username);
    const newPasswordError = validatePassword(password);

    setEmailError(newEmailError);
    setUsernameError(newUsernameError);
    setPasswordError(newPasswordError);

    if (newEmailError || newUsernameError || newPasswordError) {
      return;
    }

    const success = await signup({username, email, password});

    if (success) {
      navigate("/verify-email", {
        state: {email, username},
      });
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8 text-foreground">
      <Card className="w-full max-w-md shadow-lg shadow-primary/5">
        <CardHeader className="space-y-2">
          <div className="mx-auto mb-1 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[0_4px_10px_-2px] shadow-primary/50">
            <UserPlus className="size-5" />
          </div>

          <CardTitle className="text-center text-2xl">Create your account</CardTitle>

          <CardDescription className="text-center">
            Sign up to start chatting with people.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="signup-email">Gmail</Label>

              <Input
                id="signup-email"
                type="email"
                placeholder="you@gmail.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setEmailError("");
                }}
                aria-invalid={Boolean(emailError)}
                className="transition-all hover:border-primary/40 focus-visible:border-primary/60 focus-visible:ring-primary/20"
              />

              {emailError && (<p className="text-sm text-destructive">{emailError}</p>)}
            </div>

            {/* Username */}
            <div className="space-y-2">
              <Label htmlFor="signup-username">Username</Label>

              <Input
                id="signup-username"
                type="text"
                placeholder="@username"
                value={username}
                onChange={(event) =>
                  handleUsernameChange(event.target.value)
                }
                aria-invalid={Boolean(usernameError)}
                className="transition-all hover:border-primary/40 focus-visible:border-primary/60 focus-visible:ring-primary/20"
              />

              <p className="text-xs text-muted-foreground">
                5–20 characters after @. Letters, numbers, and _
                only.
              </p>

              {usernameError && (<p className="text-sm text-destructive">{usernameError}</p>)}
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="signup-password">Password</Label>

              <div className="relative">
                <Input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setPasswordError("");
                  }}
                  className="pr-10 transition-all hover:border-primary/40 focus-visible:border-primary/60 focus-visible:ring-primary/20"
                  aria-invalid={Boolean(passwordError)}
                />

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 size-8 -translate-y-1/2"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </Button>
              </div>

              <p className="text-xs text-muted-foreground">At least 8 characters.</p>

              {passwordError && (<p className="text-sm text-destructive">{passwordError}</p>)}
            </div>

            {/* Submit */}
            <Button
              type="submit"
              className="w-full shadow-sm transition-all hover:shadow-md active:scale-95"
              disabled={loading}
            >
              {loading ? "Creating account..." : "Create Account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Log in
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
