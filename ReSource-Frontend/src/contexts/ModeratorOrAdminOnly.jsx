import { Navigate } from "react-router-dom";
import useMe from "../hooks/useMe";


function ModeratorOnly({ children }) {
    const { user, loading } = useMe();

    if (loading) return null;

    if (!user) return <Navigate to="/login" />;
    if (user.role !== "moderator") return <Navigate to="/dashboard" />;

    return children;
}

function AdminOnly({ children }) {
    const { user, loading } = useMe();

    if (loading) return null;

    if (!user) return <Navigate to="/login" />;
    if (user.role !== "admin") return <Navigate to="/dashboard" />;

    return children;
}

function ModeratorOrAdminOnly({ children }) {
    const { user, loading } = useMe();

    if (loading) return null;

    if (!user) return <Navigate to="/login" />;
    if (user.role !== "moderator" && user.role !== "admin") return <Navigate to="/dashboard" />;

    return children;
}

export { ModeratorOnly, AdminOnly, ModeratorOrAdminOnly };