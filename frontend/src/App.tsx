import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Admin from "./pages/Admin";
import Docs from "./pages/Docs";
import Home from "./pages/Home";
import Lab from "./pages/Lab";
import Room from "./pages/Room";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/room/:code" element={<Room />} />
        <Route path="/lab" element={<Lab />} />
        <Route path="/docs" element={<Docs />} />
        <Route path="/docs/:slug" element={<Docs />} />
        <Route path="/oscar" element={<Admin />} />
        <Route path="/admin" element={<Navigate to="/oscar" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
