import { FormEvent, ReactNode } from "react";
import { CorrosionButton } from "./ui";

type InputPanelProps = {
  title: string;
  children: ReactNode;
  submitLabel: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function InputPanel({ title, children, submitLabel, onSubmit }: InputPanelProps) {
  return (
    <form onSubmit={onSubmit} className="glass-md rounded-xl border border-white/[0.06] grid gap-4 p-6" data-cinematic-reveal="true">
      <h2 className="text-xl font-semibold text-softwhite">{title}</h2>
      {children}
      <CorrosionButton variant="cathode" size="md" glow type="submit">
        {submitLabel}
      </CorrosionButton>
    </form>
  );
}
