"use client";

import { useParams } from "next/navigation";
import { useProfileByHandle } from "@/client/queries";
import { ProfileScreen } from "@/screens/profile/ProfileScreen";
import { Screen } from "@/shell/Screen";
import { Empty, Loading } from "@/ui";

export default function UserPage() {
  const { handle } = useParams<{ handle: string }>();
  const profile = useProfileByHandle(decodeURIComponent(handle));
  if (profile.data === undefined) return <Loading error={profile.error} />;
  if (profile.data === null)
    return (
      <Screen title="名刺" back="/search">
        <Empty title="見つかりませんでした" body="名刺が消されたか、IDがまちがっています。" actions={[{ label: "探す", href: "/search" }]} />
      </Screen>
    );
  return <ProfileScreen profile={profile.data} />;
}
