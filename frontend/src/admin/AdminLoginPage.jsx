import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { adminLogin } from "../api/admin";
import logo from "../assets/logo.png";
import { adminLoginPageStyles as s } from "../assets/dummyStyles";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (localStorage.getItem("adminToken")) {
      navigate("/admin", { replace: true });
    }
  }, [navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const { data } = await adminLogin(form);
      localStorage.setItem("adminToken", data.token);
      navigate("/admin", { replace: true });
    } catch (error) {
      setMessage(error.response?.data?.message || "Invalid admin credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={s.pageContainer}>
      <div className={s.card}>
        <div className={s.leftPanel}>
          <div className={s.leftContent}>
            <div className={s.leftLogoRow}>
              <img src={logo} alt="BookUs" className={s.leftLogoImg} />
            </div>
            <p className={s.leftEyebrow}>Platform Administration</p>
            <h1 className={s.leftHeading}>
              Control{" "}
              <span className={s.leftHeadingAccent}>BookUs</span> operations.
            </h1>
            <p className={s.leftDescription}>
              Monitor platform revenue, review provider accounts, and approve or
              reject payout withdrawals.
            </p>
          </div>
        </div>

        <div className={s.rightPanel}>
          <h2 className={s.formTitle}>Admin Sign In</h2>
          <p className={s.formSubtitle}>
            Enter your platform administrator credentials to continue.
          </p>

          {message && <div className={s.messageBox}>{message}</div>}

          <form onSubmit={handleSubmit} className={s.form}>
            <div>
              <label className={s.inputLabel}>Admin Email</label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="admin@bookus.local"
                className={s.textInput}
              />
            </div>

            <div>
              <label className={s.inputLabel}>Password</label>
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                className={s.textInput}
              />
            </div>

            <button type="submit" disabled={loading} className={s.submitButton}>
              {loading ? "Signing in..." : "Sign in to Admin"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              to="/"
              className="text-xs font-semibold text-slate-400 hover:text-slate-700"
            >
              Back to BookUs app
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
