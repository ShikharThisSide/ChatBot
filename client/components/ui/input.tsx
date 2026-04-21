import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none ring-0 placeholder:text-white/40",
        "transition focus:border-white/25 focus:bg-white/10 dark:bg-white/5 dark:text-white",
        className
      )}
      {...props}
    />
  );
}
