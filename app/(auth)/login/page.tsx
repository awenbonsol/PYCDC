import type { Metadata } from "next";
import Image from "next/image";

import { LoginForm } from "./login-form";
import { isSupabaseConfigured } from "@/lib/config";

export const metadata: Metadata = { title: "Sign in" };

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const initialNotice =
    single(params.reset) === "1"
      ? "Your password has been updated. Sign in with your new password."
      : undefined;

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-brand-800 p-10 text-white lg:flex lg:flex-col">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-brand-500/30 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-40 -left-20 size-96 rounded-full bg-blush-500/20 blur-3xl"
        />

        <div className="relative flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-white p-1.5">
            <Image
              src="/logo.jpeg"
              alt="PYCDC logo"
              width={44}
              height={44}
              className="size-full rounded-xl object-contain"
              priority
            />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-sm font-extrabold tracking-tight">
              Pulong Yantok
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/70">
              Child Development Center
            </span>
          </span>
        </div>

        <div className="relative mt-auto max-w-xl pt-10">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-blush-300">
            Program PH0256
          </p>
          <h1 className="mt-4 font-display text-5xl leading-[1.1] font-extrabold text-white xl:text-6xl">
            Every child known by name, and by story.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-brand-100 xl:text-lg">
            Since October 2015, PYCDC has walked with children and families
            through education, health, nutrition, discipleship, and community —
            in partnership with Compassion Pilipinas and Pulong Yantok Christian
            Church.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center bg-surface px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white p-1.5 ring-1 ring-slate-200">
              <Image
                src="/logo.jpeg"
                alt="PYCDC logo"
                width={44}
                height={44}
                className="size-full rounded-xl object-contain"
                priority
              />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-sm font-extrabold text-ink">
                Pulong Yantok
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Child Development Center
              </span>
            </span>
          </div>

          <h2 className="font-display text-2xl font-extrabold text-ink">
            Welcome back
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Sign in to manage child profiles and program records.
          </p>

          <div className="mt-7 card p-6">
            {!isSupabaseConfigured && (
              <p
                role="alert"
                className="mb-4 rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-relaxed font-medium text-amber-800 ring-1 ring-amber-100"
              >
                Supabase is not configured. Add{" "}
                <code className="font-semibold">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
                and{" "}
                <code className="font-semibold">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>{" "}
                to <code className="font-semibold">.env.local</code>, then
                rebuild the app.
              </p>
            )}
            <LoginForm
              enabled={isSupabaseConfigured}
              initialNotice={initialNotice}
            />
          </div>

          <p className="mt-6 text-center text-xs leading-relaxed text-slate-400">
            Access is limited to PYCDC staff and authorized program volunteers.
            <br />
            Child records are confidential.
          </p>
        </div>
      </section>
    </div>
  );
}
