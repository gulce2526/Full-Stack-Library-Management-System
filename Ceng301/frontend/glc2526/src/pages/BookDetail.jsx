// src/pages/BookDetail.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './BookDetail.css';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api';

const BookDetail = ({ currentUser, token }) => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [book, setBook] = useState(null);
    const [loading, setLoading] = useState(true);
    const [rentMessage, setRentMessage] = useState(null);

    useEffect(() => {
        const fetchBookDetail = async () => {
            try {
                console.log('🔄 Fetching book details for ID:', id);
                const response = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.BOOKS.DETAIL(id)}`);
                console.log("✅ Book detail data received:", response.data);
                console.log("📷 Image URL:", response.data.image_url);
                setBook(response.data);
            } catch (err) {
                console.error("❌ Book detail fetch error:", err);
                setRentMessage({
                    type: 'error',
                    text: 'Failed to load book details. Please try again.'
                });
            } finally {
                setLoading(false);
            }
        };
        fetchBookDetail();
    }, [id]);

    const handleRent = async () => {
        if (!currentUser) {
            setRentMessage({ type: 'error', text: 'You must be logged in to rent a book!' });
            setTimeout(() => setRentMessage(null), 3000);
            return;
        }

        try {
            await axios.post(
                `${API_BASE_URL}${API_ENDPOINTS.RENTALS.CREATE}`,
                { book_id: book.id },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            setRentMessage({ type: 'success', text: 'Book rented successfully! Check your profile.' });
            setTimeout(() => setRentMessage(null), 3000);

            setBook(prev => ({
                ...prev,
                available_count: prev.available_count - 1
            }));

        } catch (err) {
            const errorMsg = err.response?.data?.detail || "Failed to rent book.";
            setRentMessage({ type: 'error', text: errorMsg });
            setTimeout(() => setRentMessage(null), 3000);
        }
    };

    if (loading) return <div className="loading">Loading...</div>;
    if (!book) return <div className="error">Book not found in the archives.</div>;

    const isAvailable = book.available_count > 0;

    return (
        <div className="detail-container">
            <button className="back-btn" onClick={() => navigate(-1)}>← Back to Shelf</button>

            <div className="detail-content">
                <div className="detail-image-box">
                    <img
                        src={book.image_url?.startsWith('http') ? book.image_url : `${API_BASE_URL}${book.image_url}`}
                        alt={book.name}
                        className="detail-img"
                        onError={(e) => { e.target.src = 'https://via.placeholder.com/400x600?text=No+Image' }}
                    />
                </div>

                <div className="detail-info">
                    <span className="detail-genre">{book.category?.name || "Ancient"}</span>
                    <h1 className="detail-title">{book.name}</h1>
                    <h3 className="detail-author">{book.author?.name}</h3>

                    <div className="detail-meta">
                        <span>📅 {book.release_date}</span>
                        <span>📄 {book.page_num} Pages</span>
                        <span style={{ color: isAvailable ? '#4cd137' : '#e74c3c' }}>
                            📦 Stock: {book.available_count} / {book.stock}
                        </span>
                    </div>

                    <p className="detail-desc">{book.description}</p>

                    {rentMessage && (
                        <div className={`rental-message ${rentMessage.type}`}>
                            {rentMessage.text}
                        </div>
                    )}

                    <button
                        className={`btn-detail-rent ${!isAvailable ? 'disabled' : 'active'}`}
                        disabled={!isAvailable}
                        onClick={handleRent}
                    >
                        {isAvailable ? 'RENT NOW' : 'OUT OF STOCK'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BookDetail;