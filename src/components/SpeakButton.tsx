import { Volume2 } from "lucide-react";
import { ar } from "@/lib/ar";
import { speakKo } from "@/lib/tts";
import { cn } from "@/lib/utils";

export default function SpeakButton({ text, className }: { text: string; className?: string }) {
  return (
    <button
      type="button"
      aria-label={ar.listen}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        speakKo(text);
      }}
      className={cn("inline-flex size-9 items-center justify-center rounded-full text-muted-foreground active:bg-muted", className)}
    >
      <Volume2 className="size-5" />
    </button>
  );
}
