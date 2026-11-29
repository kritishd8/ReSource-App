import { Navigate } from "react-router-dom";
import useMe from "../hooks/useMe";

function UserOnly({ children }) {
    const { user, loading } = useMe();

    if (loading) return null;

    if (!user) return <Navigate to="/login" />;
    if (user.role !== "user") return <Navigate to="/recycler/dashboard" />;

    return children;
}

export default UserOnly;