"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { accountsReady } from "@/lib/dashboard/config";
import { checkEmail, Field, PasswordField, useFields } from "../field";

// These forms check what is typed, and stop there. Nothing is kept or sent until accounts are connected:
// that is the moment to replace `setDone(true)` with the call to the server.

function NotOpenYet() {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <>
      <h1 ref={heading} tabIndex={-1} className="ef-h1 outline-none">
        Accounts are not open yet
      </h1>
      <p className="ef-lead mt-2">Nothing you typed was saved or sent. You can already look around the dashboard.</p>
      <Link href="/dashboard" className="ef-btn ef-btn--gold mt-6">
        Open the dashboard
      </Link>
    </>
  );
}

/** Said before the form too, so nobody types a password thinking it opens an account. */
function PreviewNote() {
  if (accountsReady) return null;
  return <p className="ef-small mt-3 text-[color:var(--candle)]">Preview only. Nothing you type here is saved or sent.</p>;
}

export function SignUpForm() {
  const [done, setDone] = useState(false);
  const { bind, submit } = useFields({
    name: (v) => (v.trim() ? "" : "Type your name."),
    email: checkEmail,
    phone: (v) => (!v.trim() || /^\+?[\d\s()-]{7,20}$/.test(v.trim()) ? "" : "Type the number with its country code, like +92 300 1234567."),
    password: (v) => (v.length >= 10 ? "" : "Use at least 10 characters."),
  });
  const [agreed, setAgreed] = useState(false);
  const [asked, setAsked] = useState(false);

  if (done) return <NotOpenYet />;
  return (
    <>
      <h1 className="ef-h1">Create your free account</h1>
      <p className="ef-lead mt-1.5">Live charts, the trading day, news and the basic lessons are free.</p>
      <PreviewNote />
      <form
        noValidate
        className="mt-5 grid gap-4"
        onSubmit={(e) => {
          setAsked(true);
          submit(() => agreed && setDone(true))(e);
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
        <button type="submit" className="ef-btn ef-btn--gold mt-1">
          Create account
        </button>
      </form>
      <p className="mt-5 text-[color:var(--soft)]">
        Already have an account?{" "}
        <Link href="/login" className="ef-link !inline">
          Sign in
        </Link>
      </p>
    </>
  );
}

export function SignInForm() {
  const [done, setDone] = useState(false);
  const { bind, submit } = useFields({
    email: checkEmail,
    password: (v) => (v ? "" : "Type your password."),
  });

  if (done) return <NotOpenYet />;
  return (
    <>
      <h1 className="ef-h1">Sign in</h1>
      <PreviewNote />
      <form noValidate className="mt-5 grid gap-4" onSubmit={submit(() => setDone(true))}>
        <Field label="Email" type="email" autoComplete="username" maxLength={120} required {...bind("email")} />
        <PasswordField label="Password" autoComplete="current-password" maxLength={128} required {...bind("password")} />
        <Link href="/reset-password" className="ef-link justify-self-start">
          Forgot your password?
        </Link>
        <button type="submit" className="ef-btn ef-btn--gold mt-1">
          Sign in
        </button>
      </form>
      <p className="mt-5 text-[color:var(--soft)]">
        New here?{" "}
        <Link href="/signup" className="ef-link !inline">
          Create a free account
        </Link>
      </p>
    </>
  );
}

export function ResetPasswordForm() {
  const [done, setDone] = useState(false);
  const { bind, submit } = useFields({ email: checkEmail });

  if (done) return <NotOpenYet />;
  return (
    <>
      <h1 className="ef-h1">Reset your password</h1>
      <p className="ef-lead mt-1.5">Type the email of your account. You get a link to choose a new password.</p>
      <PreviewNote />
      <form noValidate className="mt-5 grid gap-4" onSubmit={submit(() => setDone(true))}>
        <Field label="Email" type="email" autoComplete="username" maxLength={120} required {...bind("email")} />
        <button type="submit" className="ef-btn ef-btn--gold mt-1">
          Send the link
        </button>
      </form>
      <p className="mt-5">
        <Link href="/login" className="ef-link">
          Back to sign in
        </Link>
      </p>
    </>
  );
}
