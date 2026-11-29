import { Navigate } from "react-router-dom";
import useMe from "../hooks/useMe";

function RecyclerOnly({ children }) {
    const { user, loading } = useMe();

    if (loading) return null;

    if (!user) return <Navigate to="/login" />;
    if (user.role !== "recycler") return <Navigate to="/dashboard" />;
    if (!user.email_verified) return <Navigate to="/dashboard" />;

    return children;
}

export default RecyclerOnly;