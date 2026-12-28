import { db } from "@/lib/db";
import { createHash } from "crypto";
import { notFound } from "next/navigation";
import { SigningClient } from "./SigningClient";

export const dynamic = "force-dynamic";

export default async function SigningPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  // Hash the token to look up the record
  const tokenHash = createHash("sha256").update(token).digest("hex");

  const tokenRecord = await db.contractSignatureToken.findUnique({
    where: { tokenHash },
    include: {
      contract: {
        include: { signers: true },
      },
    },
  });

  if (!tokenRecord || !tokenRecord.contract) return notFound();
  const contract = tokenRecord.contract;

  // Check expiry
  if (new Date() > tokenRecord.expiresAt) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-4">⏰</div>
          <h1 className="text-xl font-bold text-gray-900">Link Expired</h1>
          <p className="text-gray-500 mt-2">This signing link has expired. Please contact DADA HOUSE to request a new link.</p>
          <p className="mt-4 text-sm text-gray-400">📞 (713) 820-1442</p>
        </div>
      </div>
    );
  }

  // Already signed
  if (tokenRecord.usedAt) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-4">✅</div>
          <h1 className="text-xl font-bold text-gray-900">Already Signed</h1>
          <p className="text-gray-500 mt-2">
            This contract was already signed on {new Date(tokenRecord.usedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}.
          </p>
          <p className="text-sm text-gray-400 mt-2">Thank you, {tokenRecord.signerName}!</p>
        </div>
      </div>
    );
  }

  // Voided or cancelled
  if (["VOIDED", "DECLINED", "EXPIRED"].includes(contract.status)) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-4">🚫</div>
          <h1 className="text-xl font-bold text-gray-900">Contract No Longer Active</h1>
          <p className="text-gray-500 mt-2">This contract is no longer available for signing.</p>
          <p className="mt-4 text-sm text-gray-400">Please contact DADA HOUSE for assistance.</p>
        </div>
      </div>
    );
  }

  return (
    <SigningClient
      token={token}
      tokenId={tokenRecord.id}
      signerName={tokenRecord.signerName}
      signerEmail={tokenRecord.signerEmail}
      signerRole={tokenRecord.signerRole ?? "Customer"}
      contract={{
        id: contract.id,
        contractNumber: contract.contractNumber,
        projectName: contract.projectName,
        projectAddress: contract.projectAddress,
        customerName: contract.customerName,
        contractText: contract.contractText ?? "",
        total: Number(contract.total),
        expiresAt: tokenRecord.expiresAt.toISOString(),
      }}
    />
  );
}
