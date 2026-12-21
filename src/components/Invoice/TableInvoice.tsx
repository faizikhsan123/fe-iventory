import { Fragment, memo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Eye, Receipt, SquarePen, Trash2 } from "lucide-react";
import { Button } from "../ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import SearchBar from "../common/SearchBar";
import Pagination from "../common/Pagination";
import { ListEmpty, ListError, ListSkeleton } from "../common/ListStates";
import InvoiceStepper from "./InvoiceStepper";
import { useInvoiceList, type Invoice, type InvoiceFilters } from "@/hooks/Invoice/useInvoice";
import {
  INVOICE_DIVISIONS,
  INVOICE_STATUSES,
  rupiah,
  statusBadgeClass,
  statusIndex,
  statusLabel,
  type SortDirection,
} from "@/lib/invoice";
import { formatShortDate } from "@/lib/tanggal";
import { dangerIconButtonClass, iconButtonClass } from "@/lib/formStyles";

type Props = {
  refreshKey?: number;
  onDetail: (invoice: Invoice) => void;
  onEdit?: (invoice: Invoice) => void;
  onDelete?: (invoice: Invoice) => void;
};

// siklus klik header: urut naik -> turun -> tanpa urutan
const nextSort = (s: SortDirection | ""): SortDirection | "" => (s === "" ? "asc" : s === "asc" ? "desc" : "");

function SortIcon({ sort }: { sort: SortDirection | "" }) {
  if (sort === "asc") return <ArrowUp size={14} aria-hidden="true" />;
  if (sort === "desc") return <ArrowDown size={14} aria-hidden="true" />;
  return <ArrowUpDown size={14} className="opacity-50" aria-hidden="true" />;
}

const sortLabel = (s: SortDirection | "") =>
  s === "asc" ? "Sorted by status: earliest stage first" : s === "desc" ? "Sorted by status: latest stage first" : "Sort by status";

const orderSortLabel = (s: SortDirection) =>
  `Sort by Order: ${s === "asc" ? "currently ascending, click to sort descending" : "currently descending, click to sort ascending"}`;

function OrderSortIcon({ sort }: { sort: SortDirection }) {
  return sort === "asc" ? <ArrowUp size={14} aria-hidden="true" /> : <ArrowDown size={14} aria-hidden="true" />;
}

// Tabel dibuat padat supaya muat di laptop 1280-1440px dengan sidebar terbuka (area konten ~936-1096px):
// padding & huruf kecil di bawah 1700px, header boleh 2 baris, teks panjang dibungkus/dipotong (judul lengkap di title).
const th = "h-auto whitespace-normal px-2 py-2 text-center text-xs font-bold leading-tight text-[#112D4E] min-[1700px]:px-3 min-[1700px]:text-sm";
const td = "px-2 py-2.5 text-center align-middle text-xs min-[1700px]:px-3 min-[1700px]:py-3 min-[1700px]:text-sm";
// Kolom Division tampil sendiri mulai 1700px; di bawahnya ditulis kecil di bawah Service Description
// (ruangnya dipakai kolom Employees Cost & GM Cost mulai 1440px).
const divisionCol = "hidden min-[1700px]:table-cell";
// Employees Cost & GM Cost: kolom sendiri mulai 1440px; di bawahnya ditumpuk di bawah Amount dengan label kecil.
const costCol = "hidden min-[1440px]:table-cell";

