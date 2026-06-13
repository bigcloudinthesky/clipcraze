export const dynamic = "force-dynamic";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Header } from "@/components/dashboard/header";
import { SettingsForm } from "@/components/dashboard/settings-form";

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session!.user as any).id;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { username:true, bio:true, privateProfile:true, email:true, name:true, image:true },
  });
  return (
    <div>
      <Header title="Account Settings" subtitle="Your account, your preferences — all in one place." />
      <div className="p-6">
        <SettingsForm user={user!} />
      </div>
    </div>
  );
}
