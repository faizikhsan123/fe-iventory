import { useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Button } from "../ui/button";
import FormAlert from "../common/FormAlert";
import { toastError, toastSuccess } from "@/lib/toast";
import { useUserActions, type ManagedUser } from "@/hooks/Users/useUsers";

type Props = {
  user: ManagedUser | null; // null = tertutup
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
};

function DeleteUserBody({ user, onClose, onDeleted }: { user: ManagedUser; onClose: () => void; onDeleted: () => void }) {
  const { saving, remove } = useUserActions();
  const [error, setError] = useState("");

  const confirm = async () => {
    setError("");
    const res = await remove(user.id);
    if (!res.ok) {
      // mis. errors.user: akun sendiri / punya riwayat stok / terhubung ke data karyawan
      setError(res.message);
      toastError(res.message);
      return;
    }
    toastSuccess(`User ${user.name} deleted`);
    onClose();
    onDeleted();
  };

  return (
    <>
      <AlertDialogHeader>
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#FDECEA] text-[#B3261E]">
            <TriangleAlert className="h-5 w-5" />
          </div>
          <div className="min-w-0 space-y-1.5 text-left">
            <AlertDialogTitle className="text-lg font-extrabold text-[#112D4E]">Delete user?</AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-[#50688C]">
              The account <b className="text-[#112D4E]">{user.name}</b> ({user.email}) will be deleted and can no
              longer log in. This cannot be undone.
            </AlertDialogDescription>
          </div>
        </div>
      </AlertDialogHeader>

      <FormAlert message={error} />

      <AlertDialogFooter>
        <AlertDialogClose
          disabled={saving}
          render={
            <Button
              variant="outline"
              className="h-11 rounded-lg border-[#BFCCE3] bg-white font-semibold text-[#112D4E] hover:bg-[#DBE2EF]"
            />
          }
        >
          Cancel
        </AlertDialogClose>
        <Button
          type="button"
          onClick={confirm}
          disabled={saving}
          className="h-11 gap-2 rounded-lg bg-[#B3261E] px-5 font-bold text-white hover:bg-[#8C1D18]"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Deleting...
            </>
          ) : (
            "Delete"
          )}
        </Button>
      </AlertDialogFooter>
    </>
  );
}

const DeleteUserDialog = ({ user, onOpenChange, onDeleted }: Props) => (
  <AlertDialog open={user !== null} onOpenChange={onOpenChange}>
    <AlertDialogContent className="w-[calc(100%-1.5rem)] gap-4 rounded-xl border border-[#DBE2EF] bg-white p-5 sm:max-w-md">
      {user && <DeleteUserBody user={user} onClose={() => onOpenChange(false)} onDeleted={onDeleted} />}
    </AlertDialogContent>
  </AlertDialog>
);

export default DeleteUserDialog;
