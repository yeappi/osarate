"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { BookScreen } from "@/screens/book/BookScreen";

export default function BookPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Suspense>
      <BookScreen id={id} />
    </Suspense>
  );
}
