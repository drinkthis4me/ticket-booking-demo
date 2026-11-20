"use client";

import { useState } from "react";
import { Button } from "@ticket-booking/ui/components/button";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClassName =
  "h-12 w-full border border-mist bg-transparent px-3 text-base text-paper placeholder:text-mist focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-paper";

/**
 * Footer newsletter field. Validates locally and confirms locally; no network
 * request is made, and the field contract is ready for a real POST later.
 */
export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const value = email.trim();

    if (!emailPattern.test(value)) {
      setError("Enter a valid email address.");
      setConfirmed(false);
      return;
    }

    setError(null);
    setConfirmed(true);
  }

  if (confirmed) {
    return (
      <output className="type-small text-paper block max-w-sm">
        Signed up. Presale codes and on-sale dates will go to {email.trim()}.
      </output>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full max-w-sm">
      <label htmlFor="newsletter-email" className="type-caption text-paper mb-2 block">
        Presale codes and on-sale dates
      </label>
      <div className="flex flex-col gap-3 md:flex-row">
        <input
          id="newsletter-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);

            if (error) {
              setError(null);
            }
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "newsletter-email-error" : undefined}
          className={inputClassName}
        />
        <Button type="submit" variant="secondary" size="lg" className="shrink-0">
          Sign up
        </Button>
      </div>
      {error ? (
        <p
          id="newsletter-email-error"
          role="alert"
          className="type-caption border-signal text-paper mt-1 border-l-2 pl-2"
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
