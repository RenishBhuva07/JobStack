import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowRight, Download } from "lucide-react";
import { JobStackLogo } from "../common/JobStackLogo";
import { ThemeToggle } from "../common/ThemeToggle";
import "./Navbar.css";

interface NavbarProps {
  currentView: "home" | "tools" | "submit";
  onNavigate: (view: "home" | "tools" | "submit", category?: string) => void;
  showInstallAction?: boolean;
  isInstalling?: boolean;
  onInstallClick?: () => void;
}

export default function Navbar({
  currentView,
  onNavigate,
  showInstallAction = false,
  isInstalling = false,
  onInstallClick,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const hamburgerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const closeMenuAndRestoreFocus = useCallback(() => {
    setMenuOpen(false);
    hamburgerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMenuAndRestoreFocus();
      }
    };

    const handleResize = () => {
      if (window.innerWidth > 768) {
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);

    return () => {
      document.body.style.overflow =
        previousOverflow === "hidden" ? "" : previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [menuOpen, closeMenuAndRestoreFocus]);

  const handleNavClick = (view: "home" | "tools" | "submit", hash?: string) => {
    setMenuOpen(false);
    onNavigate(view);
    if (hash) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  };

  return (
    <nav id="navbar" className={`navbar ${scrolled ? "navbar--scrolled" : ""}`}>
      <div className="container navbar__inner">
        {/* Logo */}
        <JobStackLogo
          size="md"
          id="nav-logo"
          onClick={() => handleNavClick("home")}
        />

        {/* Desktop Nav */}
        <ul className="navbar__links" id="nav-links">
          <li>
            <button
              className={`navbar__link ${currentView === "home" ? "active" : ""}`}
              onClick={() => handleNavClick("home")}
              aria-current={currentView === "home" ? "page" : undefined}
            >
              Home
            </button>
          </li>
          <li>
            <button
              className={`navbar__link ${currentView === "tools" ? "active" : ""}`}
              id="nav-tools"
              onClick={() => handleNavClick("tools")}
              aria-current={currentView === "tools" ? "page" : undefined}
            >
              Job Tools
            </button>
          </li>
          <li>
            <button
              className="navbar__link"
              id="nav-about"
              onClick={() => handleNavClick("home", "about")}
            >
              About
            </button>
          </li>
        </ul>

        <div className="navbar__actions">
          {showInstallAction && onInstallClick && (
            <button
              type="button"
              className="navbar__install-btn"
              id="nav-install-btn"
              onClick={onInstallClick}
              disabled={isInstalling}
              aria-label="Install JobStack app"
            >
              <Download size={15} aria-hidden="true" />
              <span>Install App</span>
            </button>
          )}
          <ThemeToggle id="nav-theme-toggle" />
          <button
            className="navbar__cta"
            id="nav-cta"
            onClick={() => handleNavClick("tools")}
          >
            <span>Explore Tools</span>
            <ArrowRight size={15} />
          </button>
        </div>

        {/* Hamburger */}
        <button
          ref={hamburgerRef}
          className={`navbar__hamburger ${menuOpen ? "open" : ""}`}
          id="nav-hamburger"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {/* Mobile Menu Backdrop & Drawer */}
      {menuOpen && (
        <>
          <div
            className="navbar__mobile-backdrop"
            aria-hidden="true"
            onClick={closeMenuAndRestoreFocus}
          />
          <div
            className="navbar__mobile-menu"
            id="mobile-menu"
            role="region"
            aria-label="Mobile navigation"
          >
            <button
              className={currentView === "home" ? "active" : ""}
              onClick={() => handleNavClick("home")}
              aria-current={currentView === "home" ? "page" : undefined}
            >
              Home
            </button>
            <button
              className={currentView === "tools" ? "active" : ""}
              onClick={() => handleNavClick("tools")}
              aria-current={currentView === "tools" ? "page" : undefined}
            >
              Job Tools
            </button>
            <button onClick={() => handleNavClick("home", "about")}>About</button>
            {showInstallAction && onInstallClick && (
              <button
                type="button"
                className="navbar__mobile-install"
                id="mobile-nav-install-btn"
                disabled={isInstalling}
                onClick={() => {
                  setMenuOpen(false);
                  onInstallClick();
                }}
              >
                <Download size={16} aria-hidden="true" />
                <span>Install App</span>
              </button>
            )}
            <div className="navbar__mobile-theme">
              <ThemeToggle showLabel id="mobile-nav-theme-toggle" />
            </div>
          </div>
        </>
      )}
    </nav>
  );
}
