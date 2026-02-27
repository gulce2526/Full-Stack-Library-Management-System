// src/pages/Home.jsx
import React, { useState, useEffect } from 'react';
import BookCard from '../components/BookCard';
import Slider from '../components/Slider';
import './Home.css';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api';

const Home = ({ selectedCategory, selectedAuthor, searchQuery }) => {
    const [books, setBooks] = useState([]);
    const [featuredBooks, setFeaturedBooks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchBooks = async () => {
            setLoading(true);
            setError('');

            try {
                if (selectedCategory && selectedCategory.name === "Home" && !searchQuery && !selectedAuthor) {
                    const top10Response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.BOOKS.TOP_10}`);
                    const top10Data = await top10Response.json();
                    setFeaturedBooks(top10Data);
                } else {
                    setFeaturedBooks([]);
                }

                const baseUrl = `${API_BASE_URL}${API_ENDPOINTS.BOOKS.LIST}`;
                const params = [];

                // Debug: Log selected category
                console.log("SELECTED CATEGORY IN HOME:", selectedCategory);
                console.log("Category ID type:", typeof selectedCategory?.id, "Value:", selectedCategory?.id);

                // Filter by category_id when a valid category is selected (not "All" or "Home")
                if (selectedCategory &&
                    selectedCategory.id !== null &&
                    selectedCategory.id !== undefined &&
                    selectedCategory.id !== 0 &&
                    Number(selectedCategory.id) > 0 &&
                    selectedCategory.name &&
                    selectedCategory.name !== "All" &&
                    selectedCategory.name !== "Home") {

                    const categoryId = Number(selectedCategory.id);
                    //  Must be "categorie_id" to match backend parameter name
                    const paramString = "categorie_id=" + categoryId;
                    console.log("✅ ADDING CATEGORY FILTER:", paramString);
                    console.log("✅ Parameter name is: categorie_id (must match backend)");
                    params.push(paramString);
                } else {
                    console.log("❌ NOT ADDING CATEGORY FILTER");
                    console.log("  - Category exists:", !!selectedCategory);
                    console.log("  - Category name:", selectedCategory?.name);
                    console.log("  - Category ID:", selectedCategory?.id);
                    console.log("  - ID is null:", selectedCategory?.id === null);
                    console.log("  - ID is undefined:", selectedCategory?.id === undefined);
                    console.log("  - ID > 0:", Number(selectedCategory?.id) > 0);
                }

                if (selectedAuthor && selectedAuthor.id) {
                    const paramString = "author_id=" + selectedAuthor.id;
                    console.log("ADDING AUTHOR:", paramString);
                    params.push(paramString);
                }

                if (searchQuery && searchQuery.trim()) {
                    const paramString = "search=" + encodeURIComponent(searchQuery.trim());
                    console.log("ADDING SEARCH:", paramString);
                    params.push(paramString);
                }

                const finalUrl = params.length > 0 ? baseUrl + "?" + params.join("&") : baseUrl;

                console.log("========================================");
                console.log("FINAL URL:", finalUrl);
                console.log("========================================");

                const response = await fetch(finalUrl);

                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }

                const data = await response.json();
                console.log("BOOKS RECEIVED:", data.length);

                setBooks(data);

            } catch (err) {
                console.error("ERROR:", err);
                setError("Could not retrieve books.");
                setBooks([]);
            } finally {
                setLoading(false);
            }
        };

        fetchBooks();

    }, [selectedCategory, selectedAuthor, searchQuery]);

    if (loading) {
        return <h2 className="loading-msg">Summoning Books...</h2>;
    }

    let sectionTitle = "The Grand Archive";

    if (searchQuery) {
        sectionTitle = "Results for: " + searchQuery;
    } else if (selectedAuthor) {
        sectionTitle = "Grimoires by " + selectedAuthor.name;
    } else if (selectedCategory) {
        if (selectedCategory.id !== null && selectedCategory.name !== "All" && selectedCategory.name !== "Home") {
            sectionTitle = selectedCategory.name + " Collection";
        } else if (selectedCategory.name === "Home") {
            sectionTitle = "Featured Books";
        } else if (selectedCategory.name === "All") {
            sectionTitle = "All Library Books";
        }
    }

    return (
        <div className="home-container">
            {selectedCategory && selectedCategory.name === "Home" && !searchQuery && !selectedAuthor && featuredBooks.length > 0 && (
                <section className="hero-section">
                    <Slider featuredBooks={featuredBooks} />
                </section>
            )}

            <section className="all-books-section">
                <h2 className="section-title">{sectionTitle}</h2>

                {error && <p className="error-msg">{error}</p>}

                <div className="books-grid">
                    {books.length > 0 ? (
                        books.map((book) => (
                            <BookCard key={book.id} book={book} />
                        ))
                    ) : (
                        <div className="no-books-msg">
                            <p>No books found matching your filters...</p>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

export default Home;