import { Eye, EyeOff, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "../components/ui/label";

import ThemeToggle from "../components/common/ThemeToggle";
import { useUserStore } from "../store/useUserStore";

export default function Login() {
  const navigate = useNavigate();
  const { login, loading } = useUserStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [emailError, setEmailError] = useState("");
  const [loginError, setLoginError] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setEmailError("");
    setLoginError("");

    if (!/^[^\s@]+@gmail\.com$/i.test(email)) {
      setEmailError("Please enter a valid Gmail address.");
      return;
    }

    if (!password) {
      setLoginError("Please enter your password.");
      return;
    }

    const success = await login({ email, password });

    if (success) {
      navigate("/");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-md shadow-lg shadow-primary/5">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[0_4px_10px_-2px] shadow-primary/50">
            <MessageCircle />
          </div>

          <CardTitle className="text-2xl">Welcome back</CardTitle>

          <CardDescription>
            Sign in to continue to your conversations.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Gmail address</Label>

              <Input
                id="email"
                type="email"
                placeholder="you@gmail.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setEmailError("");
                  setLoginError("");
                }}
                aria-invalid={Boolean(emailError)}
                className="transition-all hover:border-primary/40 focus-visible:border-primary/60 focus-visible:ring-primary/20"
              />

              {emailError && (<p className="text-sm text-destructive">{emailError}</p>)}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>

              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setLoginError("");
                  }}
                  className="pr-10 transition-all hover:border-primary/40 focus-visible:border-primary/60 focus-visible:ring-primary/20"
                  aria-invalid={Boolean(loginError)}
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

              {loginError && (<p className="text-sm text-destructive">{loginError}</p>)}
            </div>

            <Button
              type="submit"
              className="w-full shadow-sm transition-all hover:shadow-md active:scale-95"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login"}
            </Button>
          </form>
        </CardContent>

        <p className="mt-6 pb-6 text-center text-sm text-muted-foreground">
          Don't have an account?{" "}
          <Link to="/signup" className="font-medium text-primary hover:underline">Create one</Link>
        </p>
      </Card>
    </main>
  );
}