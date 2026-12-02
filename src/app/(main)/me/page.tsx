"use client";

import { useMe } from "@/client/queries";
import { ProfileScreen } from "@/screens/profile/ProfileScreen";
import { Loading } from "@/ui";

export default function MePage() {
  const me = useMe();
  if (!me.data?.profile) return <Loading error={me.error} />;
  return <ProfileScreen profile={me.data.profile} />;
}
