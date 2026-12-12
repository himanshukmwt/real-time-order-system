import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Utensils, ShoppingBag, Bike, ArrowRight } from 'lucide-react';
import api from '../api/axios';
import ProductCard from '../components/ui/ProductCard';
import Footer from '../components/layout/Footer';
import heroFood from '../assets/hero-food.jpg';

const SkeletonCard = () => (
  <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm animate-pulse">
    <div className="h-56 sm:h-60 bg-gray-200" />
    <div className="p-6 space-y-3">
      <div className="h-4 bg-gray-200 rounded w-1/3" />
      <div className="h-6 bg-gray-200 rounded w-2/3" />
      <div className="h-7 bg-gray-200 rounded w-1/4" />
      <div className="h-12 bg-gray-200 rounded-xl w-full" />
    </div>
  </div>
);

const steps = [
  {
    icon: Utensils,
    title: 'Choose Your Food',
    description: 'Explore restaurants and select your favourite dishes.',
  },
  {
    icon: ShoppingBag,
    title: 'Place Your Order',
    description: 'Add meals to your cart and checkout securely.',
  },
  {
    icon: Bike,
    title: 'Track Your Order',
    description: 'Get real-time updates from preparation to delivery.',
  },
];

export default function Home() {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const { data } = await api.get('/products');
        const products = data?.data?.products || [];
        setFeaturedProducts(products.slice(0, 4));
      } catch {
        setFeaturedProducts([]);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Full-bleed Hero Section */}
      <section className="relative overflow-hidden min-h-[400px] md:min-h-[500px] lg:min-h-[650px] bg-[#fdf3ea] border-b border-orange-100/80 lg:min-h-[460px] flex flex-col lg:flex-row lg:items-center">
        {/* Right full-bleed food image */}
        <div className="relative order-2 lg:order-none lg:absolute lg:inset-y-0 lg:right-0 lg:w-[58%] h-72 sm:h-96 lg:h-full">
          <img
            src={heroFood}
            alt="Freshly prepared burger, fries, pizza and pasta"
            className="h-full w-full object-cover object-center"
          />
          <div className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 w-44 bg-gradient-to-r from-[#fdf3ea] via-[#fdf3ea]/75 to-transparent" />
        </div>

        {/* Left text container */}
        <div className="relative z-10 mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10 py-12 sm:py-16 lg:py-20">
          <div className="lg:w-1/2 space-y-6">
          <p className="text-xl font-semibold text-orange-600 uppercase tracking-wider">
              Fresh Food. Easy Ordering.
            </p>
            <h1 className="text-4xl sm:text-5xl xl:text-[3.5rem] font-extrabold tracking-tight text-gray-900 leading-[1.12]">
              Good Food, Great Mood.
              <br />

            
              <span className="text-[#dc5318]">Delivered to Your Door.</span>
            </h1>
            <p className="text-base sm:text-lg text-gray-600 leading-relaxed max-w-lg">
              Discover your favourite restaurants, order delicious meals and track your food in
              real time.
            </p>
            <div className="pt-3">
              <Link
                to="/products"
                className="inline-flex items-center gap-2.5 rounded-xl bg-[#dc5318] px-7 py-3.5 text-base font-semibold text-white shadow-md transition-all hover:bg-[#c24612] focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
              >
                Explore Menu
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Dishes Section — uses dynamic restaurant-owner uploaded product photos */}
      <section className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10 py-14 sm:py-16">
        <div className="text-center mb-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">Popular Dishes</h2>
          <p className="mt-2 text-base text-gray-500">
            Explore our delicious picks from top restaurants
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : featuredProducts.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-gray-50 py-14 text-center">
            <p className="text-base text-gray-500 mb-4">
              No dishes available right now. Check back soon!
            </p>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 text-base font-semibold text-[#dc5318] hover:text-[#b9410e]"
            >
              Browse Menu
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {featuredProducts.map((product) => (
              <ProductCard key={product._id || product.id} product={product} />
            ))}
          </div>
        )}

        {!loading && featuredProducts.length > 0 && (
          <div className="text-center mt-10">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 text-base font-semibold text-[#dc5318] hover:text-[#b9410e] transition-colors"
            >
              View Full Menu
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        )}
      </section>

      {/* How It Works Section */}
      <section className="bg-[#fdf6ef] border-t border-orange-100/80 mt-auto">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-14 sm:py-16">
          <div className="text-center mb-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">How It Works</h2>
            <p className="mt-2 text-base text-gray-500">
              Your favourite food in three simple steps
            </p>
          </div>

          <div className="flex flex-col md:flex-row items-stretch justify-between gap-5">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="flex flex-1 items-center gap-5">
                  <div className="flex flex-1 items-start gap-4 rounded-2xl border border-orange-100 bg-white p-6 sm:p-7 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-orange-50 text-[#dc5318]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-gray-900">{step.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-gray-500">
                        {step.description}
                      </p>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <ArrowRight className="hidden md:block h-5 w-5 shrink-0 text-gray-400" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
