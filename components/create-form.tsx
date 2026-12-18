"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Field } from "@/components/field";
import { ListingView } from "@/components/listing-view";
import { Button } from "@/components/ui/button";
import { CATEGORIES } from "@/lib/categories";
import { formatPrice } from "@/lib/format";
import {
  createListing,
  MAX_DESCRIPTION,
  MAX_LOCATION,
  MAX_PRICE,
  MAX_TITLE,
  uploadPhoto,
} from "@/lib/listings";
import { preparePhoto } from "@/lib/photo";
import { cn } from "@/lib/utils";

const EMPTY = {
  title: "",
  price: "",
  category: "",
  location: "Palo Alto, CA",
  description: "",
};

type Photo = { blob: Blob; url: string };

export function CreateForm({
  sellerEmail,
  startCategory = "",
  several = false,
}: {
  /** The signed-in seller's email. The database only accepts listings under it. */
  sellerEmail: string;
  startCategory?: string;
  /** Come back to an empty form after publishing, ready for the next listing. */
  several?: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState({ ...EMPTY, category: startCategory });
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<"idle" | "reading" | "publishing">("idle");
  const [error, setError] = useState<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  // Remembers a finished upload, so trying again doesn't upload the photo twice.
  const uploaded = useRef<Photo | null>(null);

  function field(name: keyof typeof EMPTY) {
    return {
      name,
      value: values[name],
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
      ) => setValues((current) => ({ ...current, [name]: event.target.value })),
    };
  }

  function replacePhoto(next: Photo | null) {
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto(next);
  }

  async function choosePhoto(file: File | undefined) {
    if (!file || status !== "idle") return;
    setError(null);
    setStatus("reading");
    try {
      const blob = await preparePhoto(file);
      replacePhoto({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setError("That file couldn't be opened as a photo. Try a JPG or PNG.");
    }
    setStatus("idle");
  }

  function review(event: React.FormEvent) {
    event.preventDefault();
    if (status !== "idle") return;
    if (!photo) {
      setError("Add a photo of what you're selling.");
      photoInput.current?.focus();
      return;
    }
    if (!values.title.trim() || !values.description.trim()) {
      setError("Fill in the title and description.");
      return;
    }
    setError(null);
    setPublishedId(null);
    setReviewing(true);
    window.scrollTo(0, 0);
  }

  async function publish() {
    if (!photo || status !== "idle") return;
    setError(null);
    setStatus("publishing");
    try {
      if (uploaded.current?.blob !== photo.blob) {
        uploaded.current = { blob: photo.blob, url: await uploadPhoto(photo.blob) };
      }
      const id = await createListing({
        title: values.title.trim(),
        description: values.description.trim(),
        price: Number(values.price),
        category: values.category,
        seller_email: sellerEmail,
        location: values.location.trim() || null,
        image_url: uploaded.current.url,
      });
      if (several) {
        setPublishedId(id);
        setValues({ ...EMPTY, location: values.location });
      } else {
        router.push(`/item/${id}`);
        // Next keeps this page's state after leaving it, so clear it for next time.
        setValues({ ...EMPTY, category: startCategory });
      }
      replacePhoto(null);
      setReviewing(false);
    } catch (cause) {
      console.error(cause);
      setError("Your listing wasn't published. Check your connection and try again.");
    }
    setStatus("idle");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(280px,30%)_minmax(0,1fr)] lg:gap-12">
      {reviewing ? (
        <div className="grid content-start gap-4">
          <h1 className="text-2xl sm:text-3xl">Ready to publish?</h1>
          <p>
            This is how buyers will see it. You can&apos;t change a listing once it&apos;s
            published.
          </p>
          <div role="alert">{error && <p className="notice-error">{error}</p>}</div>
          <div className="flex flex-wrap gap-3">
            <Button size="big" onClick={publish} disabled={status !== "idle"}>
              {status === "publishing" ? "Publishing…" : "Publish"}
            </Button>
            <Button
              size="big"
              variant="secondary"
              onClick={() => setReviewing(false)}
              disabled={status !== "idle"}
            >
              Edit
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={review} className="grid content-start gap-4">
          <h1 className="sr-only">Create new listing</h1>
          {publishedId && (
            <p role="status" className="notice">
              Published.{" "}
              <Link href={`/item/${publishedId}`} className="underline">
                See that listing
              </Link>{" "}
              or add the next one.
            </p>
          )}
          <label
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              choosePhoto(event.dataTransfer.files[0]);
            }}
            className={cn(
              "box hatch-grey relative grid h-44 cursor-pointer place-items-center content-center hover:border-primary has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/40",
              dragging && "border-primary bg-accent",
            )}
          >
            <span className="rounded-lg bg-background px-3 text-2xl">
              {status === "reading" ? "Opening photo…" : photo ? "Change photo" : "Add photo"}
            </span>
            <input
              ref={photoInput}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                choosePhoto(event.target.files?.[0]);
                // Lets someone pick the same file again after an error.
                event.target.value = "";
              }}
            />
          </label>

          <Field label="Title">
            <input {...field("title")} required maxLength={MAX_TITLE} placeholder=" " />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Price (US$)">
              <input
                {...field("price")}
                type="number"
                inputMode="decimal"
                min={0}
                max={MAX_PRICE}
                step={0.01}
                required
                placeholder=" "
              />
            </Field>
            <Field label="Category">
              <select {...field("category")} required>
                <option value="" disabled>
                  Choose one
                </option>
                {CATEGORIES.map(({ slug, name }) => (
                  <option key={slug} value={slug}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <p className="rounded-xl bg-muted px-4 py-3 text-sm break-words">
            Buyers will see your email, <strong>{sellerEmail}</strong>, and messages go to it.
          </p>
          <Field label="Location (optional)">
            <input {...field("location")} maxLength={MAX_LOCATION} placeholder=" " />
          </Field>
          <Field label="Description">
            <textarea
              {...field("description")}
              required
              maxLength={MAX_DESCRIPTION}
              rows={5}
              placeholder=" "
            />
          </Field>

          <div role="alert">{error && <p className="notice-error">{error}</p>}</div>
          <Button type="submit" size="big" disabled={status !== "idle"} className="w-44">
            Next
          </Button>
        </form>
      )}

      <section aria-labelledby="preview" className={cn(!reviewing && "max-lg:hidden")}>
        <h2 id="preview" className="mb-4 font-sans text-xl lg:-mt-11">
          Preview
        </h2>
        <ListingView
          heading="h3"
          photo={
            photo ? (
              // A local blob URL, which next/image can't optimize.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo.url}
                alt="Your photo"
                className="absolute inset-0 size-full bg-muted object-contain"
              />
            ) : (
              <span className="sr-only">Your photo goes here</span>
            )
          }
          title={values.title.trim() || "Title"}
          price={values.price ? formatPrice(Number(values.price)) : "Price"}
          listed="just now"
          location={values.location.trim()}
          category={values.category}
          description={values.description.trim() || "Description"}
          sellerEmail={sellerEmail}
        />
      </section>
    </div>
  );
}
