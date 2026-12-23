import { Link, useNavigate } from "react-router-dom";
export default function Navbar() {
  const navigate = useNavigate();
  const logout = () => { localStorage.removeItem("access"); localStorage.removeItem("refresh"); navigate("/login", { replace: true }); };
  return <nav className="navbar"><Link className="brand" to="/products">MiniShop</Link><div className="nav-links"><Link to="/products">Products</Link><Link to="/cart">My Cart</Link><button className="button danger" onClick={logout}>Logout</button></div></nav>;
}
