import type { Metadata } from "next";
import { Suspense } from "react";
import SignIn from "@/components/SignIn";

export const metadata: Metadata = {
  title: "Sign In",
  alternates: { canonical: "https://www.vizify.dev/sign-in" },
  robots: { index: false, follow: true },
};

export default function Page({ searchParams }: PageProps<"/sign-in">) {
  return (
    <Suspense fallback={<SignIn />}>
      <SignInContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SignInContent({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const { intent, error, reason } = await searchParams;

  return (
    <SignIn
      newProjectIntent={intent === "new-project"}
      initialErrorCode={typeof error === "string" ? error : undefined}
      reason={typeof reason === "string" ? reason : undefined}
    />
  );
}
