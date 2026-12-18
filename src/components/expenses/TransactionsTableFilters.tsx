import CategorySearchSelect from "@/components/categories/CategorySearchSelect";
import WalletSelect from "@/components/wallets/WalletSelect";
import type { TransactionFilters } from "@/lib/expenses/filters";
import type { Category, Wallet } from "@/lib/types/database";

const filterClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-700 outline-none focus:border-emerald-500";

const desktopFilterClass =
  "mt-1 w-full rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[11px] font-normal text-slate-700 outline-none focus:border-emerald-500 md:text-xs";

type FilterLabels = {
  searchPlaceholder: string;
  searchLabel: string;
  showFilters: string;
  hideFilters: string;
  filtersReset: string;
  dateFrom: string;
  dateTo: string;
  tableCategory: string;
  allCategories: string;
  tableType: string;
  typeAll: string;
  typeExpense: string;
  typeIncome: string;
  typeTransfer: string;
  typeCustody: string;
  tableWallet: string;
  allWallets: string;
  type: string;
};

type FilterBindings = {
  filters: TransactionFilters;
  onFiltersChange: (filters: TransactionFilters) => void;
  categories: Category[];
  wallets: Wallet[];
};

export function TransactionsTableFilterBar({
  filters,
  onFiltersChange,
  showFilters,
  onToggleShowFilters,
  onResetFilters,
  labels,
}: FilterBindings & {
  showFilters: boolean;
  onToggleShowFilters: () => void;
  onResetFilters: () => void;
  labels: Pick<
    FilterLabels,
    | "searchPlaceholder"
    | "searchLabel"
    | "showFilters"
    | "hideFilters"
    | "filtersReset"
  >;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="search"
        value={filters.search}
        onChange={(event) => onFiltersChange({ ...filters, search: event.target.value })}
        placeholder={labels.searchPlaceholder}
        aria-label={labels.searchLabel}
        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
      />
      <button
        type="button"
        onClick={onToggleShowFilters}
        className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 sm:text-sm"
      >
        {showFilters ? labels.hideFilters : labels.showFilters}
      </button>
      {showFilters ? (
        <button
          type="button"
          onClick={onResetFilters}
          className="shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 sm:text-sm"
        >
          {labels.filtersReset}
        </button>
      ) : null}
    </div>
  );
}

export function TransactionsTableMobileFilters({
  filters,
  onFiltersChange,
  categories,
  wallets,
  labels,
}: FilterBindings & { labels: FilterLabels }) {
  return (
    <div className="grid gap-2 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 md:hidden">
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-500">{labels.dateFrom}</span>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(event) =>
              onFiltersChange({ ...filters, dateFrom: event.target.value })
            }
            className={filterClass}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-500">{labels.dateTo}</span>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(event) => onFiltersChange({ ...filters, dateTo: event.target.value })}
            className={filterClass}
          />
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-500">{labels.tableCategory}</span>
        <CategorySearchSelect
          categories={categories}
          value={filters.categoryId}
          onChange={(categoryId) => onFiltersChange({ ...filters, categoryId })}
          allowEmpty
          emptyLabel={labels.allCategories}
          className={filterClass}
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-500">{labels.tableType}</span>
          <select
            value={filters.type}
            onChange={(event) =>
              onFiltersChange({
                ...filters,
                type: event.target.value as TransactionFilters["type"],
              })
            }
            className={filterClass}
          >
            <option value="all">{labels.typeAll}</option>
            <option value="expense">{labels.typeExpense}</option>
            <option value="income">{labels.typeIncome}</option>
            <option value="transfer">{labels.typeTransfer}</option>
            <option value="custody">{labels.typeCustody}</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-500">{labels.tableWallet}</span>
          <WalletSelect
            wallets={wallets}
            value={filters.walletId}
            onChange={(walletId) => onFiltersChange({ ...filters, walletId })}
            allowEmpty
            emptyLabel={labels.allWallets}
            className={filterClass}
          />
        </label>
      </div>
    </div>
  );
}

export function TransactionsTableDesktopDateFilters({
  filters,
  onFiltersChange,
  labels,
}: Pick<FilterBindings, "filters" | "onFiltersChange"> & {
  labels: Pick<FilterLabels, "dateFrom" | "dateTo">;
}) {
  return (
    <div className="mt-1 hidden space-y-1 md:block">
      <input
        type="date"
        value={filters.dateFrom}
        onChange={(event) =>
          onFiltersChange({ ...filters, dateFrom: event.target.value })
        }
        aria-label={labels.dateFrom}
        className={`${desktopFilterClass} mt-0`}
      />
      <input
        type="date"
        value={filters.dateTo}
        onChange={(event) =>
          onFiltersChange({ ...filters, dateTo: event.target.value })
        }
        aria-label={labels.dateTo}
        className={`${desktopFilterClass} mt-0`}
      />
    </div>
  );
}

export function TransactionsTableDesktopCategoryFilter({
  filters,
  onFiltersChange,
  categories,
  labels,
}: FilterBindings & { labels: Pick<FilterLabels, "allCategories"> }) {
  return (
    <div className="mt-1 hidden md:block">
      <CategorySearchSelect
        categories={categories}
        value={filters.categoryId}
        onChange={(categoryId) => onFiltersChange({ ...filters, categoryId })}
        allowEmpty
        emptyLabel={labels.allCategories}
        className={desktopFilterClass}
      />
    </div>
  );
}

export function TransactionsTableDesktopTypeFilter({
  filters,
  onFiltersChange,
  labels,
}: Pick<FilterBindings, "filters" | "onFiltersChange"> & {
  labels: Pick<
    FilterLabels,
  | "type"
  | "typeAll"
  | "typeExpense"
  | "typeIncome"
  | "typeTransfer"
  | "typeCustody"
  >;
}) {
  return (
    <select
      value={filters.type}
      onChange={(event) =>
        onFiltersChange({
          ...filters,
          type: event.target.value as TransactionFilters["type"],
        })
      }
      aria-label={labels.type}
      className={`hidden ${desktopFilterClass} md:block`}
    >
      <option value="all">{labels.typeAll}</option>
      <option value="expense">{labels.typeExpense}</option>
      <option value="income">{labels.typeIncome}</option>
      <option value="transfer">{labels.typeTransfer}</option>
      <option value="custody">{labels.typeCustody}</option>
    </select>
  );
}

export function TransactionsTableDesktopWalletFilter({
  filters,
  onFiltersChange,
  wallets,
  labels,
}: FilterBindings & { labels: Pick<FilterLabels, "allWallets"> }) {
  return (
    <div className="mt-1 hidden md:block">
      <WalletSelect
        wallets={wallets}
        value={filters.walletId}
        onChange={(walletId) => onFiltersChange({ ...filters, walletId })}
        allowEmpty
        emptyLabel={labels.allWallets}
        className={desktopFilterClass}
      />
    </div>
  );
}