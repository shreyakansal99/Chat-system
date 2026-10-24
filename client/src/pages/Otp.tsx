import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useUserStore } from "../store/useUserStore";

interface LocationState {
  email?: string;
}

export default function Otp() {
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state as LocationState | null;
  const email = state?.email ?? "";

  const { verifyEmail, loading } = useUserStore();

  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");

  const handleOtpChange = (value: string) => {
    const numbersOnly = value.replace(/\D/g, "").slice(0, 6);

    setOtp(numbersOnly);
    setOtpError("");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (otp.length !== 6) {
      setOtpError("Please enter the 6-digit verification code.");
      return;
    }

    const success = await verifyEmail(otp);

    if (success) {
      navigate("/");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8 text-foreground">
      <Card className="w-full max-w-md shadow-lg shadow-primary/5">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Enter verification code</CardTitle>

          <CardDescription>
            Enter the 6-digit code sent to{" "}
            <span className="font-medium text-foreground">{email || "your Gmail"}</span>
            .
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="otp">Verification code</Label>

              <Input
                id="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Enter 6-digit code"
                value={otp}
                onChange={(event) =>
                  handleOtpChange(event.target.value)
                }
                maxLength={6}
                className="text-center text-lg tracking-[0.35em] transition-all hover:border-primary/40 focus-visible:border-primary/60 focus-visible:ring-primary/20"
                aria-invalid={Boolean(otpError)}
              />

              {otpError && (<p className="text-sm text-destructive">{otpError}</p>)}
            </div>

            <Button
              type="submit"
              className="w-full shadow-sm transition-all hover:shadow-md active:scale-95"
              disabled={loading}
            >
              {loading ? "Verifying..." : "Verify"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}