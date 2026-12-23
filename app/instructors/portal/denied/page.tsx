import { Card, Pill, Wordmark } from "@/components/organisations/ui";

/** Signed in, but not as one of the instructors this portal is for. */
export default function DeniedPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <p className="mb-6 text-center"><Wordmark size={28} /></p>
      <Card as="div" pad="p-6">
        <h1 className="font-heading text-[32px] leading-[36px] tracking-[-0.025em]">This account can&apos;t open the portal</h1>
        <p className="mt-2 text-[15px] leading-[22px] text-fg2">It&apos;s for Chilled Driving Tuition&apos;s instructors. Sign in with the email and password you use in the Newdryve app.</p>
        <form action="/instructors/portal/signout" method="post" className="mt-6">
          <Pill type="submit" full>Use another account</Pill>
        </form>
      </Card>
    </main>
  );
}
