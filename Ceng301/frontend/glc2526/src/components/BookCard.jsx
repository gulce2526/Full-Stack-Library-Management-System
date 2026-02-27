// src/components/BookCard.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import './BookCard.css';
import { API_BASE_URL } from '../config/api';

const BookCard = ({ book, isRentedByUser }) => {
    const navigate = useNavigate();

    if (!book || !book.id) {
        return <div className="book-card-error">No Book Data!</div>;
    }

    const hasStock = book.stock > 0;

    const handleCardClick = () => {
        navigate(`/book/${book.id}`);
    };

    // --- DÜZELTME BAŞLANGICI ---
    // Resim URL'si "http" ile başlıyorsa (Dış kaynak), olduğu gibi kullan.
    // Başlamıyorsa (Local yükleme), başına API adresini ekle.
    let imageUrl = 'https://via.placeholder.com/150'; // Varsayılan resim

    if (book.image_url) {
        if (book.image_url.startsWith('http')) {
            imageUrl = book.image_url; // Dış link (Google Books, OpenLibrary vb.)
        } else {
            imageUrl = `${API_BASE_URL}${book.image_url}`; // Kendi sunucumuzdaki resim
        }
    }
    // --- DÜZELTME BİTİŞİ ---

    return (
        <div className="book-card" onClick={handleCardClick} style={{ cursor: 'pointer' }}>
            <div className="card-image-container">
                <img
                    src={imageUrl}
                    alt={book.name}
                    className="book-image"
                    onError={(e) => { e.target.src = 'https://via.placeholder.com/150' }}
                />

                {!hasStock && <span className="badge-sold-out">Sold Out</span>}
            </div>

            <div className="card-info" onClick={(e) => e.stopPropagation()}>

                <h3 className="book-title">{book.name}</h3>

                <p className="book-author">{book.author?.name || 'Unknown Author'}</p>

                <div className="book-meta">
                    <span className="book-genre">{book.category?.name || 'General'}</span>
                </div>

                <button
                    className={`btn-rent-card ${isRentedByUser ? 'rented' : (hasStock ? 'available' : 'disabled')}`}
                    disabled={!hasStock || isRentedByUser}
                    onClick={handleCardClick}
                >
                    {isRentedByUser ? 'CURRENTLY RENTED' : (hasStock ? 'RENT NOW' : 'NOT AVAILABLE')}
                </button>
            </div>
        </div>
    );
};

export default BookCard;