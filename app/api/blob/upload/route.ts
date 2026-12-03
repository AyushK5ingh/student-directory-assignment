import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

/**
 * Issues short-lived client-upload tokens so files go browser -> Vercel Blob directly
 * (bypasses the 4.5 MB serverless request-body limit). Only logged-in users, only PDF/PNG/JPEG, max 10 MB.
 */
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const user = await getCurrentUser();
        if (!user) throw new Error("Not signed in");
        if (!pathname.startsWith(`uploads/${user.id}/`)) throw new Error("Invalid path");
        return {
          allowedContentTypes: ["application/pdf", "image/png", "image/jpeg"],
          maximumSizeInBytes: 10 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(json);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