function StatusBadge({ status, compact = false }: { status: string; compact?: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold leading-tight ring-1 ring-inset ${statusBadgeClass[status] ?? ""} ${
        compact ? "max-w-[9rem] whitespace-normal text-center" : "whitespace-nowrap"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

function Actions({
  invoice,
  onDetail,
  onEdit,
  onDelete,
  small = false,
}: { invoice: Invoice; small?: boolean } & Omit<Props, "refreshKey">) {
  // small: tombol 32px untuk kolom tabel (tetap >= 24px target sentuh); kartu mobile pakai ukuran penuh 40px
  const size = small ? "h-8 w-8" : "";
  const icon = small ? 15 : 16;
  return (
    <div className={`flex items-center justify-center ${small ? "gap-1" : "gap-2"}`}>
      <Button
        size="icon"
        variant="outline"
        className={`${iconButtonClass} ${size}`}
        aria-label={`Detail ${invoice.service_name}`}
        onClick={() => onDetail(invoice)}
      >
        <Eye size={icon} />
      </Button>
      {onEdit && (
        <Button
          size="icon"
          variant="outline"
          className={`${iconButtonClass} ${size}`}
          aria-label={`Edit ${invoice.service_name}`}
          onClick={() => onEdit(invoice)}
        >
          <SquarePen size={icon} />
        </Button>
      )}
      {onDelete && (
        <Button
          size="icon"
          variant="outline"
          className={`${dangerIconButtonClass} ${size}`}
          aria-label={`Delete ${invoice.service_name}`}
          onClick={() => onDelete(invoice)}
        >
          <Trash2 size={icon} className="text-[#B3261E]" />
        </Button>
      )}
    </div>
  );
}

// Nomor invoice seperti "INV/VSI/2025/10/0011": beri titik patah setelah "/" supaya membungkus rapi per segmen.
const withSlashBreaks = (text: string) =>
  text.split("/").map((part, i, arr) => (
    <Fragment key={i}>
      {part}
      {i < arr.length - 1 && (
        <>
          /<wbr />
        </>
      )}
    </Fragment>
  ));

const InvoiceRow = memo(function InvoiceRow({
  invoice: inv,
  number,
  onDetail,
  onEdit,
  onDelete,
}: { invoice: Invoice; number: number } & Omit<Props, "refreshKey">) {
  const docs = inv.documents ? Object.values(inv.documents).filter((d) => d?.has_file).length : null;
  const step = statusIndex(inv.status) + 1;
  return (
    <TableRow className="border-[#DBE2EF] text-[#112D4E] transition-colors hover:bg-[#F9F7F7]">
      <TableCell className={`${td} text-[#50688C]`}>{number}</TableCell>
      <TableCell className={`${td} min-w-[9rem] max-w-[16rem] whitespace-normal text-left`}>
        <span className="line-clamp-2 break-words font-medium" title={inv.service_name}>
          {inv.service_name}
        </span>
        {(inv.service_date || inv.division) && (
          <span className="mt-0.5 block text-[11px] leading-tight text-[#50688C]">
            {inv.service_date && <span className="tabular-nums">{formatShortDate(inv.service_date)}</span>}
            {inv.division && (
              <span className="min-[1700px]:hidden">
                {inv.service_date ? " · " : ""}
                {inv.division}
              </span>
            )}
          </span>
        )}
      </TableCell>
      <TableCell className={`${td} min-w-[6.5rem] max-w-[9rem] whitespace-normal text-left`}>
        <span className="line-clamp-2 [overflow-wrap:anywhere]" title={inv.invoice_number || undefined}>
          {inv.invoice_number ? withSlashBreaks(inv.invoice_number) : "-"}
        </span>
        {docs !== null && <span className="block text-[11px] leading-tight text-[#50688C]">{docs}/3 docs</span>}
      </TableCell>
      <TableCell className={`${td} font-semibold tabular-nums`}>{inv.sort_order ?? "-"}</TableCell>
      <TableCell className={`${td} ${divisionCol} max-w-[6.5rem] whitespace-normal`}>{inv.division}</TableCell>
      <TableCell className={`${td} min-w-[7rem] max-w-[11rem] whitespace-normal text-left`}>
        <span className="line-clamp-3 break-words" title={inv.client || undefined}>
          {inv.client || "-"}
        </span>
      </TableCell>
      <TableCell className={`${td} whitespace-nowrap text-right tabular-nums`}>
        <span className="font-semibold">{rupiah(inv.amount)}</span>
        <dl className="mt-0.5 space-y-px text-[11px] leading-tight text-[#50688C] min-[1440px]:hidden">
          <div title="Employees Cost">
            <dt className="inline">Emp </dt>
            <dd className="inline">{rupiah(inv.employee_cost)}</dd>
          </div>
          <div title="GM Cost">
            <dt className="inline">GM </dt>
            <dd className="inline">{rupiah(inv.gm_cost)}</dd>
          </div>
        </dl>
      </TableCell>
      <TableCell className={`${td} ${costCol} whitespace-nowrap text-right tabular-nums`}>{rupiah(inv.employee_cost)}</TableCell>
      <TableCell className={`${td} ${costCol} whitespace-nowrap text-right tabular-nums`}>{rupiah(inv.gm_cost)}</TableCell>
      <TableCell className={`${td} whitespace-nowrap tabular-nums`}>{formatShortDate(inv.invoice_date)}</TableCell>
      <TableCell className={td}>
        <div className="flex flex-col items-center gap-1">
          <div className="hidden min-[1700px]:block">
            <InvoiceStepper status={inv.status} compact dense />
          </div>
          <StatusBadge status={inv.status} compact />
          {step > 0 && (
            <span className="text-[10px] leading-none text-[#50688C] min-[1700px]:hidden">
              Step {step}/{INVOICE_STATUSES.length}
            </span>
          )}
        </div>
      </TableCell>
      <TableCell className={`${td} w-px`}>
        <Actions invoice={inv} onDetail={onDetail} onEdit={onEdit} onDelete={onDelete} small />
      </TableCell>
    </TableRow>
  );
});

const TableInvoice = ({ refreshKey = 0, onDetail, onEdit, onDelete }: Props) => {
  const [filters, setFilters] = useState<InvoiceFilters>({ search: "", division: "", status: "", sort_status: "", sort: "asc", page: 1 });
  const { data, meta, summary, loading, error, isFetching } = useInvoiceList(filters, refreshKey);
  const offset = ((meta?.current_page ?? 1) - 1) * (meta?.per_page ?? 10);

  // setiap filter berubah, kembali ke halaman 1
  const patch = (p: Partial<typeof filters>) => setFilters((f) => ({ ...f, ...p, page: 1 }));

  return (
    <div className="space-y-3 2xl:space-y-4">
      {/* Ringkasan per tahapan (klik untuk filter) */}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7 2xl:gap-3">
        {INVOICE_STATUSES.map((s) => {
          const active = filters.status === s.value;
          return (
            <button
              key={s.value}
              type="button"
              onClick={() => patch({ status: active ? "" : s.value })}
              aria-pressed={active}
              title={s.hint}
              className={`rounded-lg border p-3 text-left xl:px-2.5 xl:py-2 2xl:p-3 shadow-[0_2px_10px_rgb(17,45,78,0.06)] transition sm:rounded-xl ${
                active ? "border-[#112D4E] bg-[#DBE2EF]" : "border-[#DBE2EF] bg-white hover:bg-[#F9F7F7]"
              }`}
            >
              <p className="text-xl font-extrabold tabular-nums leading-none text-[#112D4E] 2xl:text-2xl">
                {summary?.by_status?.[s.value] ?? 0}
              </p>
              <p className="mt-1 text-[11px] font-semibold leading-tight text-[#112D4E] 2xl:text-xs">{s.label}</p>
              <p className="text-[11px] leading-tight text-[#50688C] xl:hidden 2xl:block 2xl:text-xs">{s.hint}</p>
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-lg border border-[#DBE2EF] bg-white shadow-[0_2px_10px_rgb(17,45,78,0.06)] sm:rounded-xl">
        <div className="space-y-2 border-b border-[#BFCCE3] bg-[#DBE2EF] p-3 2xl:p-4">
          <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between xl:gap-3">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by division">
              {["", ...INVOICE_DIVISIONS].map((d) => (
                <button
                  key={d || "all"}
                  type="button"
                  onClick={() => patch({ division: d })}
                  aria-pressed={filters.division === d}
                  className={`h-9 rounded-lg px-3 text-xs font-semibold transition sm:text-sm xl:text-xs 2xl:text-sm ${
                    filters.division === d
                      ? "bg-[#112D4E] text-white"
                      : "border border-[#BFCCE3] bg-white text-[#112D4E] hover:bg-[#F9F7F7]"
                  }`}
                >
                  {d || "All"}
                  {d && summary?.by_division ? ` (${summary.by_division[d] ?? 0})` : ""}
                </button>
              ))}
            </div>

            <div className="w-full xl:w-[22rem] xl:shrink-0 2xl:w-[28rem]">
              <SearchBar
                placeholder="Search invoice no, service, or client..."
                busy={isFetching}
                onSearch={(search) => patch({ search })}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 md:hidden">
            <button
              type="button"
              onClick={() => patch({ sort_status: nextSort(filters.sort_status) })}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#BFCCE3] bg-white px-4 text-sm font-semibold text-[#112D4E] hover:bg-[#F9F7F7]"
            >
              <SortIcon sort={filters.sort_status} /> {sortLabel(filters.sort_status)}
            </button>

            <button
              type="button"
              onClick={() => patch({ sort: filters.sort === "asc" ? "desc" : "asc" })}
              aria-label={orderSortLabel(filters.sort)}
              title={orderSortLabel(filters.sort)}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#BFCCE3] bg-white px-4 text-sm font-semibold text-[#112D4E] hover:bg-[#F9F7F7]"
            >
              Order <OrderSortIcon sort={filters.sort} />
            </button>
          </div>

          <p className="text-[11px] leading-snug text-[#50688C] 2xl:text-xs">
            Set Order in Add / Edit Invoice. Smaller numbers appear first; invoices without Order appear last.
          </p>
        </div>

        {loading && <ListSkeleton />}
        {error && <ListError message={error} />}

        {!loading && !error && data.length === 0 && (
          <ListEmpty
            icon={<Receipt size={28} />}
            title="No invoices found"
            hint="Change the filters or add a new invoice"
          />
        )}

        {!loading && !error && data.length > 0 && (
          <div className={isFetching ? "opacity-60 transition-opacity" : "transition-opacity"}>
            {/* Mobile: kartu */}
            <ul className="divide-y divide-[#DBE2EF] md:hidden">
              {data.map((inv) => (
                <li key={inv.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold text-[#112D4E]">{inv.service_name}</p>
                      <p className="text-xs font-semibold text-[#50688C]">Order: {inv.sort_order ?? "-"}</p>
                      <p className="text-xs text-[#50688C]">
                        {inv.division}
                        {inv.invoice_number ? ` · ${inv.invoice_number}` : ""}
                        {inv.client ? ` · ${inv.client}` : ""}
                      </p>
                    </div>
                    <StatusBadge status={inv.status} />
                  </div>
                  <div className="mt-3">
                    <InvoiceStepper status={inv.status} compact />
                  </div>
                  <p className="mt-2 text-xs text-[#50688C]">
                    <span className="font-semibold text-[#112D4E]">{rupiah(inv.amount)}</span>
                    {" · "}
                    <span className="whitespace-nowrap">Emp Cost {rupiah(inv.employee_cost)}</span>
                    {" · "}
                    <span className="whitespace-nowrap">GM Cost {rupiah(inv.gm_cost)}</span>
                    {inv.service_date && (
                      <>
                        {" · "}
                        <span className="whitespace-nowrap">Service {formatShortDate(inv.service_date)}</span>
                      </>
                    )}
                    {inv.invoice_date && (
                      <>
                        {" · "}
                        <span className="whitespace-nowrap">Submitted {formatShortDate(inv.invoice_date)}</span>
                      </>
                    )}
                  </p>
                  <div className="mt-3 flex">
                    <Actions invoice={inv} onDetail={onDetail} onEdit={onEdit} onDelete={onDelete} />
                  </div>
                </li>
              ))}
            </ul>

            {/* Tablet & desktop: tabel */}
            <div className="hidden w-full overflow-x-auto md:block">
              <Table className="min-w-[860px]">
                <TableHeader>
                  <TableRow className="bg-[#DBE2EF] hover:bg-[#DBE2EF]">
                    <TableHead className={`${th} w-9`}>No</TableHead>
                    <TableHead className={`${th} text-left`}>Service Description</TableHead>
                    <TableHead className={`${th} text-left`}>Invoice No</TableHead>
                    <TableHead className={th} aria-sort={filters.sort === "asc" ? "ascending" : "descending"}>
                      <button type="button" onClick={() => patch({ sort: filters.sort === "asc" ? "desc" : "asc" })}
                        aria-label={orderSortLabel(filters.sort)} title={orderSortLabel(filters.sort)}
                        className="inline-flex items-center gap-1 rounded px-0.5 font-bold hover:text-[#3F72AF] focus-visible:outline-2 focus-visible:outline-[#3F72AF]">
                        Order <OrderSortIcon sort={filters.sort} />
                      </button>
                    </TableHead>
                    <TableHead className={`${th} ${divisionCol}`}>Division</TableHead>
                    <TableHead className={`${th} text-left`}>Client</TableHead>
                    <TableHead className={`${th} text-right`}>
                      Amount
                      <span className="block text-[10px] font-semibold text-[#50688C] min-[1440px]:hidden">Emp / GM Cost</span>
                    </TableHead>
                    <TableHead className={`${th} ${costCol} text-right`}>
                      Employees
                      <br />
                      Cost
                    </TableHead>
                    <TableHead className={`${th} ${costCol} text-right`}>
                      GM
                      <br />
                      Cost
                    </TableHead>
                    <TableHead className={th}>
                      Submitted
                      <br />
                      Date
                    </TableHead>
                    <TableHead
                      className={th}
                      aria-sort={
                        filters.sort_status === "asc" ? "ascending" : filters.sort_status === "desc" ? "descending" : "none"
                      }
                    >
                      <button
                        type="button"
                        onClick={() => patch({ sort_status: nextSort(filters.sort_status) })}
                        title={sortLabel(filters.sort_status)}
                        className="inline-flex items-center gap-1 rounded px-0.5 font-bold hover:text-[#3F72AF] focus-visible:outline-2 focus-visible:outline-[#3F72AF]"
                      >
                        Status <SortIcon sort={filters.sort_status} />
                      </button>
                    </TableHead>
                    <TableHead className={th}>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((inv, i) => (
                    <InvoiceRow
                      key={inv.id}
                      invoice={inv}
                      number={offset + i + 1}
                      onDetail={onDetail}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>

            <Pagination meta={meta} unit="invoice" onChange={(page) => setFilters((f) => ({ ...f, page }))} />
          </div>
        )}
      </div>
    </div>
  );
};

export default TableInvoice;
