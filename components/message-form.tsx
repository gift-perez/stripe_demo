"use client";

import { useState, useTransition } from "react";
import { sendMessage, type SendResult } from "@/app/item/[id]/actions";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { EMAIL_PATTERN, MAX_EMAIL, MAX_MESSAGE } from "@/lib/listings";

/** An email to the seller with the subject and message filled in, ready to send. */
function draftLink(sellerEmail: string, title: string, message: string) {
  // Encoded so that an odd address can't add other recipients.
  const to = encodeURIComponent(sellerEmail).replace("%40", "@");
  const subject = encodeURIComponent(`Your listing "${title}"`);
  const body = encodeURIComponent(
    `${message}\n\n${window.location.origin}${window.location.pathname}`,
  );
  // Phones have a mail app to open. Computers often don't, so those get Gmail.
  return isPhone()
    ? `mailto:${to}?subject=${subject}&body=${body}`
    : `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${subject}&body=${body}`;
}

function isPhone() {
  return window.matchMedia("(pointer: coarse)").matches;
}

export function MessageForm({
  listingId,
  title,
  sellerEmail,
}: {
  listingId: string;
  title: string;
  sellerEmail: string;
}) {
  const [result, setResult] = useState<SendResult | null>(null);
  const [draft, setDraft] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const message = String(data.get("message"));
    setResult(null);
    // Browsers only allow a new tab during the click, so open it before saving.
    const tab = isPhone() ? null : window.open("", "_blank");
    if (tab) {
      tab.opener = null;
      tab.document.title = "Opening Gmail…";
      tab.document.body.textContent = "Saving your message, then opening Gmail…";
    }
    startTransition(async () => {
      let next: SendResult;
      try {
        next = await sendMessage(listingId, String(data.get("email")), message);
      } catch {
        next = { ok: false, error: "Your message wasn't sent. Check your connection and try again." };
      }
      if (next.ok) {
        const link = draftLink(sellerEmail, title, message.trim());
        setDraft(link);
        form.reset();
        if (tab) tab.location.replace(link);
        else if (isPhone()) window.location.href = link;
      } else {
        tab?.close();
      }
      startTransition(() => setResult(next));
    });
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-3 border-t pt-5">
      <h2 className="text-sm font-semibold">Send seller a message</h2>
      <Field label="Your email">
        <input
          type="email"
          name="email"
          required
          pattern={EMAIL_PATTERN}
          title="A full email address, like name@example.com"
          maxLength={MAX_EMAIL}
          autoComplete="email"
          placeholder=" "
        />
      </Field>
      <Field label="Message">
        <textarea name="message" required maxLength={MAX_MESSAGE} rows={5} placeholder=" " />
      </Field>
      <Button type="submit" size="big" variant="secondary" disabled={pending} className="w-full">
        {pending ? "Sending…" : "Message seller"}
      </Button>
      <div role="status">
        {result &&
          (result.ok ? (
            <p className="notice">
              {result.emailed
                ? "Message saved and emailed to the seller."
                : "Message saved."}{" "}
              <a href={draft} target="_blank" rel="noreferrer" className="underline">
                Open the email draft
              </a>{" "}
              to send it from your own address.
            </p>
          ) : (
            <p className="notice-error">{result.error}</p>
          ))}
      </div>
    </form>
  );
}
