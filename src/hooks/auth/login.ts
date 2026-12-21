import { isAxiosError } from "axios";
import { AxiosInstance } from "@/lib/axios";
import { useState } from "react";
import { useNavigate } from "react-router";
import { homePathFor, toRoles } from "@/lib/navigation";

export const UseLogin = () => {
  const [error, SetError] = useState("");
  const [loading, SetLoading] = useState(false);
  const navigate = useNavigate();
  const [email, SetEmail] = useState("");
  const [password, SetPassword] = useState("");

  const HandleLogin = async (payload1: string, payload2: string) => {
    try {
      SetLoading(true);
      SetError("");
      // coba login
      const response = await AxiosInstance.post("login", {
        email: payload1,
        password: payload2,
      });

      const {token, user} = response.data.data;

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user)); // simpan user (isi role & permission)
      // arahkan ke halaman pertama yang boleh dibuka role ini (service -> invoice, sales -> sales)
      navigate(homePathFor(toRoles(user?.roles)) ?? "/", { replace: true });
      //   jika login berhasil, maka reset state email dan password
      SetEmail("");
      SetPassword("");
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status === 401) {
        SetError("Incorrect email or password");
      } else if (status === 403) {
        SetError("You do not have access");
      } else {
        SetError(error instanceof Error ? error.message : "Login failed");
      }
    } finally {
      SetLoading(false);
    }
  };

  return {
    error,
    loading,
    HandleLogin,
    email,
    SetEmail,
    password,
    SetPassword,
  };
};
