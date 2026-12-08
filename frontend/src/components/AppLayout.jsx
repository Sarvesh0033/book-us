import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, X } from 'lucide-react';
import { getMe } from '../api/auth';
import logo from '../assets/logo.png';
import hexagonLogo from '../assets/Hexagon Logo.png';
import { appLayoutStyles as s } from '../assets/dummyStyles';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/services', label: 'Services' },
  { to: '/availability', label: 'Availability' },
  { to: '/bookings', label: 'Bookings' },
  { to: '/payments', label: 'Payments' },
  { to: '/profile', label: 'Profile' },
];

export default function AppLayout({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef(null);
  const hasToken = Boolean(localStorage.getItem('token'));

  useEffect(() => {
    if (!hasToken) return;
    let active = true;

    getMe()
      .then(({ data }) => {
        if (active && data?.user) {
          setUser(data.user);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [hasToken]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setMenuOpen(false);
    setMobileOpen(false);
    navigate('/auth');
  };

  const displayName = user?.businessName || user?.name || 'Account';
  const avatarInitial = displayName.slice(0, 1).toUpperCase();

  return (
    <div className={s.container}>
      <header className={s.header}>
        <div className={s.headerInner}>
          <Link to="/dashboard" className={s.logoLink}>
            <img src={logo} alt="BookUs" className={s.logoImg} />
            <span className={s.logoText}>BookUs</span>
          </Link>

          <nav className={s.navDesktop}>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  isActive ? s.navLinkActive : s.navLinkInactive
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className={s.rightSection}>
            {hasToken ? (
              <div className={s.accountMenu} ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className={s.avatarButton}
                >
                  <span className={s.avatarCircle}>{avatarInitial}</span>
                  <span className={s.displayName}>{displayName}</span>
                  <ChevronDown
                    className={`${s.chevron} ${menuOpen ? s.chevronOpen : ''}`}
                  />
                </button>

                {menuOpen && (
                  <div className={s.dropdown}>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className={s.logoutButton}
                    >
                      <LogOut className={s.logoutIcon} />
                      Log out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/auth" className={s.loginLink}>
                Log in
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className={s.mobileMenuButton}
              aria-label="Toggle navigation"
            >
              <span className={s.srOnly}>Open main menu</span>
              {mobileOpen ? (
                <X className={s.mobileMenuIcon} />
              ) : (
                <Menu className={s.mobileMenuIcon} />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className={s.mobileNav}>
            <div className={s.mobileNavInner}>
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    isActive ? s.mobileNavLinkActive : s.mobileNavLinkInactive
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className={s.main}>{children}</main>

      <footer className={s.footerBrandSection}>
        <div className={s.footerCard}>
          <div className={s.footerCardTop}>
            <div className={s.footerBrandMark}>
              <img src={logo} alt="BookUs" className={s.footerMiniLogo} />
              <span className={s.footerBrandName}>BookUs</span>
            </div>
          </div>

          <div className={s.footerRule} />

          <div className={s.footerBottom}>
            <div className={s.footerLegalGroup}>
              <span className={s.footerCopyright}>
                © {new Date().getFullYear()} BookUs. All rights reserved.
              </span>
              <div className={s.footerLinks}>
                <Link to="/privacy-policy" className={s.footerLink}>
                  Privacy Policy
                </Link>
                <span className={s.footerSeparator}>·</span>
                <Link to="/terms-of-service" className={s.footerLink}>
                  Terms of Service
                </Link>
                <span className={s.footerSeparator}>·</span>
                <Link to="/admin/login" className={s.footerLink}>
                  Admin
                </Link>
              </div>
            </div>

            <div className={s.footerCreditWrapper}>
              <a
                href="https://hexagondigitalservices.com"
                target="_blank"
                rel="noreferrer"
                className={s.footerCreditLink}
              >
                <img
                  src={hexagonLogo}
                  alt="Hexagon Digital Services"
                  className={s.footerCreditLogo}
                />
                <span className={s.footerCreditText}>
                  Built by{' '}
                  <span className={s.footerCreditName}>
                    Hexagon Digital Services
                  </span>
                </span>
              </a>
            </div>
          </div>
        </div>

        <div className={s.footerWatermarkWrapper} aria-hidden="true">
          <span className={s.footerLogoWatermark}>BookUs</span>
        </div>
      </footer>
    </div>
  );
}
