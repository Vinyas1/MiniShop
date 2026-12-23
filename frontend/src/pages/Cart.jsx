
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../axios";
import Navbar from "../components/Navbar";

export default function Cart() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [showCheckout, setShowCheckout] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);

  const [checkout, setCheckout] = useState({
    full_name: "",
    address: "",
    phone: ""
  });

  useEffect(() => {
    const load = async () => {
      try {
        const r = await api.get("cart/");
        setItems(r.data);
      } catch {
        setError("Unable to fetch cart items.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const remove = async (id) => {
    setError("");

    try {
      await api.delete(`cart/${id}/`);
      setItems(prev => prev.filter(x => x.id !== id));
    } catch {
      setError("Unable to delete cart item.");
    }
  };

  const change = async (id, quantity) => {
    if (quantity < 1) return;

    setError("");

    try {
      const r = await api.put(`cart/update/${id}/`, {
        quantity
      });

      setItems(prev =>
        prev.map(x => x.id === id ? r.data : x)
      );
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Unable to update quantity."
      );
    }
  };

  const total = useMemo(
    () => items.reduce(
      (sum, x) =>
        sum + Number(x.product.price) * x.quantity,
      0
    ),
    [items]
  );

  const placeOrder = async (e) => {
    e.preventDefault();

    if (placingOrder) return;

    setError("");
    setPlacingOrder(true);

    try {
      const response = await api.post(
        "checkout/",
        checkout
      );

      setOrderSuccess(response.data);
      setItems([]);
      setShowCheckout(false);

    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Unable to place order. Please try again."
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <>
      <Navbar />

      <main className="container">
        <header className="heading">
          <div>
            <h1>Shopping cart</h1>
            <p className="muted">
              Review your selected products.
            </p>
          </div>

          <Link
            className="button secondary"
            to="/products"
          >
            Continue shopping
          </Link>
        </header>

        {error && (
          <p className="error">{error}</p>
        )}

        {orderSuccess ? (
          <section className="empty">
            <h2>Order placed successfully!</h2>

            <p>
              Order ID: #{orderSuccess.id}
            </p>

            <p>
              Total: ₹
              {Number(
                orderSuccess.total_amount
              ).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              })}
            </p>

            <p>
              Payment method: Cash on Delivery
            </p>

            <p className="muted">
              Your order has been placed successfully.
            </p>

            <Link
              className="button primary"
              to="/products"
            >
              Continue shopping
            </Link>
          </section>
        ) : loading ? (
          <p>Loading cart...</p>
        ) : items.length === 0 ? (
          <section className="empty">
            <h2>Your cart is empty</h2>

            <p className="muted">
              Add a product to get started.
            </p>

            <Link
              className="button primary"
              to="/products"
            >
              Browse products
            </Link>
          </section>
        ) : (
          <>
            <div className="cart-list">
              {items.map(x => (
                <article
                  className="cart-item"
                  key={x.id}
                >
                  <div>
                    <h2>{x.product.name}</h2>

                    <p className="muted">
                      ₹
                      {Number(
                        x.product.price
                      ).toLocaleString("en-IN")}
                      {" "}each
                    </p>

                    <p className="muted">
                      Subtotal: ₹
                      {(
                        Number(x.product.price) *
                        x.quantity
                      ).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div className="cart-actions">
                    <div className="quantity">
                      <button
                        className="button light"
                        disabled={
                          x.quantity <= 1 ||
                          placingOrder
                        }
                        onClick={() =>
                          change(
                            x.id,
                            x.quantity - 1
                          )
                        }
                      >
                        −
                      </button>

                      <strong>
                        {x.quantity}
                      </strong>

                      <button
                        className="button light"
                        disabled={placingOrder}
                        onClick={() =>
                          change(
                            x.id,
                            x.quantity + 1
                          )
                        }
                      >
                        +
                      </button>
                    </div>

                    <button
                      className="button danger"
                      disabled={placingOrder}
                      onClick={() =>
                        remove(x.id)
                      }
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <section className="total">
              <span>Total</span>

              <strong>
                ₹
                {total.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}
              </strong>
            </section>
            <p></p>
            <section className="checkout">
              {!showCheckout ? (
                <button
                  className="button primary"
                  onClick={() =>
                    setShowCheckout(true)
                  }
                >
                  Proceed to Checkout
                </button>
              ) : (
                <form onSubmit={placeOrder}>
                  <h2>Checkout</h2>

                  <p className="muted">
                    Payment method:
                    Cash on Delivery
                  </p>

                  <input
                    type="text"
                    placeholder="Full name"
                    required
                    maxLength={150}
                    value={checkout.full_name}
                    onChange={(e) =>
                      setCheckout({
                        ...checkout,
                        full_name: e.target.value
                      })
                    }
                  />

                  <textarea
                    placeholder="Delivery address"
                    required
                    value={checkout.address}
                    onChange={(e) =>
                      setCheckout({
                        ...checkout,
                        address: e.target.value
                      })
                    }
                  />

                  <input
                    type="tel"
                    placeholder="Phone number"
                    required
                    pattern="\+?[0-9]{10,15}"
                    value={checkout.phone}
                    onChange={(e) =>
                      setCheckout({
                        ...checkout,
                        phone: e.target.value
                      })
                    }
                  />

                  <button
                    className="button primary"
                    type="submit"
                    disabled={placingOrder}
                  >
                    {placingOrder
                      ? "Placing order..."
                      : "Place Order"}
                  </button>

                  <button
                    className="button secondary"
                    type="button"
                    disabled={placingOrder}
                    onClick={() =>
                      setShowCheckout(false)
                    }
                  >
                    Cancel
                  </button>
                </form>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
