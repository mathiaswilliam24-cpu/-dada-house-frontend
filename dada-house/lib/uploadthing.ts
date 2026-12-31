import { createUploadthing, type FileRouter } from "uploadthing/next";
import { auth } from "@/auth";

const f = createUploadthing();

export const ourFileRouter = {
  appointmentPhotos: f({
    image: { maxFileSize: "16MB", maxFileCount: 8 },
    video: { maxFileSize: "128MB", maxFileCount: 2 },
  })
    .middleware(async () => {
      return { ok: true };
    })
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl };
    }),

  reviewPhotos: f({ image: { maxFileSize: "4MB", maxFileCount: 3 } })
    .middleware(async () => ({ ok: true }))
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl };
    }),

  invoicePdf: f({ pdf: { maxFileSize: "16MB", maxFileCount: 1 } })
    .middleware(async () => {
      const session = await auth();
      if (!session?.user || session.user.role !== "ADMIN")
        throw new Error("Forbidden");
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl };
    }),

  galleryPhoto: f({ image: { maxFileSize: "16MB", maxFileCount: 10 } })
    .middleware(async () => ({ ok: true }))
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl ?? file.url };
    }),

  technicianPhoto: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(async () => ({ ok: true }))
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl ?? file.url };
    }),

  siteImages: f({ image: { maxFileSize: "16MB", maxFileCount: 1 } })
    .middleware(async () => ({ ok: true }))
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl ?? file.url };
    }),

  productImages: f({ image: { maxFileSize: "8MB", maxFileCount: 8 } })
    .middleware(async () => ({ ok: true }))
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl ?? file.url };
    }),

  receiptPhotos: f({ image: { maxFileSize: "8MB", maxFileCount: 1 } })
    .middleware(async () => {
      const session = await auth();
      if (!session?.user) throw new Error("Unauthorized");
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl ?? file.url };
    }),

  jobPhotos: f({
    image: { maxFileSize: "16MB", maxFileCount: 10 },
    video: { maxFileSize: "64MB", maxFileCount: 2 },
  })
    .middleware(async () => {
      const session = await auth();
      if (!session?.user) throw new Error("Unauthorized");
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl ?? file.url };
    }),

  messageAttachments: f({
    image: { maxFileSize: "16MB", maxFileCount: 5 },
    video: { maxFileSize: "64MB", maxFileCount: 2 },
    pdf: { maxFileSize: "16MB", maxFileCount: 5 },
    blob: { maxFileSize: "16MB", maxFileCount: 5 },
  })
    .middleware(async () => {
      const session = await auth();
      if (!session?.user || !["SUPER_ADMIN", "ADMIN", "MANAGER", "CUSTOMER_SERVICE_REP", "DISPATCHER"].includes(session.user.role))
        throw new Error("Forbidden");
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl ?? file.url };
    }),

  pmWorkOrderPhotos: f({ image: { maxFileSize: "16MB", maxFileCount: 10 } })
    .middleware(async () => {
      const session = await auth();
      if (!session?.user) throw new Error("Unauthorized");
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl ?? file.url };
    }),

  campaignFlyer: f({
    image: { maxFileSize: "16MB", maxFileCount: 1 },
    video: { maxFileSize: "128MB", maxFileCount: 1 },
  })
    .middleware(async () => {
      const session = await auth();
      if (!session?.user || session.user.role !== "ADMIN") throw new Error("Forbidden");
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl ?? file.url, type: file.type };
    }),

  // HVAC Diagnostic Pro — photos / video frames read by AI (technicians only).
  hvacScan: f({ image: { maxFileSize: "8MB", maxFileCount: 8 } })
    .middleware(async () => {
      const session = await auth();
      if (!session?.user || !["TECHNICIAN", "ADMIN", "SUPER_ADMIN"].includes(session.user.role as string)) throw new Error("Forbidden");
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl ?? file.url };
    }),

  contractMaterialPhoto: f({ image: { maxFileSize: "8MB", maxFileCount: 1 } })
    .middleware(async () => {
      const session = await auth();
      if (!session?.user || !["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"].includes(session.user.role as string))
        throw new Error("Forbidden");
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl ?? file.url };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
