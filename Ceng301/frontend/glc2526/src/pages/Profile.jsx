// src/pages/Profile.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Profile.css';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api';

const Profile = ({ currentUser, token }) => {
    const navigate = useNavigate();

    // --- STATE TANIMLAMALARI ---
    const [rentals, setRentals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState(null);

    // Profil Düzenleme Modu için State'ler
    const [isEditing, setIsEditing] = useState(false);
    const [userInfo, setUserInfo] = useState({
        address: '',
        phone_num: ''
    });

    // --- FETCH DATA ---
    useEffect(() => {
        if (currentUser) {
            setUserInfo({
                address: currentUser.address || '',
                phone_num: currentUser.phone_num || ''
            });
        }
        fetchRentals();
    }, [currentUser, token]);

    const fetchRentals = async () => {
        if (!token) {
            console.log('❌ No token available');
            setLoading(false);
            return;
        }

        try {
            console.log('🔄 Fetching rentals...');
            const response = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.RENTALS.MY_RENTALS}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log("✅ Rentals data received:", response.data);

            // Log each rental's image URL
            response.data.forEach((rental, index) => {
                console.log(`📚 Rental ${index + 1} - ${rental.book?.name}:`);
                console.log(`   Image URL: ${rental.book?.image_url}`);
            });

            setRentals(response.data);
        } catch (err) {
            console.error("❌ Rental fetch error:", err);
            console.error("Error details:", err.response?.data);

            if (err.response?.status === 401) {
                setMessage({
                    type: 'error',
                    text: 'Session expired. Please log in again.'
                });
                setTimeout(() => {
                    localStorage.removeItem('token');
                    window.location.href = '/';
                }, 2000);
            }
        } finally {
            setLoading(false);
        }
    };

    // Helper function to get the correct image URL
    const getImageUrl = (imageUrl) => {
        if (!imageUrl) return 'https://placehold.co/150x200?text=No+Image';
        // If it's already a full URL (starts with http), return as is
        if (imageUrl.startsWith('http')) return imageUrl;
        // Otherwise, prepend the API base URL
        return `${API_BASE_URL}${imageUrl}`;
    };

    // --- (PUT /users/me) ---
    const handleUpdateProfile = async () => {
        try {
            await axios.put(
                `${API_BASE_URL}/users/me`,
                {
                    address: userInfo.address,
                    phone_num: userInfo.phone_num
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            setMessage({ type: 'success', text: 'Profile updated successfully!' });
            setIsEditing(false);

            setTimeout(() => setMessage(null), 3000);

        } catch (err) {
            setMessage({ type: 'error', text: 'Failed to update profile.' });
            setTimeout(() => setMessage(null), 3000);
        }
    };

    // --- (POST /rentals/{id}/return) ---
    const handleReturnBook = async (rentalId) => {
        try {
            await axios.post(
                `${API_BASE_URL}${API_ENDPOINTS.RENTALS.RETURN(rentalId)}`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
            );

            setMessage({ type: 'success', text: 'Book returned successfully!' });

            setRentals(prev => prev.map(item =>
                item.id === rentalId
                    ? { ...item, is_returned: true, return_date: new Date().toISOString() }
                    : item
            ));

            setTimeout(() => setMessage(null), 3000);

        } catch (err) {
            const errorMsg = err.response?.data?.detail || "Return failed.";
            setMessage({ type: 'error', text: errorMsg });
            setTimeout(() => setMessage(null), 3000);
        }
    };

    const handleInputChange = (e) => {
        setUserInfo({ ...userInfo, [e.target.name]: e.target.value });
    };

    if (!currentUser) {
        return (
            <div className="loading-screen">
                <p>Please login to view profile.</p>
                <button onClick={() => navigate('/')}>Go to Home</button>
            </div>
        );
    }

    if (loading) {
        return <div className="loading-screen">Loading your profile...</div>;
    }

    const activeRentals = rentals.filter(r => !r.is_returned);
    const historyRentals = rentals.filter(r => r.is_returned);

    return (
        <div className="profile-container">
            {/* --- HEADER & USER INFO --- */}
            <div className="profile-header-card">
                <div className="header-left">
                    <div className="avatar-circle">
                        {currentUser.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h2>Hello, {currentUser.name} 👋</h2>
                        <p className="email-text">{currentUser.email}</p>
                    </div>
                </div>

                <div className="header-right">
                    <div className="info-group">
                        <label>Phone:</label>
                        {isEditing ? (
                            <input
                                type="text"
                                name="phone_num"
                                value={userInfo.phone_num}
                                onChange={handleInputChange}
                                placeholder="+90..."
                                className="edit-input"
                            />
                        ) : (
                            <span>{userInfo.phone_num || 'Not provided'}</span>
                        )}
                    </div>

                    <div className="info-group">
                        <label>Address:</label>
                        {isEditing ? (
                            <input
                                type="text"
                                name="address"
                                value={userInfo.address}
                                onChange={handleInputChange}
                                placeholder="Full address..."
                                className="edit-input"
                            />
                        ) : (
                            <span>{userInfo.address || 'Not provided'}</span>
                        )}
                    </div>

                    <div className="action-buttons">
                        {isEditing ? (
                            <>
                                <button className="btn-save" onClick={handleUpdateProfile}>Save</button>
                                <button className="btn-cancel" onClick={() => setIsEditing(false)}>Cancel</button>
                            </>
                        ) : (
                            <button className="btn-edit" onClick={() => setIsEditing(true)}>Edit Profile</button>
                        )}
                    </div>
                </div>
            </div>

            {message && <div className={`msg-box ${message.type}`}>{message.text}</div>}

            {/* ---  ŞU AN OKUNANLAR  --- */}
            <h3 className="section-title">📖 Currently Reading</h3>
            <div className="books-grid">
                {activeRentals.length > 0 ? (
                    activeRentals.map(rental => (
                        <div key={rental.id} className="book-card">
                            <div className="card-img-container">
                                <img
                                    src={getImageUrl(rental.book?.image_url)}
                                    alt={rental.book?.name}
                                    onLoad={() => console.log('✅ Image loaded:', rental.book?.name)}
                                    onError={(e) => {
                                        console.error('❌ Image load error:', rental.book?.image_url);
                                        e.target.src = 'https://placehold.co/150x200?text=Image+Error';
                                    }}
                                />
                                <span className="category-badge">{rental.book?.category?.name}</span>
                            </div>
                            <div className="card-body">
                                <h4>{rental.book?.name}</h4>
                                <p className="author">{rental.book?.author?.name}</p>

                                <div className="date-info">
                                    <small>Rented: {new Date(rental.rent_start).toLocaleDateString()}</small>
                                    <small className={new Date(rental.due_date) < new Date() ? 'text-red' : ''}>
                                        Due: {new Date(rental.due_date).toLocaleDateString()}
                                    </small>
                                </div>

                                <button className="btn-return" onClick={() => handleReturnBook(rental.id)}>
                                    Return Book
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="empty-state">
                        <p>You are not reading any books currently.</p>
                        <button onClick={() => navigate('/')}>Browse Library</button>
                    </div>
                )}
            </div>

            <hr className="divider" />

            {/* ---  GEÇMİŞ  --- */}
            <h3 className="section-title">📜 Rental History</h3>
            <div className="books-grid history-grid">
                {historyRentals.length > 0 ? (
                    historyRentals.map(rental => (
                        <div key={rental.id} className="book-card faded">
                            <div className="card-img-container">
                                <img
                                    src={getImageUrl(rental.book?.image_url)}
                                    alt={rental.book?.name}
                                    onLoad={() => console.log('✅ Image loaded:', rental.book?.name)}
                                    onError={(e) => {
                                        console.error('❌ Image load error:', rental.book?.image_url);
                                        e.target.src = 'https://placehold.co/150x200?text=Image+Error';
                                    }}
                                />
                            </div>
                            <div className="card-body">
                                <h4>{rental.book?.name}</h4>
                                <p className="author">{rental.book?.author?.name}</p>
                                <p className="return-date">Returned: {new Date(rental.return_date).toLocaleDateString()}</p>
                                <div className="status-badge">✅ Returned</div>
                            </div>
                        </div>
                    ))
                ) : (
                    <p className="empty-text">No history yet.</p>
                )}
            </div>
        </div>
    );
};

export default Profile;