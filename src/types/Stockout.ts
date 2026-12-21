// types/Transaction.ts
export type Division = "INC-PMR" | "INC-ER" | "GA";
export type Position = "Supervisor" | "Technician" | "Foreman";
export type EmployeeStatus = "active" | "inactive";

export type TransactionResult = {
  id: number;
  transaction_number: string;
  date: string;
  note: string | null;
  employes: {
    id: string;
    division: Division;
    position: Position;
    status: EmployeeStatus;
    given_items_count: number;
  };
  user_id: {
    id: number;
    name: string;
    email: string;
  };
};

// Response POST /stock-out (TransactionResource di backend)
export type StockOutResult = {
  id: number;
  transaction_number: string;
  date: string; // contoh: "15 Desember 2026"
  note: string | null;
  employe_name: string | null;
  division: string | null;
  position: string | null;
  barang: string; // nama barang digabung, contoh: "Earplug, Sarung Tangan Kulit"
  total_qty: number;
  total_stock: number;
  items: {
    id: number;
    item_id: number;
    item_name: string | null;
    unit: string | null;
    qty: number;
  }[];
};
