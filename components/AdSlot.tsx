type AdSlotProps = {
  placement: "top" | "in-content";
};

export default function AdSlot({ placement }: AdSlotProps) {
  const isTop = placement === "top";

  return (
    <aside
      aria-label="Espace publicitaire"
      className={`mx-auto flex w-full items-center justify-center px-4 sm:px-6 ${
        isTop ? "py-5" : "py-8"
      }`}
    >
      <div
        className={`flex w-full max-w-[970px] flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface-subtle text-center text-text-soft ${
          isTop ? "h-[100px] max-w-[320px] md:h-[90px] md:max-w-[970px]" : "min-h-[250px]"
        }`}
      >
        <span className="text-[10px] font-semibold uppercase tracking-[0.22em]">Publicité</span>
        <span className="mt-1 text-xs">Espace réservé</span>
      </div>
    </aside>
  );
}
