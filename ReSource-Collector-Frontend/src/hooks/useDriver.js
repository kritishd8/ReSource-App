import { useState, useEffect } from "react";
import api from "./api";

export default function useDriver() {
    const [driver, setDriver] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchDriver = async () => {
        setIsLoading(true);
        try {
            const res = await api.get("/driver/me");
            setDriver(res.data.driver);
            setError(null);
        } catch (err) {
            setDriver(null);
            setError(err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchDriver();
    }, []);

    // Expose refetch and setDriver for optimistic updates
    return { driver, isLoading, error, refetch: fetchDriver };
}
