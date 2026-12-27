import type { To } from "react-router";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

interface TaskPaginationProps {
  page: number;
  pageCount: number;
  getPageLink: (page: number) => To;
}

/** First, last and the pages around the current one; the gaps become ellipses. */
const getVisiblePages = (page: number, pageCount: number) =>
  Array.from({ length: pageCount }, (_, index) => index + 1).filter(
    (number) =>
      number === 1 || number === pageCount || Math.abs(number - page) <= 1
  );

const disabledLinkProps = (isDisabled: boolean) =>
  isDisabled && {
    "aria-disabled": true,
    tabIndex: -1,
    className: "pointer-events-none opacity-50",
  };

export function TaskPagination({
  page,
  pageCount,
  getPageLink,
}: TaskPaginationProps) {
  const visiblePages = getVisiblePages(page, pageCount);

  return (
    <Pagination className="w-auto flex-none">
      <PaginationContent className="md:gap-1">
        <PaginationItem>
          <PaginationPrevious
            to={getPageLink(Math.max(page - 1, 1))}
            {...disabledLinkProps(page === 1)}
          />
        </PaginationItem>
        <PaginationItem>
          {/* Phones don't have the room for a button per page. */}
          <span className="text-[15px] whitespace-nowrap tabular-nums md:hidden">
            <span className="sr-only">Page </span>
            {page}
            <span className="text-muted-foreground"> / {pageCount}</span>
          </span>
          <ul className="hidden gap-1 md:flex">
            {visiblePages.flatMap((number, index) => [
              index > 0 && number - visiblePages[index - 1] > 1 && (
                <PaginationItem key={`gap-${number}`}>
                  <PaginationEllipsis />
                </PaginationItem>
              ),
              <PaginationItem key={number}>
                <PaginationLink
                  to={getPageLink(number)}
                  isActive={number === page}
                  aria-label={`Page ${number}`}
                >
                  {number}
                </PaginationLink>
              </PaginationItem>,
            ])}
          </ul>
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            to={getPageLink(Math.min(page + 1, pageCount))}
            {...disabledLinkProps(page === pageCount)}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
