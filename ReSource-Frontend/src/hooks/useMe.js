import { useState, useEffect } from "react";

import api from "./api";
import { useLoading } from "../contexts/LoadingContext";

export default function useMe() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { setLoading: setGlobalLoading } = useLoading();

    const fetchUser = async () => {
        setLoading(true);
        setGlobalLoading('auth', true);
        try {
            const res = await api.get("/auth/me");
            setUser(res.data.user);
            if (res.data.user.is_suspended === true) {
                await api.get("/auth/clear-cookie");
            }

            setError(null);
        } catch (err) {
            setUser(null);
            setError(err);
        } finally {
            setLoading(false);
            setGlobalLoading('auth', false);
        }
    };

    useEffect(() => {
        fetchUser();
    }, []);

    return { user, loading, error, refetch: fetchUser };
}
