// src/components/Sidebar.jsx
import React, { useState } from 'react';
import './Sidebar.css';

const Sidebar = ({ isOpen, onClose, categories, authors, onCategorySelect, onAuthorSelect, onHomeClick }) => {


    const [isCategoriesOpen, setIsCategoriesOpen] = useState(true);


    const [isAuthorsOpen, setIsAuthorsOpen] = useState(false);


    const [authorSearch, setAuthorSearch] = useState("");

    const categoryIcons = {
        "All": "🏷️", "Home": "📚", "Fiction": "📖", "Science Fiction": "👽",
        "Sci-Fi": "🚀", "Fantasy": "🧙‍♂️", "Classic": "🏛️", "Romance": "💘",
        "Horror": "👻", "Mystery": "🔍", "Dystopia": "👁️", "History": "📜",
        "Biography": "✍️", "Adventure": "🗺️", "Thriller": "🔪", "Poetry": "🪶"
    };

    const filteredAuthors = authors.filter(author =>
        author.name.toLowerCase().includes(authorSearch.toLowerCase())
    );

    return (
        <>
            <div className={`sidebar-overlay ${isOpen ? 'active' : ''}`} onClick={onClose}></div>
            <div className={`sidebar ${isOpen ? 'open' : ''}`}>
                <button className="close-btn" onClick={onClose}>&times;</button>

                <div className="sidebar-content">

                    {/* --- HOME BUTONU --- */}
                    <div className="sidebar-section">
                        <ul className="category-list">
                            <li onClick={() => { onHomeClick(); onClose(); }}>
                                <span className="cat-icon">📚</span>
                                <span className="cat-name">All Books</span>
                            </li>
                        </ul>
                    </div>

                    <div className="sidebar-divider"></div>


                    <div className="sidebar-section">
                        {/* Tıklanabilir Başlık */}
                        <div
                            className="sidebar-title clickable-title"
                            onClick={() => setIsCategoriesOpen(!isCategoriesOpen)}
                        >
                            <span>CATEGORIES</span>
                            {/* Ok işareti: Açıksa aşağı, kapalıysa yana bakar */}
                            <span className={`arrow-icon ${isCategoriesOpen ? 'open' : ''}`}>▶</span>
                        </div>

                        {/* Eğer state true ise listeyi göster */}
                        {isCategoriesOpen && (
                            <ul className="category-list authors-dropdown">
                                {categories.map((category, index) => (
                                    <li key={index} onClick={() => { onCategorySelect(category); onClose(); }}>
                                        <span className="cat-icon">
                                            {categoryIcons[category.name] || '🏷️'}
                                        </span>
                                        <span className="cat-name">{category.name}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="sidebar-divider"></div>

                    {/* --- YAZARLAR (MEVCUT DROPDOWN) --- */}
                    <div className="sidebar-section">
                        <div
                            className="sidebar-title clickable-title"
                            onClick={() => setIsAuthorsOpen(!isAuthorsOpen)}
                        >
                            <span>AUTHORS</span>
                            <span className={`arrow-icon ${isAuthorsOpen ? 'open' : ''}`}>▶</span>
                        </div>

                        {isAuthorsOpen && (
                            <div className="authors-dropdown">
                                <input
                                    type="text"
                                    placeholder="Search author..."
                                    className="sidebar-search"
                                    value={authorSearch}
                                    onChange={(e) => setAuthorSearch(e.target.value)}
                                    onClick={(e) => e.stopPropagation()}
                                />
                                <ul className="author-list">
                                    {filteredAuthors.length > 0 ? (
                                        filteredAuthors.map(author => (
                                            <li key={author.id} onClick={() => { onAuthorSelect(author); onClose(); }}>
                                                <span className="author-icon">✒️</span>
                                                <span className="author-name">{author.name}</span>
                                            </li>
                                        ))
                                    ) : (
                                        <li className="no-result">No authors found</li>
                                    )}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default Sidebar;