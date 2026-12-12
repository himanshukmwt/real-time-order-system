import { Link, useNavigate } from 'react-router-dom';
import { Package, ShoppingCart, Store } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const { id, name, price, stock, category, imageUrl, restaurant } = product;
  const outOfStock = stock <= 0;
  const isClosed = restaurant?.isOpen === false;
  const canOrder = !isAuthenticated || user?.role === 'USER';

  const numericPrice = Number(price || 0);
  const formattedPrice =
    numericPrice % 1 === 0 ? numericPrice.toString() : numericPrice.toFixed(2);

  const handleAddToCart = async () => {
    if (isClosed || outOfStock) return;
    if (!isAuthenticated) {
      toast.error('Please log in to add items to your cart');
      navigate('/login');
      return;
    }
    try {
      await addItem(id, 1);
    } catch {
      // Error toast is shown by CartContext
    }
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
      {/* Owner-uploaded Product Image */}
      <Link
        to={`/products/${id}`}
        className="relative block h-56 sm:h-60 overflow-hidden bg-gray-100"
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Package className="h-16 w-16 text-gray-300" />
          </div>
        )}

        {/* Category badge */}
        {category && (
          <span className="absolute top-3 left-3 rounded-full bg-white/95 backdrop-blur-sm px-3 py-1 text-xs font-semibold text-gray-800 shadow-sm">
            {category}
          </span>
        )}

        {/* Closed badge */}
        {isClosed && (
          <span className="absolute top-3 right-3 rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
            Closed
          </span>
        )}

        {/* Out-of-stock overlay */}
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45">
            <span className="rounded-lg bg-white px-3.5 py-1.5 text-sm font-bold text-gray-900">
              Out of Stock
            </span>
          </div>
        )}
      </Link>

      {/* Info */}
      <div className="flex flex-1 flex-col p-6">
        {restaurant?.name && (
          <p className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-gray-500">
            <Store className="h-4 w-4 text-[#dc5318] shrink-0" />
            <span className="truncate">{restaurant.name}</span>
          </p>
        )}

        <Link to={`/products/${id}`} className="group-hover:text-[#dc5318] transition-colors">
          <h3 className="text-xl font-bold text-gray-900 line-clamp-1">{name}</h3>
        </Link>

        <div className="mt-3.5 flex items-center justify-between">
          <span className="text-2xl font-extrabold text-gray-900">₹{formattedPrice}</span>
          <span
            className={`text-sm font-semibold ${
              outOfStock ? 'text-red-600' : stock <= 5 ? 'text-amber-600' : 'text-emerald-600'
            }`}
          >
            {outOfStock ? 'Unavailable' : stock <= 5 ? `Only ${stock} left` : 'Available'}
          </span>
        </div>

        <div className="mt-5">
          {canOrder ? (
            <button
              onClick={handleAddToCart}
              disabled={outOfStock || isClosed}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#dc5318] px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#c24612] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingCart className="h-4 w-4" />
              {isClosed ? 'Closed' : outOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>
          ) : (
            <Link
              to={`/products/${id}`}
              className="inline-flex w-full items-center justify-center rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              View Details
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
