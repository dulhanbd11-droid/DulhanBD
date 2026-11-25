import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { DataProvider } from './context/DataContext';
import { MainLayout } from './components/MainLayout';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetails from './pages/ProductDetails';
import AdLandingPage from './pages/AdLandingPage';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import PrivacyPolicy from './pages/PrivacyPolicy';
import ReturnPolicy from './pages/ReturnPolicy';
import Contact from './pages/Contact';
import OrderTracking from './pages/OrderTracking';
import Login from './pages/Login';
import Signup from './pages/Signup';
import { ProtectedRoute } from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import GlobalSettings from './components/GlobalSettings';
import { ErrorBoundary } from './components/ErrorBoundary';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <ErrorBoundary>
      <HelmetProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <DataProvider>
                <GlobalSettings />
                <Router>
                  <ScrollToTop />
                  <Routes>
                    {/* Distraction-free standalone Meta Ad Landing Pages */}
                    <Route path="/lp/:slug" element={<AdLandingPage />} />

                    {/* Main storefront & user/admin routes */}
                    <Route path="/" element={<MainLayout />}>
                      <Route index element={<Home />} />
                      <Route path="shop" element={<Shop />} />
                      <Route path="product/:slugOrId" element={<ProductDetails />} />
                      <Route path="product/:legacySlug/:id" element={<ProductDetails />} />
                      <Route path="blog" element={<Blog />} />
                      <Route path="blog/:id" element={<BlogPost />} />
                      <Route path="privacy" element={<PrivacyPolicy />} />
                      <Route path="return" element={<ReturnPolicy />} />
                      <Route path="contact" element={<Contact />} />
                      <Route path="tracking" element={<OrderTracking />} />
                      <Route path="cart" element={<Cart />} />
                      <Route path="checkout" element={<Checkout />} />
                      <Route
                        path="dashboard"
                        element={
                          <ProtectedRoute>
                            <Dashboard />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="admin"
                        element={
                          <ProtectedRoute requireAdmin={true}>
                            <AdminDashboard />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="login" element={<Login />} />
                      <Route path="signup" element={<Signup />} />
                      <Route path="*" element={<NotFound />} />
                    </Route>
                  </Routes>
                </Router>
                <Toaster position="bottom-right" />
              </DataProvider>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </HelmetProvider>
    </ErrorBoundary>
  );
}
