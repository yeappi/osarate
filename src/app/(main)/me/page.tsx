"use client";

import { Loading } from "@/components/Loading";
import { useMe } from "@/client/queries";
import { ProfileView } from "@/features/profile/ProfileView";

export default function MePage() {
  const me = useMe();
  if (!me.data?.profile) return <Loading error={me.error} />;
  return (
    // 名刺の1画面目にはクエストなどを並べない（クエストはシールタブ）
    <ProfileView profile={me.data.profile} />
  );
}
