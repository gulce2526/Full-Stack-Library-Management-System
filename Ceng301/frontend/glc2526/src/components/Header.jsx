// src/components/Header.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LoginModal from './LoginModal';
import SignupModal from './SignupModal';
import './Header.css';
import logo from '../assets/logo.png';

const Header = ({ toggleSidebar, token, currentUser, handleLogout, setToken, setSearchQuery }) => {
    const navigate = useNavigate();
    const [isLoginOpen, setIsLoginOpen] = useState(false);
    const [isSignupOpen, setIsSignupOpen] = useState(false);
    const [searchInput, setSearchInput] = useState("");

    const openLogin = () => { setIsLoginOpen(true); setIsSignupOpen(false); };
    const openSignup = () => { setIsSignupOpen(true); setIsLoginOpen(false); };

    const handleLogoClick = () => {
        if (setSearchQuery) setSearchQuery("");
        setSearchInput("");
        navigate("/");
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if (setSearchQuery) {
            setSearchQuery(searchInput);
            navigate("/");
        }
    };

    return (
        <>
            <header className="site-header">
                <div className="header-left">
                    <button className="menu-toggle" onClick={toggleSidebar}>☰</button>
                    <div onClick={handleLogoClick} style={{ cursor: 'pointer' }}>
                        <img src={logo} alt="Wizard's Shelf Logo" className="site-logo" />
                    </div>
                </div>

                <form className="search-container" onSubmit={handleSearch}>
                    <input
                        type="text"
                        placeholder="Search books, authors..."
                        className="search-input"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                    <button type="submit" className="search-btn">🔍</button>
                </form>

                <div className="header-right">
                    {token ? (
                        <>
                            {currentUser?.role?.name === 'admin' && (
                                <button className="btn-login" onClick={() => navigate('/admin')}>Admin Panel</button>
                            )}
                            <button className="btn-login" onClick={() => navigate('/profile')}>{currentUser?.name || 'Profile'}</button>
                            <button className="btn-signup" onClick={handleLogout}>Logout</button>
                        </>
                    ) : (
                        <>
                            <button className="btn-login" onClick={openLogin}>Sign In</button>
                            <button className="btn-signup" onClick={openSignup}>Sign Up</button>
                        </>
                    )}
                </div>
            </header>

            {isLoginOpen && (
                <LoginModal
                    isOpen={isLoginOpen}
                    onClose={() => setIsLoginOpen(false)}
                    setToken={setToken}
                />
            )}

            {isSignupOpen && (
                <SignupModal
                    isOpen={isSignupOpen}
                    onClose={() => setIsSignupOpen(false)}
                    onSwitchToLogin={openLogin}
                />
            )}
        </>
    );
};

export default Header;