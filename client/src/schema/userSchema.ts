import { z } from "zod";

export const userSignupSchema = z.object({
    email: z
        .string()
        .min(1, "Email is required")
        .regex(/^[^\s@]+@gmail\.com$/i, "Please enter a valid Gmail address"),
    username: z
        .string()
        .min(1, "Username is required")
        .refine((val) => val.startsWith("@"), {
            message: "Username must start with @",
        })
        .refine((val) => val.slice(1).length >= 5, {
            message: "Username must be at least 5 characters",
        })
        .refine((val) => val.slice(1).length <= 20, {
            message: "Username must be at most 20 characters",
        })
        .refine((val) => /^@[A-Za-z0-9_]+$/.test(val), {
            message: "Only letters, numbers, and _ are allowed",
        }),
    password: z
        .string()
        .min(8, "Password must be at least 8 characters"),
});

export type SignupInputState = z.infer<typeof userSignupSchema>;

export const userLoginSchema = z.object({
    email: z.string().min(1, "Email is required").email("Please enter a valid email"),
    password: z.string().min(1, "Password is required"),
});

export type LoginInputState = z.infer<typeof userLoginSchema>;

export const verifyEmailSchema = z.object({
    otp: z
        .string()
        .length(6, "OTP must be 6 digits")
        .regex(/^\d{6}$/, "OTP must contain only numbers"),
});

export type VerifyEmailInputState = z.infer<typeof verifyEmailSchema>;

export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(8, "New password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
}).refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
});

export type ChangePasswordInputState = z.infer<typeof changePasswordSchema>;