import { CorrosionButton } from "./ui";

type PaginationControlsProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
};

export function PaginationControls({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange
}: PaginationControlsProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, start + 4);
  const pageNumbers = Array.from({ length: end - start + 1 }, (_, idx) => start + idx);

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-softwhite/90">
      <CorrosionButton
        variant="neutral"
        size="sm"
        glow={false}
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
      >
        Previous
      </CorrosionButton>

      {pageNumbers.map((pageNumber) => (
        <button
          key={pageNumber}
          type="button"
          className={`rounded-md px-3 py-1 ${
            pageNumber === page ? "animate-hud-pulse border border-teal/70 bg-teal/20 text-softwhite" : "border border-white/[0.08] bg-white/[0.06] text-white/50 hover:bg-white/[0.1] hover:text-white/85 transition-all rounded-md px-3 py-1"
          }`}
          onClick={() => onPageChange(pageNumber)}
        >
          {pageNumber}
        </button>
      ))}

      <CorrosionButton
        variant="neutral"
        size="sm"
        glow={false}
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
      >
        Next
      </CorrosionButton>

      <label className="ml-auto flex items-center gap-2 text-softwhite/85">
        Page size
        <select
          className="glass-input rounded-md px-2 py-1"
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        >
          {[10, 25, 50, 100].map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </label>

      <span className="hud-label type-label text-softwhite/70">Total: {total}</span>
    </div>
  );
}
