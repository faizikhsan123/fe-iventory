import { useCallback, useState } from "react";
import Navbar from "@/components/Navbar";
import SambutanComponent from "@/components/SambutanCoomponent";
import TableUsers from "@/components/Users/TableUsers";
import UserFormDialog from "@/components/Users/UserFormDialog";
import ResetPasswordDialog from "@/components/Users/ResetPasswordDialog";
import DeleteUserDialog from "@/components/Users/DeleteUserDialog";
import { useAuth } from "@/hooks/auth/useAuth";
import { useRoleOptions, type ManagedUser } from "@/hooks/Users/useUsers";

// Manajemen User (khusus admin; dijaga RoleGuard lewat src/lib/navigation.ts).
const UsersPage = () => {
  const { user: me } = useAuth();
  const roles = useRoleOptions();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [resetting, setResetting] = useState<ManagedUser | null>(null);
  const [deleting, setDeleting] = useState<ManagedUser | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((u: ManagedUser) => {
    setEditing(u);
    setFormOpen(true);
  }, []);

  const currentUserId = me?.id ?? null;

  return (
    <div>
      <Navbar title="User Management" />

      <SambutanComponent
        paragraf1="User Management"
        paragraf2="Create accounts, assign roles, and reset passwords"
        button="+ Add User"
        onclick={openCreate}
      />

      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        user={editing}
        isSelf={editing !== null && editing.id === currentUserId}
        roles={roles}
        onSuccess={refresh}
      />

      <ResetPasswordDialog user={resetting} onOpenChange={(o) => !o && setResetting(null)} />

      <DeleteUserDialog user={deleting} onOpenChange={(o) => !o && setDeleting(null)} onDeleted={refresh} />

      <TableUsers
        refreshKey={refreshKey}
        roles={roles}
        currentUserId={currentUserId}
        onEdit={openEdit}
        onResetPassword={setResetting}
        onDelete={setDeleting}
      />
    </div>
  );
};

export default UsersPage;
