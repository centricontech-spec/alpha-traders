"use client";

import Link from "next/link";
import { site } from "@/lib/content";
import { useState, useTransition } from "react";
import { confirmEmail, resetPassword, signIn, signUp, verifyCode, type Result } from "@/app/actions/auth";
import { checkEmail, Field, PasswordField, useFields } from "../field";

/** Sends a form to the server, then either shows what it said or loads the next page. */
export function useSend() {
  const [result, setResult] = useState<Result>({});
  const [busy, start] = useTransition();
  const send = (work: () => Promise<Result>) =>
    start(async () => {
      try {
        const next = await work();
        // A full load, so nothing of an earlier account stays on screen
        if (next.go) window.location.assign(next.go);
        else setResult(next);
      } catch {
        setResult({ error: "That did not work. Check your connection and try again." });
      }
    });
  return { ...result, busy, send };
}

export function Problem({ text }: { text?: string }) {
  return (
    <p role="alert" className="ef-error empty:hidden">
      {text}
    </p>
  );
}

/** A full page load to our own address, which sends the browser on to Google. */
function GoogleSignIn() {
  return (
    <div className="ef-google">
      <p className="ef-or">or</p>
      <a href="/api/auth/google" className="ef-btn w-full">
        <svg viewBox="0 0 48 48" aria-hidden="true" className="h-5 w-5">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        Continue with Google
      </a>
      <p className="ef-small text-center text-[color:var(--dim)]">
        By continuing you agree to the{" "}
        <a href="/terms-and-conditions" target="_blank" className="ef-link !inline">
          terms
        </a>{" "}
        and{" "}
        <a href="/privacy-policy" target="_blank" className="ef-link !inline">
          privacy policy
        </a>
        .
      </p>
    </div>
  );
}

export function SignUpForm({ google = false }: { google?: boolean }) {
  const { error, done: sent, busy, send } = useSend();
  const { values, bind, submit } = useFields({
    name: (v) => (v.trim() ? "" : "Type your name."),
    email: checkEmail,
    phone: (v) => (!v.trim() || /^\+?[\d\s()-]{7,20}$/.test(v.trim()) ? "" : "Type the number with its country code, like +92 300 1234567."),
    password: (v) => (v.length >= 10 ? "" : "Use at least 10 characters."),
  });
  const [agreed, setAgreed] = useState(false);
  const [asked, setAsked] = useState(false);

  if (sent) {
    return (
      <>
        <h1 className="ef-h1">Check your email</h1>
        <p className="ef-lead mt-3" role="status">
          {sent}
        </p>
        <p className="mt-5">
          <Link href="/login" className="ef-link">
            Back to sign in
          </Link>
        </p>
      </>
    );
  }
  return (
    <>
      <h1 className="ef-h1">Create your free account</h1>
      <p className="ef-lead mt-1.5">Live charts, the trading day, news and the basic lessons are free.</p>
      <form
        noValidate
        className="mt-5 grid gap-4"
        onSubmit={(e) => {
          setAsked(true);
          submit(() => {
            if (agreed) send(() => signUp({ ...values, agreed }));
          })(e);
        }}
      >
        <Field label="Name" autoComplete="name" maxLength={60} required {...bind("name")} />
        <Field label="Email" type="email" autoComplete="email" maxLength={120} required {...bind("email")} />
        <Field
          label="WhatsApp number (optional)"
          type="tel"
          autoComplete="tel"
          maxLength={20}
          hint="Only used to help you with your account."
          {...bind("phone")}
        />
        <PasswordField label="Password" autoComplete="new-password" maxLength={128} required hint="At least 10 characters." {...bind("password")} />
        <div>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="ef-check"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              aria-invalid={asked && !agreed}
              aria-describedby="agree-note"
            />
            <span className="text-[color:var(--soft)]">
              I agree to the{" "}
              <a href="/terms-and-conditions" target="_blank" className="ef-link !inline">
                terms
              </a>{" "}
              and the{" "}
              <a href="/privacy-policy" target="_blank" className="ef-link !inline">
                privacy policy
              </a>
            </span>
          </label>
          <p id="agree-note" className="ef-error mt-1.5 empty:hidden">
            {asked && !agreed ? "Agree to the terms to create your account." : ""}
          </p>
        </div>
        <Problem text={error} />
        <button type="submit" className="ef-btn ef-btn--gold mt-1" disabled={busy}>
          Create account
        </button>
      </form>
      {google && <GoogleSignIn />}
      <p className="mt-5 text-[color:var(--soft)]">
        Already have an account?{" "}
        <Link href="/login" className="ef-link !inline">
          Sign in
        </Link>
      </p>
    </>
  );
}

