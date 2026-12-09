"use client";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange?: (page: number) => void;
}

export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pageSet = new Set<number>([
    1,
    2,
    3,
    totalPages - 2,
    totalPages - 1,
    totalPages,
    currentPage - 1,
    currentPage,
    currentPage + 1,
  ]);
  const pages = [...pageSet]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);
  const paginationItems: Array<number | "ellipsis"> = [];

  pages.forEach((page, index) => {
    if (index > 0) {
      const gap = page - pages[index - 1];
      if (gap === 2) paginationItems.push(page - 1);
      if (gap > 2) paginationItems.push("ellipsis");
    }
    paginationItems.push(page);
  });

  const buttonClass =
    "inline-flex h-10 min-w-10 items-center justify-center rounded-md border px-3 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b40000] disabled:cursor-not-allowed disabled:opacity-45";

  return (
    <nav
      aria-label="Pagination"
      className="mt-10 flex flex-wrap items-center justify-center gap-2"
    >

      {/* Previous */}
      <button
        type="button"
        disabled={currentPage === 1}
        onClick={() => onPageChange?.(currentPage - 1)}
        className={`${buttonClass} border-gray-300 bg-white text-[#171717] hover:border-[#b40000] hover:bg-black hover:text-white`}
      >
        Previous
      </button>

      {/* Page Numbers */}
      {paginationItems.map((item, index) => item === "ellipsis" ? (
        <span
          key={`ellipsis-${index}`}
          aria-hidden="true"
          className="px-1 text-sm font-semibold text-[#555]"
        >
          …
        </span>
      ) : (
        <button
          key={item}
          type="button"
          aria-current={currentPage === item ? "page" : undefined}
          aria-label={`Page ${item}`}
          onClick={() => onPageChange?.(item)}
          className={`${buttonClass} ${
            currentPage === item
              ? "border-[#b40000] bg-[#b40000] font-semibold text-white"
              : "border-gray-300 bg-white text-[#171717] hover:border-[#b40000] hover:bg-black hover:text-white"
          }`}
        >
          {item}
        </button>
      ))}

      {/* Next */}
      <button
        type="button"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange?.(currentPage + 1)}
        className={`${buttonClass} border-gray-300 bg-white text-[#171717] hover:border-[#b40000] hover:bg-black hover:text-white`}
      >
        Next
      </button>

    </nav>
  );
}
