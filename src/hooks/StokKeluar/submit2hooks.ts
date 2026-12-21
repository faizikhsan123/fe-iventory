import { useState } from "react";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { isAxiosError } from "axios";
import { AxiosInstance } from "@/lib/axios";
import { translateServerMessage } from "@/lib/serverMessages";
import type { StockOut } from "@/schemas/StockOut";
import type { StockOutResult } from "@/types/Stockout";

const MySwal = withReactContent(Swal);

// Simpan stock out dalam SATU request ke POST /stock-out.
// Backend menyimpan header transaksi + semua barang sekaligus:
// kalau ada satu barang yang stoknya kurang, tidak ada data yang tersimpan.
const useSubmitStockKeluar = () => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<StockOutResult | null>(null);

  const submit = async (values: StockOut) => {
    setSubmitting(true);
    setError("");

    try {
      const response = await AxiosInstance.post("/stock-out", {
        employes_id: Number(values.employes_id),
        date: values.date, // format "2026-12-15"
        note: values.note,
        items: values.items.map((item) => ({
          items_id: Number(item.items_id),
          qty: item.qty,
        })),
      });

      const transaction = response.data.data as StockOutResult;
      setResult(transaction);
      MySwal.fire("Success!", "Stock-out transaction saved successfully.", "success");
      return transaction;
    } catch (err) {
      let message = "Failed to save stock-out transaction";
      if (isAxiosError(err)) {
        const resData = err.response?.data;
        if (resData?.errors) {
          message = (Object.values(resData.errors).flat() as unknown[])
            .map((m) => translateServerMessage(String(m)))
            .join(", ");
        } else if (resData?.message) {
          message = translateServerMessage(resData.message);
        }
      }
      setError(message);
      MySwal.fire("Failed!", message, "error");
      return null;
    } finally {
      setSubmitting(false);
    }
  };

  return { submit, submitting, error, result };
};

export default useSubmitStockKeluar;
