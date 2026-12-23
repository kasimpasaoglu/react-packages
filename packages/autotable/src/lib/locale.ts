import { en as inputsEn, tr as inputsTr, type InputsLocale } from '@kasimpasaoglu/react-inputs';

export type DataGridMessages = {
   /** Record count in the toolbar; `formatted` is `–` while the count is unknown. */
   records: (formatted: string, count: number | undefined) => string;
   empty: string;
   loadError: string;
   retry: string;
   yes: string;
   no: string;
   actions: string;
   selectRow: string;
   selectAllRows: string;

   filterBy: (column: string) => string;
   removeFilter: (column: string) => string;
   clearFilters: string;
   /** Option that removes a single-choice filter; also the hint of an empty multi-choice filter. */
   all: string;
   contains: string;
   enterToApply: string;
   selectedCount: (count: number) => string;
   clear: string;
   apply: string;

   columns: string;
   visibleColumns: string;
   columnsHint: string;
   resetLayout: string;
   close: string;
   clickToSort: string;
   dragToMove: string;
   columnWidth: (column: string) => string;
   resizeHint: string;

   pagination: string;
   rowsPerPage: string;
   noRecords: string;
   page: (page: string) => string;
   previousPage: string;
   nextPage: string;
};

/**
 * Texts and formats of the grid and of the inputs inside it. Start from `en` or `tr` and override what differs:
 * `{ ...en, dateFormat: 'DD/MM/YYYY', grid: { ...en.grid, columns: 'Fields' } }`.
 */
export type DataGridLocale = InputsLocale & { grid: DataGridMessages };

export const en: DataGridLocale = {
   ...inputsEn,
   grid: {
      records: (formatted, count) => `${formatted} ${count === 1 ? 'record' : 'records'}`,
      empty: 'No records found.',
      loadError: 'The list could not be loaded.',
      retry: 'Try again',
      yes: 'Yes',
      no: 'No',
      actions: 'Actions',
      selectRow: 'Select row',
      selectAllRows: 'Select all filtered rows',

      filterBy: (column) => `Filter ${column}`,
      removeFilter: (column) => `Remove ${column} filter`,
      clearFilters: 'Clear filters',
      all: 'All',
      contains: 'Contains',
      enterToApply: 'Press Enter to apply',
      selectedCount: (count) => `${count} selected`,
      clear: 'Clear',
      apply: 'Apply',

      columns: 'Columns',
      visibleColumns: 'Visible columns',
      columnsHint: 'Change the order by dragging a table header or with Alt+←/→. At least one column stays visible.',
      resetLayout: 'Reset to default',
      close: 'Close',
      clickToSort: 'click: sort',
      dragToMove: 'drag: move · Alt+←/→',
      columnWidth: (column) => `${column} width`,
      resizeHint: 'Drag to resize · double-click: default',

      pagination: 'Pagination',
      rowsPerPage: 'Rows per page',
      noRecords: 'No records',
      page: (page) => `Page ${page}`,
      previousPage: 'Previous page',
      nextPage: 'Next page',
   },
};

export const tr: DataGridLocale = {
   ...inputsTr,
   grid: {
      records: (formatted) => `${formatted} kayıt`,
      empty: 'Kayıt bulunamadı.',
      loadError: 'Liste yüklenemedi.',
      retry: 'Tekrar dene',
      yes: 'Evet',
      no: 'Hayır',
      actions: 'İşlemler',
      selectRow: 'Satırı seç',
      selectAllRows: 'Filtrelenmiş bütün satırları seç',

      filterBy: (column) => `${column} filtresi`,
      removeFilter: (column) => `${column} filtresini kaldır`,
      clearFilters: 'Filtreleri temizle',
      all: 'Tümü',
      contains: 'İçerir',
      enterToApply: 'Enter ile uygula',
      selectedCount: (count) => `${count} seçili`,
      clear: 'Temizle',
      apply: 'Uygula',

      columns: 'Kolonlar',
      visibleColumns: 'Görünen kolonlar',
      columnsHint: 'Sırayı tablo başlığını sürükleyerek ya da Alt+←/→ ile değiştirin. En az bir kolon açık kalır.',
      resetLayout: 'Varsayılana dön',
      close: 'Kapat',
      clickToSort: 'tıkla: sırala',
      dragToMove: 'sürükle: taşı · Alt+←/→',
      columnWidth: (column) => `${column} genişliği`,
      resizeHint: 'Genişliği değiştirmek için sürükleyin · çift tık: varsayılan',

      pagination: 'Sayfalama',
      rowsPerPage: 'Sayfa başına',
      noRecords: 'Kayıt yok',
      page: (page) => `${page}. sayfa`,
      previousPage: 'Önceki sayfa',
      nextPage: 'Sonraki sayfa',
   },
};
