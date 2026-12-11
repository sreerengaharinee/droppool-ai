"use client";

import { useParams } from "next/navigation";
import PoolRoom from "@/components/PoolRoom";

export default function PoolPage() {
  const { id } = useParams<{ id: string }>();
  return <PoolRoom idOrCode={decodeURIComponent(id)} />;
}
