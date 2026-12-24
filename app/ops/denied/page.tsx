import { Card, Pill, Wordmark } from "@/components/organisations/ui";

export default function DeniedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div><Wordmark size={28} /></div>
        <Card as="div" pad="p-6 sm:p-8">
          <h1 className="font-heading text-[32px] leading-[36px] tracking-[-0.025em]">No access</h1>
          <p className="mt-2 text-[15px] leading-[22px] text-fg2">
            You are signed in, but this account is not on the founder list. If that is a mistake, ask a founder.
          </p>
          <form action="/ops/auth/signout" method="post" className="mt-6">
            <Pill type="submit" variant="secondary">
              Sign out
            </Pill>
          </form>
        </Card>
      </div>
    </main>
  );
}
