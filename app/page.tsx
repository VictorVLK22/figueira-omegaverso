import { cookies } from "next/headers";
import { config, demo, snapshot } from "@/lib/db";
import { readSession } from "@/lib/auth";
import { seed } from "@/lib/model";
import { Gate, TripApp } from "@/components/app";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ admin?: string }>;
}) {
  if (demo())
    return <TripApp initial={seed(true)} revision={0} role="admin" demo />;
  let cfg;
  try {
    cfg = config();
  } catch {
    return <Gate configured={false} />;
  }
  const session = readSession(
    (await cookies()).get("figueira_session")?.value ?? "",
    cfg.secret,
  );
  if ((await searchParams).admin === "1")
    return <Gate configured />;
  const row = await snapshot().catch(() => null);
  if (!row) return <Gate configured unavailable />;
  return (
    <TripApp
      initial={row.doc}
      revision={row.rev}
      role={session?.version === row.epoch ? session.role : "grupo"}
      demo={false}
    />
  );
}
