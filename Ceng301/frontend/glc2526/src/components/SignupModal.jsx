// src/components/SignupModal.jsx
import React, { useState } from 'react';
import axios from 'axios';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api';
import './SignupModal.css';

const SignupModal = ({ isOpen, onClose, onSwitchToLogin }) => {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        phone_num: "",
        address: ""
    });

    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!isOpen) return null;

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);

        try {
            await axios.post(
                `${API_BASE_URL}${API_ENDPOINTS.AUTH.REGISTER}`,
                formData
            );
            setSuccess(true);
            setTimeout(() => {
                onClose();
                if (onSwitchToLogin) onSwitchToLogin();
            }, 2000);

        } catch (err) {
            setError(err.response?.data?.detail || "Registration failed.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (success) {
        return (
            <div className="modal-overlay">
                <div className="modal-content success-box">
                    <span className="success-icon">🎉</span>
                    <h2>Registration Successful!</h2>
                    <p>Redirecting to login...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <button className="close-btn" onClick={onClose}>✕</button>

                <h2>Join the Library</h2>

                <form onSubmit={handleSignup}>
                    <div className="input-group">
                        <label>Full Name</label>
                        <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Gandalf" required />
                    </div>

                    <div className="input-group">
                        <label>Email Address</label>
                        <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="abc@def.com" required />
                    </div>

                    <div className="input-group">
                        <label>Password</label>
                        <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Create password" required />
                    </div>

                    <div className="input-group">
                        <label>Phone</label>
                        <input type="text" name="phone_num" value={formData.phone_num} onChange={handleChange} placeholder="+90 555..." />
                    </div>

                    <div className="input-group">
                        <label>Address</label>
                        <input type="text" name="address" value={formData.address} onChange={handleChange} placeholder="adress" />
                    </div>

                    {error && <div className="error-message">{error}</div>}

                    <button type="submit" className="btn-submit" disabled={isSubmitting}>
                        {isSubmitting ? 'Creating Account...' : 'CREATE ACCOUNT'}
                    </button>
                </form>

                <p className="switch-text">
                    Already a member?
                    <span className="switch-link" onClick={onSwitchToLogin}> Login here</span>
                </p>
            </div>
        </div>
    );
};

export default SignupModal;