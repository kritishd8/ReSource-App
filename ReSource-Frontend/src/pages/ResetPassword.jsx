import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import "../styles/pages/_signup.scss";
import api from "../hooks/api";

import { HugeiconsIcon } from '@hugeicons/react';
import { ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons';

import { useToast } from "../contexts/ToastContext";

function ResetPassword() {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const token = params.get("token");

    const { showToast } = useToast();


    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [visible, setVisible] = useState(false);
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setVisible(true);
        if (!token) {
            navigate("/login");
        }
    }, [token, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (password !== confirm) {
            showToast("Passwords do not match", "error");
            return;
        }

        setLoading(true);

        try {
            const { data } = await api.post(
                `/auth/reset-password?token=${token}`,
                {
                    newPassword: password,
                }
            );

            showToast({
                message: data.message,
                type: "success"
            })
            
            navigate("/login");
        } catch (err) {
            showToast({
                message: err.response?.data?.message || "Reset failed",
                type: "error"
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Navbar variant="minimal" />

            <section className={`smooth-appear ${visible ? "show signup" : "signup"}`}>
                <div className="signup__container">
                    <div className="signup__left">
                        <h2 className="signup__title">Reset Password</h2>

                        <form className="signup__form" onSubmit={handleSubmit}>
                            <div className="signup__row">
                                <div className="signup__row-input__group password-group">
                                    <label>New Password</label>

                                    <div className="password-wrapper">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            className="input"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            required
                                        />

                                        <button
                                            type="button"
                                            className="password-toggle"
                                            onClick={() => setShowPassword(v => !v)}
                                        >
                                            <HugeiconsIcon
                                                icon={showPassword ? ViewOffSlashIcon : ViewIcon}
                                                color="currentColor"
                                                strokeWidth="2"
                                                className="hugeicons-icon"
                                            />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="signup__row">
                                <div className="signup__row-input__group password-group">
                                    <label>Confirm Password</label>

                                    <div className="password-wrapper">
                                        <input
                                            type={showConfirmPassword ? "text" : "password"}
                                            className="input"
                                            value={confirm}
                                            onChange={(e) => setConfirm(e.target.value)}
                                            required
                                        />

                                        <button
                                            type="button"
                                            className="password-toggle"
                                            onClick={() => setShowConfirmPassword(v => !v)}
                                        >
                                            <HugeiconsIcon
                                                icon={showConfirmPassword ? ViewOffSlashIcon : ViewIcon}
                                                color="currentColor"
                                                strokeWidth="2"
                                                className="hugeicons-icon"
                                            />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="cta-group">
                                <button
                                    type="submit"
                                    className="signup__btn"
                                    disabled={loading}
                                >
                                    {loading ? "Resetting..." : "Reset Password"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </section>
        </>
    );
}

export default ResetPassword;