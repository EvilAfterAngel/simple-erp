"use server";

import { AuthTokens } from "@/types/auth";
import { cookies } from "next/headers";


export async function setAuthCookies(tokens: AuthTokens) {
  const { accessToken, refreshToken } = tokens;

  // Save accessToken cookie
  (await
    // Save accessToken cookie
    cookies()).set("accessToken", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 5, // 5 minutes
    path: "/",
    sameSite: "strict",
  });

  // Save refreshToken cookie
  (await
    // Save refreshToken cookie
    cookies()).set("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60, // 60 minutes
    path: "/",
    sameSite: "strict",
  });
}