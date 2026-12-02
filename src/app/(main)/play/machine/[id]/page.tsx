"use client";

import { useParams } from "next/navigation";
import { MachineScreen } from "@/screens/play/MachineScreen";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <MachineScreen id={Number(id)} />;
}
