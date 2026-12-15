import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Store,
  Package,
  ClipboardList,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Clock,
  XCircle,
  CheckCircle2,
  ImageOff,
  ChevronLeft,
  ChevronRight,
  Lock
} from 'lucide-react';
import api from '../../api/axios';

const emptyProductForm = {
  name: '',
  category: '',
  price: '',
  stock: '',
  description: '',
  imageUrl: '',
};

const ORDER_STATUS_STYLES = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  PAYMENT_CONFIRMED: 'bg-blue-100 text-blue-800',
  PREPARING: 'bg-orange-100 text-orange-800',
  OUT_FOR_DELIVERY: 'bg-purple-100 text-purple-800',
  DELIVERED: 'bg-green-100 text-green-800',
  FAILED: 'bg-red-100 text-red-800',
  CANCELLED: 'bg-gray-100 text-gray-800',
};

export default function OwnerDashboard() {
  const [activeTab, setActiveTab] = useState('settings');
  const [restaurant, setRestaurant] = useState(null);
  const [loadingRestaurant, setLoadingRestaurant] = useState(true);

  // Restaurant edit form
  const [settingsForm, setSettingsForm] = useState({
    name: '',
    description: '',
    imageUrl: '',
    isOpen: true,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Products state
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(emptyProductForm);
  const [savingProduct, setSavingProduct] = useState(false);

  // Orders state
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loadingOrders, setLoadingOrders] = useState(false);

  const fetchRestaurant = useCallback(async () => {
    setLoadingRestaurant(true);
    try {
      const { data } = await api.get('/owner/restaurant');
      const rest = data.data.restaurant;
      setRestaurant(rest);
      setSettingsForm({
        name: rest.name ?? '',
        description: rest.description ?? '',
        imageUrl: rest.imageUrl ?? '',
        isOpen: Boolean(rest.isOpen),
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load restaurant');
    } finally {
      setLoadingRestaurant(false);
    }
  }, []);

  const fetchProducts = useCallback(async (restaurantId) => {
    if (!restaurantId) return;
    setLoadingProducts(true);
    try {
      const { data } = await api.get(`/products?restaurantId=${encodeURIComponent(restaurantId)}`);
      setProducts(data?.data?.products || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const fetchOrders = useCallback(async (page = 1) => {
    setLoadingOrders(true);
    try {
      const { data } = await api.get(`/owner/orders?page=${page}&limit=10`);
      setOrders(data?.data?.orders || []);
      setPagination(data?.data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    fetchRestaurant();
  }, [fetchRestaurant]);

  useEffect(() => {
    if (activeTab === 'products' && restaurant?.status === 'APPROVED') {
      fetchProducts(restaurant.id);
    }
    if (activeTab === 'orders') {
      fetchOrders(1);
    }
  }, [activeTab, restaurant, fetchProducts, fetchOrders]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!settingsForm.name.trim()) {
      toast.error('Restaurant name is required');
      return;
    }

    setSavingSettings(true);
    try {
      const { data } = await api.patch('/owner/restaurant', {
        name: settingsForm.name.trim(),
        description: settingsForm.description.trim() || null,
        imageUrl: settingsForm.imageUrl.trim() || null,
        isOpen: settingsForm.isOpen,
      });
      setRestaurant(data.data.restaurant);
      toast.success(data.message || 'Restaurant updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update restaurant');
    } finally {
      setSavingSettings(false);
    }
  };

  const openCreateProduct = () => {
    setEditingProductId(null);
    setProductForm(emptyProductForm);
    setShowProductForm(true);
  };

  const openEditProduct = (product) => {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name ?? '',
      category: product.category ?? '',
      price: product.price ?? '',
      stock: product.stock ?? '',
      description: product.description ?? '',
      imageUrl: product.imageUrl ?? '',
    });
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!productForm.name.trim()) {
      toast.error('Product name is required');
      return;
    }
    if (!productForm.price || Number(productForm.price) <= 0) {
      toast.error('Price must be greater than 0');
      return;
    }
    if (productForm.stock === '' || Number(productForm.stock) < 0) {
      toast.error('Stock must be 0 or greater');
      return;
    }

    // Do NOT send restaurantId; backend derives it from the authenticated OWNER
    const payload = {
      name: productForm.name.trim(),
      category: productForm.category.trim() || null,
      price: Number(productForm.price),
      stock: Number(productForm.stock),
      description: productForm.description.trim() || null,
      imageUrl: productForm.imageUrl.trim() || null,
    };

    setSavingProduct(true);
    try {
      if (editingProductId) {
        await api.put(`/products/${editingProductId}`, payload);
        toast.success('Product updated successfully');
      } else {
        await api.post('/products', payload);
        toast.success('Product created successfully');
      }
      setShowProductForm(false);
      setEditingProductId(null);
      setProductForm(emptyProductForm);
      if (restaurant?.id) fetchProducts(restaurant.id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    try {
      await api.delete(`/products/${product.id}`);
      toast.success('Product deleted successfully');
      if (restaurant?.id) fetchProducts(restaurant.id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete product');
    }
  };

  if (loadingRestaurant) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <Store className="mx-auto h-12 w-12 text-gray-300 mb-3" />
        <h2 className="text-xl font-semibold text-gray-900">Restaurant not found</h2>
      </div>
    );
  }

  const isApproved = restaurant.status === 'APPROVED';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{restaurant.name}</h1>
          <p className="text-sm text-gray-500">Manage your restaurant, menu items, and incoming orders</p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              restaurant.isOpen ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}
          >
            {restaurant.isOpen ? 'Open' : 'Closed'}
          </span>
        </div>
      </div>

      {/* Status Banner */}
      {restaurant.status === 'PENDING' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-900">Your restaurant is under review</p>
            <p className="text-sm text-amber-700 mt-0.5">
              You can update your restaurant details now. Adding products will be enabled once an
              admin approves your restaurant.
            </p>
          </div>
        </div>
      )}

      {restaurant.status === 'REJECTED' && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3">
          <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-900">Application Rejected</p>
            <p className="text-sm text-red-700 mt-0.5">
              Reason: {restaurant.rejectionReason || 'No reason provided.'}
            </p>
          </div>
        </div>
      )}

      {isApproved && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 flex items-center gap-2 text-sm text-green-800">
          <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
          <span>Your restaurant is approved and visible to customers.</span>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200 flex gap-6">
        {[
          { key: 'settings', label: 'Restaurant', icon: Store },
          { key: 'products', label: 'Products', icon: Package },
          { key: 'orders', label: 'Orders', icon: ClipboardList },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors ${
              activeTab === key
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="card p-6 max-w-2xl space-y-5">
          <h2 className="text-lg font-semibold text-gray-900">Restaurant Details</h2>

          <div>
            <label htmlFor="rest-name" className="block text-sm font-medium text-gray-700 mb-1">
              Restaurant Name
            </label>
          <div className='relative'>
            <input
              id="rest-name"
              type="text"
              readOnly
              value={restaurant.name}
              onChange={(e) => setSettingsForm((p) => ({ ...p, name: e.target.value }))}
              className="input-field cursor-not-allowed"
            />
            <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            </div>
          </div>

          <div>
            <label htmlFor="rest-desc" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="rest-desc"
              rows={3}
              value={settingsForm.description}
              onChange={(e) => setSettingsForm((p) => ({ ...p, description: e.target.value }))}
              className="input-field"
              placeholder="Describe your restaurant..."
            />
          </div>

          <div>
            <label htmlFor="rest-img" className="block text-sm font-medium text-gray-700 mb-1">
              Image URL
            </label>
            <input
              id="rest-img"
              type="text"
              value={settingsForm.imageUrl}
              onChange={(e) => setSettingsForm((p) => ({ ...p, imageUrl: e.target.value }))}
              className="input-field"
              placeholder="https://example.com/restaurant.jpg"
            />
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settingsForm.isOpen}
              onChange={(e) => setSettingsForm((p) => ({ ...p, isOpen: e.target.checked }))}
              className="rounded border-gray-300 text-brand-600 focus:ring-brand-500 h-4 w-4"
            />
            <span className="text-sm font-medium text-gray-700">
              Restaurant is open for orders
            </span>
          </label>

          <button type="submit" disabled={savingSettings} className="btn-primary">
            {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Changes
          </button>
        </form>
      )}

      {/* Products Tab */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Your Menu Products</h2>
            <button
              onClick={openCreateProduct}
              disabled={!isApproved}
              className="btn-primary"
              title={!isApproved ? 'Restaurant must be approved to add products' : undefined}
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          </div>

          {!isApproved && (
            <div className="card p-6 text-sm text-gray-600">
              Product creation and public listing are disabled until your restaurant is approved.
            </div>
          )}

          {showProductForm && isApproved && (
            <form onSubmit={handleSaveProduct} className="card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-gray-900">
                  {editingProductId ? 'Edit Product' : 'New Product'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <input
                    type="text"
                    value={productForm.category}
                    onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={productForm.price}
                    onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stock *</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    required
                    value={productForm.stock}
                    onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
                <input
                  type="text"
                  value={productForm.imageUrl}
                  onChange={(e) => setProductForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))}
                  className="input-field"
                />
              </div>

              <div className="flex gap-3">
                <button type="submit" disabled={savingProduct} className="btn-primary">
                  {savingProduct && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingProductId ? 'Update Product' : 'Create Product'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {isApproved && (
            <div className="card overflow-hidden">
              {loadingProducts ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
                </div>
              ) : products.length === 0 ? (
                <div className="p-10 text-center text-sm text-gray-500">
                  No products yet. Add your first menu item above.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                        <th className="px-4 py-3 font-medium">Product</th>
                        <th className="px-4 py-3 font-medium">Category</th>
                        <th className="px-4 py-3 font-medium">Price</th>
                        <th className="px-4 py-3 font-medium">Stock</th>
                        <th className="px-4 py-3 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {products.map((product) => (
                        <tr key={product.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {product.imageUrl ? (
                                <img
                                  src={product.imageUrl}
                                  alt={product.name}
                                  className="h-10 w-10 rounded-lg object-cover"
                                />
                              ) : (
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100">
                                  <ImageOff className="h-5 w-5 text-gray-400" />
                                </div>
                              )}
                              <span className="font-medium text-gray-900">{product.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-600">{product.category || '—'}</td>
                          <td className="px-4 py-3 font-medium text-gray-900">
                            ${Number(product.price).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-gray-700">{product.stock}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => openEditProduct(product)}
                                className="rounded-lg p-2 text-gray-500 hover:bg-brand-50 hover:text-brand-600"
                                title="Edit"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(product)}
                                className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Orders Tab (Read-Only) */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Restaurant Orders</h2>

          {loadingOrders ? (
            <div className="card flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
            </div>
          ) : orders.length === 0 ? (
            <div className="card p-10 text-center text-sm text-gray-500">
              No orders received yet.
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {orders.map((order) => (
                  <div key={order.id} className="card p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          Order #{order.id.slice(0, 8)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(order.createdAt).toLocaleString()}
                          {order.customer?.name ? ` • Customer: ${order.customer.name}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            ORDER_STATUS_STYLES[order.status] || 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {order.status}
                        </span>
                        <span className="text-base font-bold text-gray-900">
                          ${Number(order.totalAmount).toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <ul className="divide-y divide-gray-100 text-sm">
                      {(order.items || []).map((item) => (
                        <li key={item.id} className="flex items-center justify-between py-2">
                          <span className="text-gray-700">
                            {item.product?.name || 'Item'} × {item.quantity}
                          </span>
                          <span className="font-medium text-gray-900">
                            ${Number(item.subtotal ?? item.unitPrice * item.quantity).toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <p className="text-sm text-gray-500">
                    Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => fetchOrders(pagination.page - 1)}
                      disabled={pagination.page <= 1}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Prev
                    </button>
                    <button
                      onClick={() => fetchOrders(pagination.page + 1)}
                      disabled={pagination.page >= pagination.totalPages}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
