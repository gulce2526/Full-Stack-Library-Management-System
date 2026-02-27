// src/components/LoginModal.jsx
import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api';
import './LoginModal.css';

const LoginModal = ({ isOpen, onClose, setToken }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();

    if (!isOpen) return null;

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setIsSubmitting(true);

        try {
            // 1. Backend'e git
            const response = await axios.post(`${API_BASE_URL}${API_ENDPOINTS.AUTH.LOGIN}`, {
                email,
                password
            });

            // 2. Token'ı al
            const { access_token } = response.data;

            // 3. Token'ı kaydet (App.jsx haberdar olsun)
            localStorage.setItem('token', access_token);
            if (setToken) {
                setToken(access_token);
            }

            // 4. Kapat
            onClose();
            navigate('/');

        } catch (err) {
            console.error(err);
            setError('Login Failed. Please check email/password.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <button className="close-btn" onClick={onClose}>✕</button>
                <h2 className="modal-title">Welcome Back</h2>
                <form onSubmit={handleLogin}>
                    <div className="input-group">
                        <label>Email Address</label>
                        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                    <div className="input-group">
                        <label>Password</label>
                        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                    </div>
                    {error && <div className="error-message">{error}</div>}
                    <button type="submit" className="btn-submit" disabled={isSubmitting}>
                        {isSubmitting ? 'Signing In...' : 'SIGN IN'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default LoginModal;