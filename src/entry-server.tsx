import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter, Routes, Route, Outlet } from "react-router";
import App from "./App.tsx";
import { fixedServicePages } from "./fixedServicePages.ts";
import { Statystyka } from "./statystyka/Statystyka.tsx";
import { RegulaminPage } from "./RegulaminPage.tsx";
import { PolitykaPrywatnosciPage } from "./PolitykaPrywatnosciPage.tsx";
import { KontaktPage } from "./KontaktPage.tsx";
import { Nav } from "./Nav.tsx";
import { Footer } from "./Footer.tsx";
import { LangProvider } from "./lang/LangContext.tsx";
import type { Lang } from "./lang/LangContext.tsx";

export { seoRoutes, buildHead, buildSitemap } from "./seo.ts";

function Layout() {
  return (
    <>
      <Nav />
      <Outlet />
      <Footer />
    </>
  );
}

export function render(url: string, lang: Lang = "pl"): string {
  return renderToString(
    <StrictMode>
      <LangProvider lang={lang}>
        <StaticRouter location={url}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<App />} />
              {fixedServicePages.map((page) => (
                <Route
                  key={page.path}
                  path={page.path}
                  element={<App key={page.path} fixedPage={page} />}
                />
              ))}
              <Route path="/statystyka" element={<Statystyka />} />
              <Route path="/regulamin" element={<RegulaminPage />} />
              <Route
                path="/polityka-prywatnosci"
                element={<PolitykaPrywatnosciPage />}
              />
              <Route path="/kontakt" element={<KontaktPage />} />
              <Route path="/en" element={<App />} />
              <Route path="/en/statystyka" element={<Statystyka />} />
              <Route path="/en/regulamin" element={<RegulaminPage />} />
              <Route
                path="/en/polityka-prywatnosci"
                element={<PolitykaPrywatnosciPage />}
              />
              <Route path="/en/kontakt" element={<KontaktPage />} />
            </Route>
          </Routes>
        </StaticRouter>
      </LangProvider>
    </StrictMode>,
  );
}
