import jwt from "jsonwebtoken";
import { Response } from "express";
import { IUser } from "../models/user.model";

export const generateToken = (res: Response, user: IUser) => {
    const token = jwt.sign(
        { userId: user._id },
        process.env.SECRET_KEY!,
        { expiresIn: "30d" }
    );

    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days, matches token expiry, user logged in
    });

    return token;
};