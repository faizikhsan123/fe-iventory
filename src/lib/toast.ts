import Swal from "sweetalert2";

// Toast kecil di pojok (memakai sweetalert2 yang sudah dipakai project, tanpa library baru).
const Toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
});

export const toastSuccess = (title: string) => void Toast.fire({ icon: "success", title });
export const toastError = (title: string) => void Toast.fire({ icon: "error", title, timer: 5000 });
