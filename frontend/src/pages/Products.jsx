import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../axios";
import Navbar from "../components/Navbar";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const r = await api.get("products/");
        setProducts(r.data);
      } catch {
        setError("Unable to fetch products. Please log in again.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return products.filter(
      p => p.name.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
    );
  }, [products, search]);

  const add = async (id) => {
    setMessage("");
    setError("");

    try {
      await api.post("cart/add/", {
        product: id,
        quantity: 1
      });

      setMessage("Product added to cart.");
    } catch (err) {
      setError(err.response?.data?.error || "Unable to add product.");
    }
  };

  return <>
    <Navbar />

    <main className="container">
      <header className="heading">
        <div>
          <h1>Discover products</h1>
          <p className="muted">Find something you'll love.</p>
        </div>

        <Link className="button secondary" to="/cart">
          View cart
        </Link>
      </header>

      <input
        className="search"
        type="search"
        placeholder="Search by name or description..."
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      {search &&
        <button
          className="button light"
          onClick={() => setSearch("")}
        >
          Clear search
        </button>
      }

      {message && <p className="success">{message}</p>}

      {error && <p className="error">{error}</p>}

      {loading ?
        <p>Loading products...</p> :
        <div className="grid">
          {filtered.map(p =>
            <article className="product" key={p.id}>
              {p.image ? (
  <img src={`/media/${p.image.split("/media/").pop().replace(/^\/+/, "")}`} alt={p.name} /> ) : (
  <div className="placeholder">MiniShop</div>
)}

              <div className="product-body">
                <h2>{p.name}</h2>
                <p className="muted">{p.description}</p>

                <div className="product-foot">
                  <strong>₹{Number(p.price).toLocaleString("en-IN")}</strong>

                  <button
                    className="button primary"
                    onClick={() => add(p.id)}
                  >
                    Add to cart
                  </button>
                </div>
              </div>
            </article>
          )}
        </div>
      }

      {!loading && filtered.length === 0 &&
        <p className="empty">No products found.</p>
      }
    </main>
  </>;
}