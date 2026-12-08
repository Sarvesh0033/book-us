import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  CreditCard,
  Lock,
  Mail,
  Shield,
  User,
} from "lucide-react";
import {
  login,
  register,
  requestRegistrationOtp,
  verifyRegistrationOtp,
} from "../api/auth";
import logo from "../assets/logo.png";
import { authPageStyles as s } from "../assets/dummyStyles";

export default function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState(
    location.pathname === "/register" ? "register" : "login",
  );
  const [form, setForm] = useState({
    name: "",
    businessName: "",
    email: "",
    emailOtp: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpSentTo, setOtpSentTo] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);

  const isRegister = mode === "register";

  useEffect(() => {
    if (localStorage.getItem("token")) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const interval = setInterval(() => {
      setOtpCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [otpCooldown]);

  const handleChange = async (event) => {
    const { name, value } = event.target;

    if (name === "emailOtp") {
      const digitsOnly = value.replace(/\D/g, "").slice(0, 6);
      setForm((prev) => ({ ...prev, emailOtp: digitsOnly }));
      if (otpVerified) setOtpVerified(false);

      if (digitsOnly.length === 6 && form.email) {
        try {
          await verifyRegistrationOtp({
            email: form.email,
            emailOtp: digitsOnly,
          });
          setOtpVerified(true);
          setMessage("Email verified successfully.");
        } catch (error) {
          setOtpVerified(false);
          setMessage(error.response?.data?.message || "Invalid OTP");
        }
      }
      return;
    }

    if (name === "email") {
      setOtpVerified(false);
      setOtpSentTo("");
    }

    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const sendOtp = async () => {
    if (!form.email) {
      setMessage("Enter your email first");
      return;
    }

    setOtpLoading(true);
    setMessage("");

    try {
      const { data } = await requestRegistrationOtp(form.email);
      setOtpSentTo(form.email.trim().toLowerCase());
      setOtpCooldown(30);
      setMessage(data.message || "Verification code sent to your email");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Could not send verification code",
      );
    } finally {
      setOtpLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const { data } = isRegister
        ? await register(form)
        : await login({ email: form.email, password: form.password });

      localStorage.setItem("token", data.token);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          (isRegister ? "Could not create account" : "Could not log in"),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={s.pageBg}>
      <div className={s.gridContainer}>
        {/* Left: brand intro */}
        <section className={s.brandSection}>
          <div className={s.logoRow}>
            <img src={logo} alt="BookUs" className={s.logoImg} />
            <span className={s.brandName}>BookUs</span>
          </div>

          <h1 className={s.mainHeading}>
            Smart booking for modern
            <span className={s.gradientText}>creators.</span>
          </h1>
          <p className={s.subtitle}>
            Accept online appointments, collect payments, sync Google Calendar,
            and manage your payouts from one clean workspace.
          </p>

          <div className={s.featureGrid}>
            <div className={s.featureCard}>
              <div className={s.featureIconWrapPurple}>
                <CalendarDays className={s.featureIconPurple} />
              </div>
              <div>
                <h3 className={s.featureTitle}>Instant Slots</h3>
                <p className={s.featureDesc}>
                  Share your booking link and fill your calendar.
                </p>
              </div>
            </div>

            <div className={s.featureCard}>
              <div className={s.featureIconWrapEmerald}>
                <CreditCard className={s.featureIconEmerald} />
              </div>
              <div>
                <h3 className={s.featureTitle}>Fast Payouts</h3>
                <p className={s.featureDesc}>
                  Track earnings and request bank withdrawals.
                </p>
              </div>
            </div>

            <div className={s.featureCard}>
              <div className={s.featureIconWrapAmber}>
                <Shield className={s.featureIconAmber} />
              </div>
              <div>
                <h3 className={s.featureTitle}>OTP Verified</h3>
                <p className={s.featureDesc}>
                  Prevent spam with verified customer emails.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Right: auth form */}
        <section className={s.formCard}>
          <h2 className={s.formHeading}>
            {isRegister ? "Create account" : "Welcome back"}
          </h2>
          <p className={s.formSubtitle}>
            {isRegister
              ? "Set up your business in minutes"
              : "Log in to manage your bookings"}
          </p>

          <form onSubmit={handleSubmit} className={s.form}>
            {isRegister && (
              <>
                <div>
                  <label className={s.inputLabel}>Name</label>
                  <div className={s.inputWrapper}>
                    <User className={s.inputIcon} />
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Your full name"
                      className={s.inputField}
                    />
                  </div>
                </div>

                <div>
                  <label className={s.inputLabel}>Business Name</label>
                  <div className={s.inputWrapper}>
                    <Building2 className={s.inputIcon} />
                    <input
                      name="businessName"
                      value={form.businessName}
                      onChange={handleChange}
                      placeholder="Your business name"
                      className={s.inputField}
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className={s.inputLabel}>Email</label>
              <div className={s.inputWrapper}>
                <Mail className={s.inputIcon} />
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className={s.inputField}
                />
              </div>
            </div>

            {isRegister && (
              <div className={s.otpContainer}>
                <label className={s.otpLabel}>Email verification code</label>
                <div className={s.otpGrid}>
                  <input
                    name="emailOtp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={form.emailOtp}
                    onChange={handleChange}
                    className={s.otpField}
                    placeholder="Enter 6-digit code"
                    autoComplete="one-time-code"
                    pattern="[0-9]*"
                  />
                  {otpVerified ? (
                    <button
                      type="button"
                      disabled
                      className={s.otpVerifiedButton}
                    >
                      <BadgeCheck className={s.otpVerifiedIcon} />
                      Verified
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={sendOtp}
                      disabled={otpLoading || !form.email || otpCooldown > 0}
                      className={s.otpButton}
                    >
                      {otpLoading
                        ? "Sending..."
                        : otpCooldown > 0
                          ? `Resend code (${otpCooldown}s)`
                          : otpSentTo === form.email.trim().toLowerCase()
                            ? "Resend code"
                            : "Send code"}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div>
              <label className={s.inputLabel}>Password</label>
              <div className={s.inputWrapper}>
                <Lock className={s.inputIcon} />
                <input
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className={s.inputField}
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className={s.submitBtn}>
              {loading
                ? "Please wait..."
                : isRegister
                  ? "Create account"
                  : "Log in"}
              <ArrowRight className={s.submitIcon} />
            </button>

            {message && <p className={s.message}>{message}</p>}
          </form>

          <button
            type="button"
            onClick={() => {
              setMode(isRegister ? "login" : "register");
              setMessage("");
            }}
            className={s.toggleMode}
          >
            {isRegister
              ? "Already have an account? Log in"
              : "Need an account? Register"}
          </button>
        </section>
      </div>

      <div className={s.footerLinks}>
        <Link to="/privacy-policy" className={s.footerLink}>
          Privacy Policy
        </Link>
        <Link to="/terms-of-service" className={s.footerLink}>
          Terms of Service
        </Link>
        <Link to="/admin/login" className={s.footerLink}>
          Admin Login
        </Link>
      </div>
    </div>
  );
}
