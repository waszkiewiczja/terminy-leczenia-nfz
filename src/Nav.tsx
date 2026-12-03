import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useLang, useT } from "./lang/LangContext";
import { fixedServicePages } from "./fixedServicePages.ts";

// GitHub Pages redirects paths without a trailing slash (301).
const withSlash = (path: string) => (path.endsWith("/") ? path : `${path}/`);

export const Nav: React.FC = () => {
  const lang = useLang();
  const t = useT();
  const location = useLocation();
  const prefix = lang === "en" ? "/en" : "";
  const isFixedServicePage = fixedServicePages.some(
    (page) => withSlash(page.path) === withSlash(location.pathname),
  );
  const switchHref = withSlash(
    lang === "pl"
      ? "/en" +
          (location.pathname === "/" || isFixedServicePage
            ? ""
            : location.pathname)
      : location.pathname.replace(/^\/en/, "") || "/",
  );

  return (
    <nav className="app-nav">
      <NavLink
        to={lang === "en" ? "/en/" : "/"}
        end
        reloadDocument={isFixedServicePage}
        className={({ isActive }) =>
          "app-nav-link" + (isActive ? " active" : "")
        }
      >
        {t.navTerminy}
      </NavLink>
      <NavLink
        to={`${prefix}/statystyka/`}
        className={({ isActive }) =>
          "app-nav-link" + (isActive ? " active" : "")
        }
      >
        {t.navStatystyki}
      </NavLink>
      <a href={switchHref} className="app-nav-link lang-switch">
        {lang === "en" && switchHref === "/"
          ? "Terminy Leczenia NFZ"
          : t.langSwitch}
      </a>
    </nav>
  );
};
