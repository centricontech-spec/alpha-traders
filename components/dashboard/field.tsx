"use client";

import { useId, useState } from "react";
import { EyeIcon, EyeOffIcon } from "./icons";

type FieldProps = Omit<React.ComponentProps<"input">, "id"> & {
  label: string;
  /** Shown under the box until there is an error */
  hint?: string;
  error?: string;
};

export function Field({ label, hint, error, className = "", ...input }: FieldProps) {
  const id = useId();
  const note = error || hint;
  return (
    <div className="ef-field">
      <label htmlFor={id}>{label}</label>
      <input
        {...input}
        id={id}
        className={`ef-input ${className}`}
        aria-invalid={!!error}
        aria-describedby={note ? `${id}-note` : undefined}
      />
      {note && (
        <span id={`${id}-note`} className={error ? "ef-error" : "ef-hint"}>
          {note}
        </span>
      )}
    </div>
  );
}

export function PasswordField(props: Omit<FieldProps, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Field {...props} type={shown ? "text" : "password"} className="pr-12" autoCapitalize="none" spellCheck={false} />
      <button
        type="button"
        className="ef-icon-btn absolute! right-1 top-[1.8125rem]"
        aria-label="Show password"
        aria-pressed={shown}
        onClick={() => setShown(!shown)}
      >
        {shown ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </div>
  );
}

/** Values, checks and errors of a small form. A rule returns the message to show, or "" when the value is fine. */
export function useFields<T extends string>(rules: Record<T, (value: string) => string>) {
  const names = Object.keys(rules) as T[];
  const [values, setValues] = useState(() => Object.fromEntries(names.map((n) => [n, ""])) as Record<T, string>);
  const [checked, setChecked] = useState<readonly T[]>([]);

  return {
    values,
    /** Errors show once a filled box is left, or when the form is sent. */
    bind: (name: T) => ({
      name,
      value: values[name],
      error: checked.includes(name) ? rules[name](values[name]) : "",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        const { value } = e.target;
        setValues((v) => ({ ...v, [name]: value }));
      },
      onBlur: () => values[name] && setChecked((c) => (c.includes(name) ? c : [...c, name])),
    }),
    submit: (done: () => void) => (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setChecked(names);
      const wrong = names.find((n) => rules[n](values[n]));
      if (!wrong) return done();
      const box = e.currentTarget.elements.namedItem(wrong);
      if (box instanceof HTMLElement) box.focus();
    },
  };
}

export const checkEmail = (value: string) =>
  /^\S+@\S+\.\S{2,}$/.test(value.trim()) ? "" : "Type your email like name@example.com.";
