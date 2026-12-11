import { useEffect, useState } from 'react';
import { BrowserRouter as Router, useLocation, Routes, Route, Navigate } from 'react-router-dom';

import NotFound from './pages/NotFound';
import Navbar, { routes } from './components/Navbar';
import { LEGACY_TOOL_REDIRECTS } from './config/routes';
// import EVERYTHING_BURGER from './pages/EVERYTHING_BURGER';
import { EPageNames } from './utils/types';

import BlogPost from './futureItems/BlogPost';
import Login from './components/Auth/Login';
import ForgotPassword from './components/Auth/ForgotPassword';
import ResetPassword from './components/Auth/ResetPassword';
import Register from './components/Auth/Register';
import { AuthProvider, useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage/LandingPage';
import ToolsDirectory from './pages/ToolsDirectory/ToolsDirectory';
import EVERYTHING_BURGER from './pages/EVERYTHING_BURGER';

import Payment from './pages/Payment';
import Terms from './pages/Terms';
import Footer from './components/Footer';
import Pricing from './pages/Pricing';
import EndFreeTrial from './pages/EndFreeTrial';
import UpgradeAfterTrial from './pages/UpgradeAfterTrial';
import Completion from './pages/Completion';



import React, { Suspense } from 'react';


const SitePlanDesigner = React.lazy(() => import('./pages/SiteplanDesigner/SitePlanDesigner'));
const CutFillCalculator = React.lazy(() => import('./pages/CutFillCalculator/CutFillCalculator'));
const TopologyAnalysis = React.lazy(() => import('./pages/TopologyAnalysis/TopologyAnalysis'));
const SubdivisionGenerator = React.lazy(() => import('./pages/SubdivisionGenerator/SubdivisionGenerator'));
const Stipple = React.lazy(() => import('./pages/Stipple/Stipple'));



import './App.css'
import { PopupProvider } from './context/PopupContext';
import PageMeta from './components/PageMeta';
import { TRIAL_DAYS } from './utils/constants';

function LegacyToolRedirect({ to }: { to: string }) {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search}${hash}`} replace />;
}

export function AppRouter() {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

 
  const handleWindowSizeChange = () => {
    setIsMobile(window.innerWidth <= 768);
  }

  useEffect(() => {
    window.addEventListener('resize', handleWindowSizeChange);
    return () => {
      window.removeEventListener('resize', handleWindowSizeChange);
    }
  }, []);



  // const [isPaid, setIsPaid] = useState(false);
  const [freeAccessExpired, setFreeAccessExpired] = useState(false);

  useEffect(() => {
    let firstVisitDate = localStorage.getItem("firstVisitDate");

    if (!firstVisitDate) {
      firstVisitDate = new Date().toISOString();
      localStorage.setItem("firstVisitDate", firstVisitDate);
    }
    const firstVisit = new Date(firstVisitDate).getTime();
    const currentDate = new Date().getTime();
    const daysSinceFirstVisit = (currentDate - firstVisit) / (1000 * 60 * 60 * 24);

    if (daysSinceFirstVisit > TRIAL_DAYS) {
      setFreeAccessExpired(true);
    }

    // ✅ Check if user has paid
    // if (localStorage.getItem("isPaid") === "true") {
    //   // setIsPaid(true);
    // }
  }, []);


  function Children() {
    const { user, authLoading } = useAuth();

    const hasFullAccess = user?.is_paid
      || (user ? user.free_access_expired !== true : !freeAccessExpired);

    const expiredTrialPage = user && !user.is_paid
      ? <UpgradeAfterTrial />
      : <EndFreeTrial />;

    if (authLoading) {
      return null;
    }

    return (
      hasFullAccess ? (
        <div className="land-calculator-container">
          {/* Navigation Links */}
          <Navbar />

          {/* Route Definitions */}
          <Suspense fallback={<div>Loading...</div>}>

            <Routes>
              <Route path={routes.HOME} element={<LandingPage />} />
              <Route path={routes.TOOLS} element={<ToolsDirectory />} />
              {Object.entries(LEGACY_TOOL_REDIRECTS).map(([from, to]) => (
                <Route key={from} path={from} element={<LegacyToolRedirect to={to} />} />
              ))}

              <Route path={routes.RESIDENTIAL_DEVELOPMENT} element={<EVERYTHING_BURGER page={EPageNames.RESIDENTIAL_DEVELOPMENT} isMobile={isMobile} />} />
              <Route path={routes.INDUSTRIAL_DEVELOPMENT} element={<EVERYTHING_BURGER page={EPageNames.INDUSTRIAL_DEVELOPMENT} isMobile={isMobile} />} />
              <Route path={routes.COMMERCIAL_DEVELOPMENT} element={<EVERYTHING_BURGER page={EPageNames.COMMERCIAL_DEVELOPMENT} isMobile={isMobile} />} />
              <Route path={routes.MULTIFAMILY_DEVELOPMENT} element={<EVERYTHING_BURGER page={EPageNames.MULTIFAMILY_DEVELOPMENT} isMobile={isMobile} />} />
              <Route path={routes.MULTIFAMILY_ANALYSIS} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.MULTIFAMILY_ANALYSIS} />} />
              <Route path={routes.INDUSTRIAL_PROFORMA} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.INDUSTRIAL_PROFORMA} />} />

              <Route path={routes.HOME_MORTGAGE_CALCULATOR} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.HOME_MORTGAGE_CALCULATOR} />} />
              <Route path={routes.MULTI_FAMILY_PRICE_PER_DOOR} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.MULTI_FAMILY_PRICE_PER_DOOR} />} />
              <Route path={routes.HOTEL_PRICE_PER_KEY} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.HOTEL_PRICE_PER_KEY} />} />
              <Route path={routes.INDUSTRIAL_PRICE_PER_SQFT} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.INDUSTRIAL_PRICE_PER_SQFT} />} />

              <Route path={routes.IRR_CALCULATOR} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.IRR_CALCULATOR} />} />
              <Route path={routes.HARD_MONEY_COST_ESTIMATOR} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.HARD_MONEY_COST_ESTIMATOR} />} />
              <Route path={routes.CONSTRUCTION_BUDGET} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.CONSTRUCTION_BUDGET} />} />
              <Route path={routes.WATERFALL} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.WATERFALL_GENERATOR} />} />
              <Route path={routes.CAPITAL_STACK} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.CAPITAL_STACK} />} />
              <Route path={routes.HOUSE_FLIPPING_CALCULATOR} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.HOUSE_FLIPPING_CALCULATOR} />} />
              <Route path={routes.CONSTRUCTION_LOAN_CALCULATOR} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.CONSTRUCTION_LOAN_CALCULATOR} />} />
              <Route path={routes.LEASE_EXPIRY_SCHEDULE} element={<EVERYTHING_BURGER isMobile={isMobile} page={EPageNames.LEASE_EXPIRY_SCHEDULE} />} />

              <Route path={routes.HOW_TO_LAND_FOR_MULTIFAMILY} element={<BlogPost />} />

              <Route path={routes.SITE_PLAN_BUILDER} element={<SitePlanDesigner />} />
              <Route path={routes.CUT_FILL_CALCULATOR} element={<CutFillCalculator />} />
              <Route path={routes.TOPOLOGY_ANALYSIS} element={<TopologyAnalysis />} />
              <Route path={routes.SUBDIVISION_GENERATOR} element={<SubdivisionGenerator />} />

              <Route path={routes.LOGIN} element={<Login />} />
              <Route path={routes.FORGOT_PASSWORD} element={<ForgotPassword />} />
              <Route path={`${routes.RESET_PASSWORD}/:token`} element={<ResetPassword />} />
              <Route path={routes.REGISTER} element={<Register />} />
              <Route path={routes.LANDING_PAGE} element={<LandingPage />} />
              <Route path={routes.END_FREE_TRIAL} element={expiredTrialPage} />
              <Route path={routes.PAYMENT} element={<Payment email={user?.email || ""} showPageLayout />} />
              <Route path={routes.COMPLETION} element={<Completion />} />
              <Route path={routes.SIGN_UP} element={<Pricing />} />
              <Route path={routes.TERMS} element={<Terms />} />
              <Route path={routes.STIPPLE} element={<Stipple />} />

              <Route path="*" element={<NotFound />} />
              {/* <Route path="/contact" element={<Contact />} /> */}
            </Routes>
          </Suspense>

          <Footer />
        </div>

      ) : (
        <div className="land-calculator-container">
          <Navbar />
          <Routes>
            {Object.entries(LEGACY_TOOL_REDIRECTS).map(([from, to]) => (
              <Route key={from} path={from} element={<LegacyToolRedirect to={to} />} />
            ))}
            <Route path="*" element={expiredTrialPage} />
            <Route path={routes.COMPLETION} element={<Completion />} />
            <Route path={routes.HOME} element={<LandingPage />} />
            <Route path={routes.TOOLS} element={<ToolsDirectory />} />
            <Route path={routes.LOGIN} element={<Login />} />
            <Route path={routes.FORGOT_PASSWORD} element={<ForgotPassword />} />
            <Route path={`${routes.RESET_PASSWORD}/:token`} element={<ResetPassword />} />
            <Route path={routes.REGISTER} element={<Register />} />
            <Route path={routes.LANDING_PAGE} element={<LandingPage />} />
            <Route path={routes.TERMS} element={<Terms />} />
            <Route path={routes.PAYMENT} element={<Payment email={user?.email || ""} showPageLayout />} />
            <Route path={routes.SIGN_UP} element={<Pricing />} />
            <Route path={routes.END_FREE_TRIAL} element={expiredTrialPage} />
          </Routes>
          <Footer />
        </div>
      )
    )
  }


  return (
    <Router>
       {/* <FeatureFlagsProvider> */}
      <AuthProvider>
        <PopupProvider>
          <PageMeta />
          <Children />
        </PopupProvider>
      </AuthProvider>
      {/* </FeatureFlagsProvider> */}
    </Router>

  );
}


// export const getTargetUrl = (isLocal: boolean) => isLocal
//   ? `http://app.localhost:${window.location.port}${location.pathname}${location.search}` // Local dev
//   : `https://app.landpricecalculator.com${location.pathname}${location.search}`; // Production

// export const getAppDefaultUrl = (isLocal: boolean) => isLocal
//   ? `http://app.localhost:${window.location.port}` // Local dev
//   : `https://app.landpricecalculator.com`; // Production


export const getTargetUrl = (isLocal: boolean) => isLocal
  ? `http://localhost:${window.location.port}${location.pathname}${location.search}` // Local dev
  : `https://www.landpricecalculator.com${location.pathname}${location.search}`; // Production

export const getAppDefaultUrl = (isLocal: boolean) => isLocal
  ? `http://localhost:${window.location.port}` // Local dev
  : `https://www.landpricecalculator.com`; // Production


export const RedirectToApp = () => {
  const location = useLocation();

  useEffect(() => {
    // Determine if running on localhost
    const isLocal = window.location.hostname === "localhost" || window.location.hostname.endsWith(".localhost");

    // Construct the redirect URL
    const targetUrl = getTargetUrl(isLocal);

    // Redirect to the appropriate subdomain

    window.location.replace(targetUrl);
  }, [location]);

  return null; // No UI needed
};



export function LandingRouter() {
  return (
    <AuthProvider>
      <Router>
        <PageMeta />
        <div className="land-calculator-container">
          <Routes>
            {/* <Route path="/*" element={<RedirectToApp />} /> */}
            <Route path="/*" element={<LandingPage />} />
            {/* <Route path="/" element={<LandingPage />} /> */}
            <Route path={routes.LANDING_PAGE} element={<LandingPage />} />
            <Route path={routes.LOGIN} element={<Login />} />
            <Route path={routes.FORGOT_PASSWORD} element={<ForgotPassword />} />
            <Route path={`${routes.RESET_PASSWORD}/:token`} element={<ResetPassword />} />
            <Route path={routes.REGISTER} element={<Pricing />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}



