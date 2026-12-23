import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Auth from './pages/Auth.jsx';
import Feed from './pages/Feed.jsx';

export default function App() {
  const { user, loading, logout } = useAuth();
  return (
    <>
      <nav>
        <strong>Social Feed</strong>
        {user ? (
          <span>Hi, {user.name} <button className="secondary sm" onClick={logout}>Logout</button></span>
        ) : (
          <span><Link to="/login">Login</Link><Link to="/register">Register</Link></span>
        )}
      </nav>
      <main>
        <Routes>
          <Route path="/" element={loading ? <p className="muted">Loading...</p> : user ? <Feed /> : <Navigate to="/login" replace />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