export function SignInForm({ google = false, problem = "" }: { google?: boolean; problem?: string }) {
  const { error, busy, send } = useSend();
  const { values, bind, submit } = useFields({
    email: checkEmail,
    password: (v) => (v ? "" : "Type your password."),
  });

  return (
    <>
      <h1 className="ef-h1">Sign in</h1>
      <form noValidate className="mt-5 grid gap-4" onSubmit={submit(() => send(() => signIn(values)))}>
        <Field label="Email" type="email" autoComplete="username" maxLength={120} required {...bind("email")} />
        <PasswordField label="Password" autoComplete="current-password" maxLength={128} required {...bind("password")} />
        <Link href="/reset-password" className="ef-link justify-self-start">
          Forgot your password?
        </Link>
        <Problem text={error ?? problem} />
        <button type="submit" className="ef-btn ef-btn--gold mt-1" disabled={busy}>
          Sign in
        </button>
      </form>
      {google && <GoogleSignIn />}
      <p className="mt-5 text-[color:var(--soft)]">
        New here?{" "}
        <Link href="/signup" className="ef-link !inline">
          Create a free account
        </Link>
      </p>
    </>
  );
}

export function ResetPasswordForm({ token }: { token?: string }) {
  const { error, done: saved, busy, send } = useSend();
  const next = useFields({ password: (v) => (v.length >= 10 ? "" : "Use at least 10 characters.") });
  const back = (
    <p className="mt-5">
      <Link href="/login" className="ef-link">
        Back to sign in
      </Link>
    </p>
  );

  if (!token) {
    return (
      <>
        <h1 className="ef-h1">Reset your password</h1>
        <p className="ef-lead mt-1.5">Message the team from the email or number on your account. They send you a link to choose a new password.</p>
        <a href={site.whatsappUrl} target="_blank" rel="noreferrer" className="ef-btn ef-btn--gold mt-5">
          Message the team
        </a>
        {back}
      </>
    );
  }
  return (
    <>
      <h1 className="ef-h1">Choose a new password</h1>
      {saved ? (
        <p className="ef-lead mt-3" role="status">
          {saved}
        </p>
      ) : (
        <form noValidate className="mt-5 grid gap-4" onSubmit={next.submit(() => send(() => resetPassword({ token, password: next.values.password })))}>
          <PasswordField label="New password" autoComplete="new-password" maxLength={128} required hint="At least 10 characters." {...next.bind("password")} />
          <Problem text={error} />
          <button type="submit" className="ef-btn ef-btn--gold" disabled={busy}>
            Save the new password
          </button>
        </form>
      )}
      {back}
    </>
  );
}

/** The six digits from the authenticator app, at sign in. */
export function CodeForm() {
  const { error, busy, send } = useSend();
  const { values, bind, submit } = useFields({ code: (v) => (/^\s*\d{3}\s?\d{3}\s*$/.test(v) ? "" : "Type the 6 digits.") });
  return (
    <form noValidate className="mt-5 grid gap-4" onSubmit={submit(() => send(() => verifyCode(values)))}>
      <Field label="6 digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required {...bind("code")} />
      <Problem text={error} />
      <button type="submit" className="ef-btn ef-btn--gold" disabled={busy}>
        Continue
      </button>
    </form>
  );
}

export function ConfirmEmailForm({ token }: { token: string }) {
  const { error, busy, send } = useSend();
  return (
    <>
      <h1 className="ef-h1">Confirm your email</h1>
      <p className="ef-lead mt-1.5">One press and your account is ready.</p>
      <div className="mt-5 grid gap-4">
        <Problem text={error} />
        <button type="button" className="ef-btn ef-btn--gold" disabled={busy} onClick={() => send(() => confirmEmail({ token }))}>
          Confirm my email
        </button>
        <Link href="/login" className="ef-link justify-self-start">
          Back to sign in
        </Link>
      </div>
    </>
  );
}
