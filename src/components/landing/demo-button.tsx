"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function DemoButton({
  label = "Explore the live demo",
  variant = "primary",
  size = "lg",
  className,
}: {
  label?: string;
  variant?: "primary" | "secondary" | "saffron" | "outline";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function start() {
    setLoading(true);
    try {
      const response = await fetch("/api/demo", { method: "POST" });
      const data = (await response.json()) as { ok?: boolean; redirect?: string; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Could not start the demo.");
      }
      router.push(data.redirect || "/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start the demo.");
      setLoading(false);
    }
  }

  return (
    <Button
      onClick={start}
      variant={variant}
      size={size}
      loading={loading}
      className={className}
    >
      {loading ? "Preparing demo" : label}
      {!loading ? <ArrowRight className="h-4 w-4" /> : null}
    </Button>
  );
}
