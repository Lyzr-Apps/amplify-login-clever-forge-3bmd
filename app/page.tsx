"use client";

import React, { useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  FiMail,
  FiLock,
  FiUser,
  FiEye,
  FiEyeOff,
  FiLogOut,
  FiShield,
  FiCheck,
  FiAlertCircle,
  FiLoader,
  FiChevronDown,
  FiArrowLeft,
} from "react-icons/fi";
import { FcGoogle } from "react-icons/fc";
import { FaFacebook } from "react-icons/fa";

// ─── Types ──────────────────────────────────────────────────────────
type AuthView = "signin" | "signup" | "forgot-password" | "verify-code" | "reset-password";

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  code?: string;
  newPassword?: string;
}

interface UserSession {
  name: string;
  email: string;
  loginMethod: "email" | "google" | "facebook";
  loginTime: Date;
}

// ─── Validation Helpers ─────────────────────────────────────────────
const validateEmail = (email: string): string | undefined => {
  if (!email.trim()) return "Email is required";
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return "Please enter a valid email address";
  return undefined;
};

const validatePassword = (password: string): string | undefined => {
  if (!password) return "Password is required";
  if (password.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Z]/.test(password)) return "Password must contain an uppercase letter";
  if (!/[a-z]/.test(password)) return "Password must contain a lowercase letter";
  if (!/[0-9]/.test(password)) return "Password must contain a number";
  return undefined;
};

const validateName = (name: string): string | undefined => {
  if (!name.trim()) return "Name is required";
  if (name.trim().length < 2) return "Name must be at least 2 characters";
  return undefined;
};

const validateCode = (code: string): string | undefined => {
  if (!code.trim()) return "Verification code is required";
  if (!/^\d{6}$/.test(code.trim())) return "Code must be exactly 6 digits";
  return undefined;
};

// ─── Inline Alert Component ─────────────────────────────────────────
function InlineAlert({
  message,
  type,
  onDismiss,
}: {
  message: string;
  type: "success" | "error";
  onDismiss: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      className={`animate-fade-in-up flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-md ${
        type === "success"
          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
          : "bg-red-50 text-red-800 border border-red-200"
      }`}
    >
      {type === "success" ? (
        <FiCheck className="h-4 w-4 flex-shrink-0" />
      ) : (
        <FiAlertCircle className="h-4 w-4 flex-shrink-0" />
      )}
      <span className="flex-1">{message}</span>
      <button
        onClick={onDismiss}
        className="ml-2 opacity-60 hover:opacity-100 transition-opacity text-xs"
      >
        Dismiss
      </button>
    </div>
  );
}

// ─── Password Input with Toggle ─────────────────────────────────────
function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  error,
  onBlur,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  error?: string;
  onBlur?: () => void;
  disabled?: boolean;
}) {
  const [showPassword, setShowPassword] = useState(false);
  return (
    <div className="space-y-1.5">
      <div className="relative">
        <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          id={id}
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          className={`pl-10 pr-10 h-11 rounded-xl border transition-colors ${
            error
              ? "border-destructive focus-visible:ring-destructive"
              : "border-input focus-visible:ring-ring"
          }`}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          tabIndex={-1}
        >
          {showPassword ? <FiEyeOff className="h-4 w-4" /> : <FiEye className="h-4 w-4" />}
        </button>
      </div>
      {error && (
        <p className="text-xs text-destructive flex items-center gap-1">
          <FiAlertCircle className="h-3 w-3" />
          {error}
        </p>
      )}
    </div>
  );
}

