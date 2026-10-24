import { Mail } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface LocationState {
  email?: string;
  username?: string;
}

export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state as LocationState | null;

  const email = state?.email ?? "";

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8 text-foreground">
      <Card className="w-full max-w-md shadow-lg shadow-primary/5">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-14 items-center justify-center rounded-full bg-primary/10">
            <Mail className="size-7 text-primary" />
          </div>

          <CardTitle className="text-2xl">Verify your email</CardTitle>

          <CardDescription className="max-w-sm">
            We sent a verification code to{" "}
            <span className="font-medium text-foreground">{email || "your Gmail"}</span>
            .
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Button
            type="button"
            className="w-full shadow-sm transition-all hover:shadow-md active:scale-95"
            onClick={() =>
              navigate("/otp", {
                state: {email},
              })
            }
          >
            Enter Verification Code
          </Button>

          <Button
            type="button"
            variant="ghost"
            className="w-full hover:bg-primary/5 hover:text-primary"
            onClick={() => navigate("/signup")}
          >
            Back to Sign Up
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}