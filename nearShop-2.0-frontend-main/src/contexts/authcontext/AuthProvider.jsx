import {
    createContext,
    useState,
    useEffect
} from "react";

import { LINKS } from "../../constants/LinksUtility";
import axios from "axios";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(true);

    const userId = user?.userId ?? user?.id ?? null;

    const isAuthenticated = !loading && !!user;

    useEffect(() => {

        axios.get(`${LINKS.API_BASE_URL}/auth/getUserRole`, {
            withCredentials: true
        })
        .then(res => {

            setUser(res.data);

            console.log("[AUTH] User loaded", {
                userId: res.data?.userId ?? res.data?.id,
                role: res.data?.role
            });

        })
        .catch(error => {

            setUser(null);

            console.error(
                "[AUTH] Authentication failed",
                error.response?.status
            );

        })
        .finally(() => {

            setLoading(false);

        });

    }, []);

    useEffect(() => {

        console.log("[AUTH] State changed", {
            isAuthenticated,
            userId,
            loading
        });

    }, [isAuthenticated, userId, loading]);

    return (

        <AuthContext.Provider
            value={{
                user,
                setUser,
                loading,
                userId,
                isAuthenticated
            }}
        >

            {children}

        </AuthContext.Provider>

    );
};