// ─── Verification Code Input ────────────────────────────────────────
function CodeInput({
  value,
  onChange,
  error,
  disabled,
}: {
  value: string;
  onChange: (val: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  const handleChange = (index: number, char: string) => {
    if (char.length > 1) return;
    if (char && !/^\d$/.test(char)) return;
    const arr = value.padEnd(6, " ").split("");
    arr[index] = char || " ";
    const newVal = arr.join("").trimEnd();
    onChange(newVal);
    if (char && index < 5) {
      const next = document.getElementById(`code-${index + 1}`);
      next?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !value[index] && index > 0) {
      const prev = document.getElementById(`code-${index - 1}`);
      prev?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    onChange(pasted);
    const focusIndex = Math.min(pasted.length, 5);
    const el = document.getElementById(`code-${focusIndex}`);
    el?.focus();
  };

  return (
    <div className="space-y-1.5">
      <div className="flex gap-2 justify-center">
        {Array.from({ length: 6 }).map((_, i) => (
          <input
            key={i}
            id={`code-${i}`}
            type="text"
            inputMode="numeric"
            maxLength={1}
            disabled={disabled}
            value={value[i] || ""}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={i === 0 ? handlePaste : undefined}
            className={`w-11 h-12 text-center text-lg font-semibold rounded-xl border bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-ring ${
              error ? "border-destructive" : "border-input"
            }`}
          />
        ))}
      </div>
      {error && (
        <p className="text-xs text-destructive flex items-center gap-1 justify-center">
          <FiAlertCircle className="h-3 w-3" />
          {error}
        </p>
      )}
    </div>
  );
}

// ─── Main Page Component ────────────────────────────────────────────
export default function Page() {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentView, setCurrentView] = useState<AuthView>("signin");
  const [userSession, setUserSession] = useState<UserSession | null>(null);

  // Alert state
  const [alert, setAlert] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Sign In form
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [signInErrors, setSignInErrors] = useState<FormErrors>({});
  const [signInLoading, setSignInLoading] = useState(false);

  // Sign Up form
  const [signUpName, setSignUpName] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState("");
  const [signUpErrors, setSignUpErrors] = useState<FormErrors>({});
  const [signUpLoading, setSignUpLoading] = useState(false);

  // Forgot Password form
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotErrors, setForgotErrors] = useState<FormErrors>({});
  const [forgotLoading, setForgotLoading] = useState(false);

  // Reset password / verify code
  const [verifyCode, setVerifyCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetErrors, setResetErrors] = useState<FormErrors>({});
  const [resetLoading, setResetLoading] = useState(false);

  // Social login loading
  const [socialLoading, setSocialLoading] = useState<"google" | "facebook" | null>(null);

  // ── Alert helper ──
  const showAlert = useCallback((message: string, type: "success" | "error") => {
    setAlert({ message, type });
  }, []);

  const dismissAlert = useCallback(() => {
    setAlert(null);
  }, []);

  // ── View switching helper ──
  const switchView = useCallback((view: AuthView) => {
    setCurrentView(view);
    setSignInErrors({});
    setSignUpErrors({});
    setForgotErrors({});
    setResetErrors({});
  }, []);

  // ── Sign In Handler ──
  const handleSignIn = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const errors: FormErrors = {};
      const emailErr = validateEmail(signInEmail);
      const pwErr = signInPassword ? undefined : "Password is required";
      if (emailErr) errors.email = emailErr;
      if (pwErr) errors.password = pwErr;
      setSignInErrors(errors);
      if (Object.keys(errors).length > 0) return;

      setSignInLoading(true);
      try {
        // Simulate AWS Amplify Auth.signIn()
        await new Promise((resolve) => setTimeout(resolve, 1500));
        // In production: const user = await Auth.signIn(signInEmail, signInPassword);
        setUserSession({
          name: signInEmail.split("@")[0],
          email: signInEmail,
          loginMethod: "email",
          loginTime: new Date(),
        });
        setIsAuthenticated(true);
        showAlert("Signed in successfully", "success");
      } catch {
        showAlert("Invalid email or password. Please try again.", "error");
      } finally {
        setSignInLoading(false);
      }
    },
    [signInEmail, signInPassword, showAlert]
  );

  // ── Sign Up Handler ──
  const handleSignUp = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const errors: FormErrors = {};
      const nameErr = validateName(signUpName);
      const emailErr = validateEmail(signUpEmail);
      const pwErr = validatePassword(signUpPassword);
      if (nameErr) errors.name = nameErr;
      if (emailErr) errors.email = emailErr;
      if (pwErr) errors.password = pwErr;
      if (signUpPassword !== signUpConfirmPassword) {
        errors.confirmPassword = "Passwords do not match";
      }
      setSignUpErrors(errors);
      if (Object.keys(errors).length > 0) return;

      setSignUpLoading(true);
      try {
        // Simulate AWS Amplify Auth.signUp()
        await new Promise((resolve) => setTimeout(resolve, 1500));
        // In production: await Auth.signUp({ username: signUpEmail, password: signUpPassword, attributes: { name: signUpName, email: signUpEmail }});
        showAlert("Account created! Please check your email for a verification code.", "success");
        setForgotEmail(signUpEmail);
        switchView("verify-code");
      } catch {
        showAlert("An account with this email already exists.", "error");
      } finally {
        setSignUpLoading(false);
      }
    },
    [signUpName, signUpEmail, signUpPassword, signUpConfirmPassword, showAlert, switchView]
  );

  // ── Forgot Password Handler ──
  const handleForgotPassword = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const errors: FormErrors = {};
      const emailErr = validateEmail(forgotEmail);
      if (emailErr) errors.email = emailErr;
      setForgotErrors(errors);
      if (Object.keys(errors).length > 0) return;

      setForgotLoading(true);
      try {
        // Simulate AWS Amplify Auth.forgotPassword()
        await new Promise((resolve) => setTimeout(resolve, 1200));
        // In production: await Auth.forgotPassword(forgotEmail);
        showAlert("Reset code sent to your email.", "success");
        switchView("reset-password");
      } catch {
        showAlert("Could not send reset code. Please try again.", "error");
      } finally {
        setForgotLoading(false);
      }
    },
    [forgotEmail, showAlert, switchView]
  );

  // ── Reset Password Handler ──
  const handleResetPassword = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const errors: FormErrors = {};
      const codeErr = validateCode(verifyCode);
      const pwErr = validatePassword(newPassword);
      if (codeErr) errors.code = codeErr;
      if (pwErr) errors.newPassword = pwErr;
      setResetErrors(errors);
      if (Object.keys(errors).length > 0) return;

      setResetLoading(true);
      try {
        // Simulate AWS Amplify Auth.forgotPasswordSubmit()
        await new Promise((resolve) => setTimeout(resolve, 1500));
        // In production: await Auth.forgotPasswordSubmit(forgotEmail, verifyCode, newPassword);
        showAlert("Password has been reset successfully. Please sign in.", "success");
        switchView("signin");
        setVerifyCode("");
        setNewPassword("");
      } catch {
        showAlert("Invalid code or password. Please try again.", "error");
      } finally {
        setResetLoading(false);
      }
    },
    [verifyCode, newPassword, showAlert, switchView]
  );

  // ── Verify Code Handler (after signup) ──
  const handleVerifyCode = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const errors: FormErrors = {};
      const codeErr = validateCode(verifyCode);
      if (codeErr) errors.code = codeErr;
      setResetErrors(errors);
      if (Object.keys(errors).length > 0) return;

      setResetLoading(true);
      try {
        // Simulate AWS Amplify Auth.confirmSignUp()
        await new Promise((resolve) => setTimeout(resolve, 1200));
        // In production: await Auth.confirmSignUp(forgotEmail, verifyCode);
        showAlert("Account verified! You can now sign in.", "success");
        switchView("signin");
        setVerifyCode("");
      } catch {
        showAlert("Invalid verification code. Please try again.", "error");
      } finally {
        setResetLoading(false);
      }
    },
    [verifyCode, showAlert, switchView]
  );

  // ── Social Login Handler ──
  const handleSocialLogin = useCallback(
    async (provider: "google" | "facebook") => {
      setSocialLoading(provider);
      try {
        // Simulate AWS Amplify Auth.federatedSignIn()
        await new Promise((resolve) => setTimeout(resolve, 2000));
        // In production: await Auth.federatedSignIn({ provider: CognitoHostedUIIdentityProvider.[Google/Facebook] });
        setUserSession({
          name: provider === "google" ? "Google User" : "Facebook User",
          email: `user@${provider}.com`,
          loginMethod: provider,
          loginTime: new Date(),
        });
        setIsAuthenticated(true);
        showAlert(`Signed in with ${provider === "google" ? "Google" : "Facebook"}`, "success");
      } catch {
        showAlert(`${provider === "google" ? "Google" : "Facebook"} sign in failed. Please try again.`, "error");
      } finally {
        setSocialLoading(null);
      }
    },
    [showAlert]
  );

  // ── Sign Out Handler ──
  const handleSignOut = useCallback(async () => {
    // In production: await Auth.signOut();
    setIsAuthenticated(false);
    setUserSession(null);
    setSignInEmail("");
    setSignInPassword("");
    setSignUpName("");
    setSignUpEmail("");
    setSignUpPassword("");
    setSignUpConfirmPassword("");
    setForgotEmail("");
    setVerifyCode("");
    setNewPassword("");
    setCurrentView("signin");
    showAlert("Signed out successfully", "success");
  }, [showAlert]);

  // ── Get user initials ──
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // ── Format login time ──
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getLoginMethodLabel = (method: "email" | "google" | "facebook") => {
    switch (method) {
      case "google": return "Google";
      case "facebook": return "Facebook";
      default: return "Email & Password";
    }
  };

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // DASHBOARD VIEW
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  if (isAuthenticated && userSession) {
    return (
      <div className="min-h-screen bg-background">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
                <FiShield className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-lg font-semibold tracking-tight">Amplify Portal</span>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-muted transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                      {getInitials(userSession.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:inline text-sm font-medium">
                    {userSession.name}
                  </span>
                  <FiChevronDown className="h-4 w-4 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium">{userSession.name}</p>
                    <p className="text-xs text-muted-foreground">{userSession.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="text-destructive focus:text-destructive cursor-pointer"
                >
                  <FiLogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Alert area */}
        {alert && (
          <div className="mx-auto max-w-5xl px-6 pt-4">
            <InlineAlert message={alert.message} type={alert.type} onDismiss={dismissAlert} />
          </div>
        )}

        {/* Main Content */}
        <main className="mx-auto max-w-5xl px-6 py-12">
          <div className="animate-fade-in-up">
            {/* Welcome Card */}
            <div className="glass-card rounded-2xl p-8 shadow-md border border-border/50">
              <div className="flex flex-col items-center text-center space-y-4">
                <Avatar className="h-20 w-20">
                  <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-semibold">
                    {getInitials(userSession.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-2">
                  <h1 className="text-3xl font-semibold tracking-tight">
                    Welcome, {userSession.name}
                  </h1>
                  <p className="text-muted-foreground">
                    Signed in as{" "}
                    <span className="font-medium text-foreground">{userSession.email}</span>
                  </p>
                </div>

                {/* Session Info */}
                <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                  <div className="flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-4 py-1.5 text-sm">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse-dot" />
                    <span className="text-emerald-700 font-medium">Session Active</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-full bg-muted px-4 py-1.5 text-sm text-muted-foreground">
                    Login method: {getLoginMethodLabel(userSession.loginMethod)}
                  </div>
                  <div className="flex items-center gap-2 rounded-full bg-muted px-4 py-1.5 text-sm text-muted-foreground">
                    Since {formatTime(userSession.loginTime)}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="mt-8 flex justify-center">
              <Button
                variant="outline"
                size="lg"
                onClick={handleSignOut}
                className="rounded-xl gap-2 px-8"
              >
                <FiLogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // AUTH VIEWS (Login / Register / Forgot Password / Verify / Reset)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  return (
    <div className="gradient-bg min-h-screen flex flex-col items-center justify-center px-4 py-12">
      {/* Alert area */}
      {alert && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4">
          <InlineAlert message={alert.message} type={alert.type} onDismiss={dismissAlert} />
        </div>
      )}

      {/* Logo & Title */}
      <div className="mb-8 flex flex-col items-center space-y-3 animate-fade-in-up">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary shadow-lg">
          <FiShield className="h-7 w-7 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Amplify Portal</h1>
        <p className="text-sm text-muted-foreground">Secure authentication powered by AWS</p>
      </div>

      {/* Auth Card */}
      <div className="w-full max-w-[420px] animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        <div className="glass-card rounded-2xl border border-border/50 shadow-lg p-8 space-y-6">

          {/* ── SIGN IN VIEW ── */}
          {currentView === "signin" && (
            <div className="space-y-6">
              <div className="text-center space-y-1">
                <h2 className="text-xl font-semibold">Welcome back</h2>
                <p className="text-sm text-muted-foreground">
                  Sign in to your account to continue
                </p>
              </div>

              <form onSubmit={handleSignIn} className="space-y-4">
                {/* Email */}
                <div className="space-y-1.5">
                  <Label htmlFor="signin-email" className="text-sm font-medium">
                    Email
                  </Label>
                  <div className="relative">
                    <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signin-email"
                      type="email"
                      value={signInEmail}
                      onChange={(e) => setSignInEmail(e.target.value)}
                      onBlur={() =>
                        setSignInErrors((prev) => ({
                          ...prev,
                          email: validateEmail(signInEmail),
                        }))
                      }
                      placeholder="you@example.com"
                      disabled={signInLoading}
                      className={`pl-10 h-11 rounded-xl ${
                        signInErrors.email
                          ? "border-destructive focus-visible:ring-destructive"
                          : ""
                      }`}
                    />
                  </div>
                  {signInErrors.email && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <FiAlertCircle className="h-3 w-3" />
                      {signInErrors.email}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="signin-password" className="text-sm font-medium">
                      Password
                    </Label>
                    <button
                      type="button"
                      onClick={() => switchView("forgot-password")}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <PasswordInput
                    id="signin-password"
                    value={signInPassword}
                    onChange={(e) => setSignInPassword(e.target.value)}
                    onBlur={() =>
                      setSignInErrors((prev) => ({
                        ...prev,
                        password: signInPassword ? undefined : "Password is required",
                      }))
                    }
                    placeholder="Enter your password"
                    error={signInErrors.password}
                    disabled={signInLoading}
                  />
                </div>

                {/* Sign In Button */}
                <Button
                  type="submit"
                  disabled={signInLoading}
                  className="w-full h-11 rounded-xl font-medium text-sm"
                >
                  {signInLoading ? (
                    <FiLoader className="h-4 w-4 animate-spin-slow mr-2" />
                  ) : null}
                  {signInLoading ? "Signing in..." : "Sign In"}
                </Button>
              </form>

              {/* Divider */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white/75 px-3 text-muted-foreground">
                    or continue with
                  </span>
                </div>
              </div>

              {/* Social Login Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleSocialLogin("google")}
                  disabled={socialLoading !== null || signInLoading}
                  className="h-11 rounded-xl gap-2 text-sm font-medium"
                >
                  {socialLoading === "google" ? (
                    <FiLoader className="h-4 w-4 animate-spin-slow" />
                  ) : (
                    <FcGoogle className="h-5 w-5" />
                  )}
                  Google
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleSocialLogin("facebook")}
                  disabled={socialLoading !== null || signInLoading}
                  className="h-11 rounded-xl gap-2 text-sm font-medium"
                >
                  {socialLoading === "facebook" ? (
                    <FiLoader className="h-4 w-4 animate-spin-slow" />
                  ) : (
                    <FaFacebook className="h-5 w-5 text-[#1877F2]" />
                  )}
                  Facebook
                </Button>
              </div>

              {/* Sign Up Link */}
              <p className="text-center text-sm text-muted-foreground">
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchView("signup")}
                  className="font-medium text-foreground hover:underline transition-colors"
                >
                  Sign Up
                </button>
              </p>
            </div>
          )}

          {/* ── SIGN UP VIEW ── */}
          {currentView === "signup" && (
            <div className="space-y-6">
              <div className="text-center space-y-1">
                <h2 className="text-xl font-semibold">Create an account</h2>
                <p className="text-sm text-muted-foreground">
                  Enter your details to get started
                </p>
              </div>

              <form onSubmit={handleSignUp} className="space-y-4">
                {/* Name */}
                <div className="space-y-1.5">
                  <Label htmlFor="signup-name" className="text-sm font-medium">
                    Full Name
                  </Label>
                  <div className="relative">
                    <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signup-name"
                      type="text"
                      value={signUpName}
                      onChange={(e) => setSignUpName(e.target.value)}
                      onBlur={() =>
                        setSignUpErrors((prev) => ({
                          ...prev,
                          name: validateName(signUpName),
                        }))
                      }
                      placeholder="John Doe"
                      disabled={signUpLoading}
                      className={`pl-10 h-11 rounded-xl ${
                        signUpErrors.name
                          ? "border-destructive focus-visible:ring-destructive"
                          : ""
                      }`}
                    />
                  </div>
                  {signUpErrors.name && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <FiAlertCircle className="h-3 w-3" />
                      {signUpErrors.name}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <Label htmlFor="signup-email" className="text-sm font-medium">
                    Email
                  </Label>
                  <div className="relative">
                    <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signup-email"
                      type="email"
                      value={signUpEmail}
                      onChange={(e) => setSignUpEmail(e.target.value)}
                      onBlur={() =>
                        setSignUpErrors((prev) => ({
                          ...prev,
                          email: validateEmail(signUpEmail),
                        }))
                      }
                      placeholder="you@example.com"
                      disabled={signUpLoading}
                      className={`pl-10 h-11 rounded-xl ${
                        signUpErrors.email
                          ? "border-destructive focus-visible:ring-destructive"
                          : ""
                      }`}
                    />
                  </div>
                  {signUpErrors.email && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <FiAlertCircle className="h-3 w-3" />
                      {signUpErrors.email}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <Label htmlFor="signup-password" className="text-sm font-medium">
                    Password
                  </Label>
                  <PasswordInput
                    id="signup-password"
                    value={signUpPassword}
                    onChange={(e) => setSignUpPassword(e.target.value)}
                    onBlur={() =>
                      setSignUpErrors((prev) => ({
                        ...prev,
                        password: validatePassword(signUpPassword),
                      }))
                    }
                    placeholder="Create a strong password"
                    error={signUpErrors.password}
                    disabled={signUpLoading}
                  />
                </div>

                {/* Confirm Password */}
                <div className="space-y-1.5">
                  <Label htmlFor="signup-confirm" className="text-sm font-medium">
                    Confirm Password
                  </Label>
                  <PasswordInput
                    id="signup-confirm"
                    value={signUpConfirmPassword}
                    onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                    onBlur={() =>
                      setSignUpErrors((prev) => ({
                        ...prev,
                        confirmPassword:
                          signUpPassword !== signUpConfirmPassword
                            ? "Passwords do not match"
                            : undefined,
                      }))
                    }
                    placeholder="Confirm your password"
                    error={signUpErrors.confirmPassword}
                    disabled={signUpLoading}
                  />
                </div>

                {/* Sign Up Button */}
                <Button
                  type="submit"
                  disabled={signUpLoading}
                  className="w-full h-11 rounded-xl font-medium text-sm"
                >
                  {signUpLoading ? (
                    <FiLoader className="h-4 w-4 animate-spin-slow mr-2" />
                  ) : null}
                  {signUpLoading ? "Creating account..." : "Create Account"}
                </Button>
              </form>

              {/* Sign In Link */}
              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchView("signin")}
                  className="font-medium text-foreground hover:underline transition-colors"
                >
                  Sign In
                </button>
              </p>
            </div>
          )}

          {/* ── FORGOT PASSWORD VIEW ── */}
          {currentView === "forgot-password" && (
            <div className="space-y-6">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => switchView("signin")}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2"
                >
                  <FiArrowLeft className="h-4 w-4" />
                  Back to Sign In
                </button>
                <h2 className="text-xl font-semibold">Forgot password?</h2>
                <p className="text-sm text-muted-foreground">
                  Enter your email and we&apos;ll send you a reset code
                </p>
              </div>

              <form onSubmit={handleForgotPassword} className="space-y-4">
                {/* Email */}
                <div className="space-y-1.5">
                  <Label htmlFor="forgot-email" className="text-sm font-medium">
                    Email
                  </Label>
                  <div className="relative">
                    <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="forgot-email"
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      onBlur={() =>
                        setForgotErrors((prev) => ({
                          ...prev,
                          email: validateEmail(forgotEmail),
                        }))
                      }
                      placeholder="you@example.com"
                      disabled={forgotLoading}
                      className={`pl-10 h-11 rounded-xl ${
                        forgotErrors.email
                          ? "border-destructive focus-visible:ring-destructive"
                          : ""
                      }`}
                    />
                  </div>
                  {forgotErrors.email && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <FiAlertCircle className="h-3 w-3" />
                      {forgotErrors.email}
                    </p>
                  )}
                </div>

                {/* Send Reset Code Button */}
                <Button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full h-11 rounded-xl font-medium text-sm"
                >
                  {forgotLoading ? (
                    <FiLoader className="h-4 w-4 animate-spin-slow mr-2" />
                  ) : null}
                  {forgotLoading ? "Sending code..." : "Send Reset Code"}
                </Button>
              </form>
            </div>
          )}

          {/* ── VERIFY CODE VIEW (after signup) ── */}
          {currentView === "verify-code" && (
            <div className="space-y-6">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => switchView("signin")}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2"
                >
                  <FiArrowLeft className="h-4 w-4" />
                  Back to Sign In
                </button>
                <h2 className="text-xl font-semibold">Verify your email</h2>
                <p className="text-sm text-muted-foreground">
                  Enter the 6-digit code sent to{" "}
                  <span className="font-medium text-foreground">{forgotEmail}</span>
                </p>
              </div>

              <form onSubmit={handleVerifyCode} className="space-y-5">
                <CodeInput
                  value={verifyCode}
                  onChange={setVerifyCode}
                  error={resetErrors.code}
                  disabled={resetLoading}
                />

                <Button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full h-11 rounded-xl font-medium text-sm"
                >
                  {resetLoading ? (
                    <FiLoader className="h-4 w-4 animate-spin-slow mr-2" />
                  ) : null}
                  {resetLoading ? "Verifying..." : "Verify Account"}
                </Button>
              </form>

              <p className="text-center text-sm text-muted-foreground">
                Didn&apos;t receive a code?{" "}
                <button
                  type="button"
                  onClick={() => showAlert("A new verification code has been sent.", "success")}
                  className="font-medium text-foreground hover:underline transition-colors"
                >
                  Resend Code
                </button>
              </p>
            </div>
          )}

          {/* ── RESET PASSWORD VIEW (after forgot password) ── */}
          {currentView === "reset-password" && (
            <div className="space-y-6">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => switchView("forgot-password")}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2"
                >
                  <FiArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <h2 className="text-xl font-semibold">Reset your password</h2>
                <p className="text-sm text-muted-foreground">
                  Enter the code sent to{" "}
                  <span className="font-medium text-foreground">{forgotEmail}</span>{" "}
                  and your new password
                </p>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-5">
                {/* Verification Code */}
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Verification Code</Label>
                  <CodeInput
                    value={verifyCode}
                    onChange={setVerifyCode}
                    error={resetErrors.code}
                    disabled={resetLoading}
                  />
                </div>

                {/* New Password */}
                <div className="space-y-1.5">
                  <Label htmlFor="new-password" className="text-sm font-medium">
                    New Password
                  </Label>
                  <PasswordInput
                    id="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    onBlur={() =>
                      setResetErrors((prev) => ({
                        ...prev,
                        newPassword: validatePassword(newPassword),
                      }))
                    }
                    placeholder="Enter new password"
                    error={resetErrors.newPassword}
                    disabled={resetLoading}
                  />
                </div>

                {/* Reset Password Button */}
                <Button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full h-11 rounded-xl font-medium text-sm"
                >
                  {resetLoading ? (
                    <FiLoader className="h-4 w-4 animate-spin-slow mr-2" />
                  ) : null}
                  {resetLoading ? "Resetting password..." : "Reset Password"}
                </Button>
              </form>

              <p className="text-center text-sm text-muted-foreground">
                Didn&apos;t receive a code?{" "}
                <button
                  type="button"
                  onClick={() => showAlert("A new reset code has been sent.", "success")}
                  className="font-medium text-foreground hover:underline transition-colors"
                >
                  Resend Code
                </button>
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Secured by AWS Amplify &amp; Amazon Cognito
        </p>
      </div>
    </div>
  );
}
