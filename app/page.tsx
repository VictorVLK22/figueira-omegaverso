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
  const cfg = config();
  const session = cfg
    ? readSession(
        (await cookies()).get("figueira_session")?.value ?? "",
        cfg.secret,
      )
    : null;
  if ((await searchParams).admin === "1")
    return <Gate configured={Boolean(cfg)} />;
  const row = await snapshot().catch(() => null);
  if (!row)
    return (
      <TripApp
        initial={seed()}
        role="grupo"
        revision={0}
        demo={false}
        offline
      />
    );
  return (
    <TripApp
      initial={row.doc}
      revision={row.rev}
      role={session?.version === row.epoch ? session.role : "grupo"}
      demo={false}
    />
  );
}
