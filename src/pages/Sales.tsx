import { Handshake } from "lucide-react";
import Navbar from "@/components/Navbar";
import SambutanComponent from "@/components/SambutanCoomponent";
import { ListEmpty } from "@/components/common/ListStates";

// Placeholder: modul Sales belum ada. Route & menu sudah disiapkan untuk role sales/admin/office.
const SalesPage = () => (
  <div>
    <Navbar title="Sales" />

    <SambutanComponent paragraf1="Sales" paragraf2="Sales activities and quotations" />

    <div className="mt-4 overflow-hidden rounded-lg border border-[#DBE2EF] bg-white shadow-[0_2px_10px_rgb(17,45,78,0.06)] sm:rounded-xl">
      <ListEmpty
        icon={<Handshake size={28} />}
        title="Coming soon"
        hint="The Sales module is under development and will be available here."
      />
    </div>
  </div>
);

export default SalesPage;
