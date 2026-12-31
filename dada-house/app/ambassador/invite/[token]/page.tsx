import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  // Find the application that holds this invite token
  const app = await db.ambassadorApplication.findUnique({
    where: { inviteToken: token },
    include: { referringAmbassador: { select: { firstName: true, lastName: true } } },
  });

  if (!app) {
    redirect("/become-an-ambassador");
  }

  const mentorName = app.referringAmbassador
    ? `${app.referringAmbassador.firstName} ${app.referringAmbassador.lastName}`
    : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0D1D5E] to-[#1B3FA8] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl">
        <div className="text-center mb-6">
          <div className="text-[#1B3FA8] font-black text-2xl mb-1">DADA HOUSE</div>
          <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent mb-4" />
          <h1 className="text-2xl font-bold text-gray-900">You've Been Invited!</h1>
          {mentorName && (
            <p className="text-gray-500 mt-2">
              <strong>{mentorName}</strong> thinks you'd be a great DADA HOUSE Ambassador.
            </p>
          )}
          {!mentorName && (
            <p className="text-gray-500 mt-2">
              Join the DADA HOUSE Ambassador Program and start earning commissions.
            </p>
          )}
        </div>

        <div className="bg-blue-50 rounded-xl p-4 mb-6 space-y-2">
          <div className="flex items-center gap-2 text-sm text-blue-800">
            <span className="text-[#F7921A]">✓</span> Earn real cash on every referral
          </div>
          <div className="flex items-center gap-2 text-sm text-blue-800">
            <span className="text-[#F7921A]">✓</span> Lifetime commissions — no expiry
          </div>
          <div className="flex items-center gap-2 text-sm text-blue-800">
            <span className="text-[#F7921A]">✓</span> Ready-to-use marketing materials
          </div>
        </div>

        <Link
          href={`/become-an-ambassador?token=${token}`}
          className={`${buttonVariants()} w-full justify-center bg-[#F7921A] hover:bg-orange-500 text-white font-bold py-3 rounded-xl text-base`}
        >
          Accept Invitation →
        </Link>

        <p className="text-xs text-gray-400 text-center mt-4">
          Free to join · No purchase required · Houston's #1 home-services company
        </p>
      </div>
    </div>
  );
}
