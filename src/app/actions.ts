"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ensureCandidate } from "@/lib/account";
import { authConfigured, getAuth } from "@/lib/auth/server";
import { dbConfigured } from "@/lib/db";
import { GUEST_COOKIE, cleanName, decodeGuest, safeNext } from "@/lib/guest";

export interface AuthFormState {
  error?: string;
  notice?: string;
  name?: string;
  email?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

function friendlyError(error: { code?: string; message?: string; status?: number }, mode: "sign-in" | "sign-up"): string {
  const code = (error.code ?? "").toUpperCase();
  if (code.includes("ALREADY_EXISTS") || code.includes("USER_EXISTS")) return "An account with this email already exists. Sign in instead.";
  if (code.includes("INVALID_EMAIL_OR_PASSWORD") || code.includes("INVALID_CREDENTIALS") || code.includes("INVALID_PASSWORD")) return "That email and password don't match. Check them and try again.";
  if (code.includes("EMAIL_NOT_VERIFIED")) return "Verify your email first: check your inbox for the link or code we sent.";
  if (code.includes("PASSWORD_TOO_SHORT")) return `Use at least ${MIN_PASSWORD} characters for your password.`;
  if (code.includes("PASSWORD_TOO_LONG")) return `Use at most ${MAX_PASSWORD} characters for your password.`;
  if (code.includes("INVALID_EMAIL")) return "Enter a valid email address.";
  if (error.status === 429 || code.includes("TOO_MANY")) return "Too many attempts. Wait a minute, then try again.";
  console.error(`[auth] ${mode} failed`, error.code, error.status, error.message);
  return mode === "sign-in" ? "We couldn't sign you in just now. Please try again." : "We couldn't create your account just now. Please try again.";
}

function readCredentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 254),
    password: String(formData.get("password") ?? ""),
    next: safeNext(formData.get("next")),
  };
}

const unconfigured = (): AuthFormState => ({ error: "Accounts aren't set up on this server yet (missing Neon Auth or database settings)." });

/** Creates an account, signs it in, and gives it a candidate number (reusing a guest's, if there was one). */
export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const { email, password, next } = readCredentials(formData);
  const name = cleanName(formData.get("name"));
  const echo = { name, email };
  if (!authConfigured() || !dbConfigured()) return { ...unconfigured(), ...echo };
  if (!name) return { error: "Enter your name.", ...echo };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address.", ...echo };
  if (password.length < MIN_PASSWORD) return { error: `Use at least ${MIN_PASSWORD} characters for your password.`, ...echo };
  if (password.length > MAX_PASSWORD) return { error: `Use at most ${MAX_PASSWORD} characters for your password.`, ...echo };

  const { data, error } = await getAuth().signUp.email({ name, email, password });
  if (error || !data) return { error: friendlyError(error ?? {}, "sign-up"), ...echo };

  const store = await cookies();
  const guest = decodeGuest(store.get(GUEST_COOKIE)?.value);
  try {
    await ensureCandidate(data.user.id, guest?.id);
    store.delete(GUEST_COOKIE);
  } catch (e) {
    // The account exists; the candidate row is created on the next page load instead.
    console.error("[auth] could not create candidate row at sign-up", e);
  }

  // With "verify email at sign-up" turned on in Neon Auth, there is no session until the email is verified.
  if (!data.token) return { notice: "Account created. Check your email to verify it, then sign in.", email };
  redirect(next);
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const { email, password, next } = readCredentials(formData);
  if (!authConfigured() || !dbConfigured()) return { ...unconfigured(), email };
  if (!EMAIL_RE.test(email) || !password) return { error: "Enter your email and password.", email };

  const { data, error } = await getAuth().signIn.email({ email, password });
  if (error || !data) return { error: friendlyError(error ?? {}, "sign-in"), email };

  try {
    const store = await cookies();
    await ensureCandidate(data.user.id, decodeGuest(store.get(GUEST_COOKIE)?.value)?.id);
    store.delete(GUEST_COOKIE);
  } catch (e) {
    console.error("[auth] could not load candidate row at sign-in", e);
  }
  redirect(next);
}

/** Signs out on this device. Saved progress stays in the browser, under the candidate number. */
export async function signOut() {
  if (authConfigured()) await getAuth().signOut();
  redirect("/");
}
