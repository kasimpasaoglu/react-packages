import { Button } from '@kasimpasaoglu/react-inputs/internal';
import { useId, type ReactNode } from 'react';
import { useDataGridConfig } from '../../lib/config';
import { ToggleGroup, ToggleGroupItem } from '../common/ToggleGroup';
import type { DataGridCursorPagination, DataGridPageInfo } from './types';

type PaginationBarProps = {
   /** Text on the left, e.g. `1–25 / 250`. */
   info: string;
   pageSize: number;
   pageSizes: readonly number[];
   onPageSizeChange: (pageSize: number) => void;
   /** The button is disabled when omitted. */
   onPrevious?: () => void;
   onNext?: () => void;
   /** Between the previous and next buttons. */
   children?: ReactNode;
};

const PaginationBar = ({ info, pageSize, pageSizes, onPageSizeChange, onPrevious, onNext, children }: PaginationBarProps) => {
   const { locale, icons } = useDataGridConfig();
   const messages = locale.grid;
   const pageSizeLabelId = useId();

   return (
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-sm">
         <span className="font-mono text-xs text-muted-foreground">{info}</span>
         <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div className="flex items-center gap-2">
               <span id={pageSizeLabelId} className="text-xs text-muted-foreground">
                  {messages.rowsPerPage}
               </span>
               {/* Pressing the selected size again would clear the choice; the empty value is ignored. */}
               <ToggleGroup
                  variant="outline"
                  size="sm"
                  aria-labelledby={pageSizeLabelId}
                  value={[String(pageSize)]}
                  onValueChange={(next) => {
                     const size = Number(next.at(-1));
                     if (size) onPageSizeChange(size);
                  }}
               >
                  {pageSizes.map((size) => (
                     <ToggleGroupItem key={size} value={String(size)}>
                        {size}
                     </ToggleGroupItem>
                  ))}
               </ToggleGroup>
            </div>
            <nav aria-label={messages.pagination} className="flex items-center gap-0.5 font-mono">
               <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={messages.previousPage}
                  title={messages.previousPage}
                  disabled={!onPrevious}
                  onClick={onPrevious}
               >
                  <icons.chevronLeft />
               </Button>
               {children}
               <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={messages.nextPage}
                  title={messages.nextPage}
                  disabled={!onNext}
                  onClick={onNext}
               >
                  <icons.chevronRight />
               </Button>
            </nav>
         </div>
      </div>
   );
};

type PageItem = number | 'gap-start' | 'gap-end';

/**
 * Page numbers to show (0-based): the first and last page, the current one and its neighbours, gaps as an ellipsis. The
 * list always has 7 items, so the buttons do not move when the page changes.
 */
const pageItems = (current: number, count: number): PageItem[] => {
   if (count <= 7) return Array.from({ length: count }, (_, index) => index);
   if (current <= 3) return [0, 1, 2, 3, 4, 'gap-end', count - 1];
   if (current >= count - 4) return [0, 'gap-start', count - 5, count - 4, count - 3, count - 2, count - 1];
   return [0, 'gap-start', current - 1, current, current + 1, 'gap-end', count - 1];
};

type PageButtonProps = {
   page: number;
   current: boolean;
   onSelect: (page: number) => void;
};

const PageButton = ({ page, current, onSelect }: PageButtonProps) => {
   const { locale } = useDataGridConfig();
   const label = (page + 1).toLocaleString(locale.code);
   return (
      <Button
         variant={current ? 'outline' : 'ghost'}
         size="icon-sm"
         className="w-auto min-w-7 px-1"
         aria-current={current ? 'page' : undefined}
         aria-label={locale.grid.page(label)}
         onClick={() => {
            if (!current) onSelect(page);
         }}
      >
         {label}
      </Button>
   );
};

type DataGridPaginationProps = Pick<PaginationBarProps, 'pageSize' | 'pageSizes' | 'onPageSizeChange'> & {
   /** 0-based. */
   pageIndex: number;
   pageCount: number;
   /** Total records; while unknown the `1–25 / 250` text is not shown. */
   rowCount: number | undefined;
   onPageChange: (pageIndex: number) => void;
};

/** Footer with page numbers (`client` and `server` modes). */
export const DataGridPagination = ({ pageIndex, pageCount, rowCount, onPageChange, ...bar }: DataGridPaginationProps) => {
   const { locale } = useDataGridConfig();
   const count = Math.max(pageCount, 1);
   const formatNumber = (value: number) => value.toLocaleString(locale.code);

   let info = '';
   if (rowCount === 0) info = locale.grid.noRecords;
   else if (rowCount !== undefined) {
      const from = pageIndex * bar.pageSize + 1;
      const to = Math.min((pageIndex + 1) * bar.pageSize, rowCount);
      info = `${formatNumber(from)}–${formatNumber(to)} / ${formatNumber(rowCount)}`;
      // The page is past the end (typed into the URL).
      if (from > to) info = locale.grid.records(formatNumber(rowCount), rowCount);
   }

   return (
      <PaginationBar
         {...bar}
         info={info}
         onPrevious={pageIndex > 0 ? () => onPageChange(pageIndex - 1) : undefined}
         onNext={pageIndex < count - 1 ? () => onPageChange(pageIndex + 1) : undefined}
      >
         {pageItems(pageIndex, count).map((item) => {
            if (typeof item !== 'number') {
               return (
                  <span key={item} aria-hidden className="w-5 text-center text-muted-foreground">
                     …
                  </span>
               );
            }
            return <PageButton key={item} page={item} current={item === pageIndex} onSelect={onPageChange} />;
         })}
      </PaginationBar>
   );
};

type DataGridCursorPaginationBarProps = {
   pageSize: number;
   pageSizes: readonly number[];
   pageInfo: DataGridPageInfo | undefined;
   onChange: (pagination: DataGridCursorPagination) => void;
};

/** Footer without page numbers (`cursor` mode): only the neighbouring pages can be reached. */
export const DataGridCursorPaginationBar = ({ pageSize, pageSizes, pageInfo, onChange }: DataGridCursorPaginationBarProps) => {
   const before = pageInfo?.hasPreviousPage ? pageInfo.startCursor : undefined;
   const after = pageInfo?.hasNextPage ? pageInfo.endCursor : undefined;

   return (
      <PaginationBar
         info=""
         pageSize={pageSize}
         pageSizes={pageSizes}
         onPageSizeChange={(size) => onChange({ pageSize: size })}
         onPrevious={before ? () => onChange({ pageSize, before }) : undefined}
         onNext={after ? () => onChange({ pageSize, after }) : undefined}
      />
   );
};
