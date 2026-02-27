// src/pages/AdminPanel.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api';
import './AdminPanel.css';

const AdminPanel = ({ currentUser, token }) => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);

    // Dashboard stats
    const [stats, setStats] = useState({
        totalBooks: 0,
        totalUsers: 0,
        activeRentals: 0,
        overdueRentals: 0,
    });

    // Books management
    const [books, setBooks] = useState([]);
    const [showAddBook, setShowAddBook] = useState(false);
    const [newBook, setNewBook] = useState({
        name: '',
        author_id: '',
        categorie_id: '',
        stock: '',
        available_count: '',
        page_num: '',
        release_date: '',
        description: '',
        image: null,
    });
    const [authors, setAuthors] = useState([]);
    const [categories, setCategories] = useState([]);

    // Rentals & Users
    const [allRentals, setAllRentals] = useState([]);
    const [allUsers, setAllUsers] = useState([]);

    // Check Admin Role
    useEffect(() => {
        if (!currentUser || currentUser.role?.name !== 'admin') {
            navigate('/');
        }
    }, [currentUser, navigate]);

    // --- VALIDATION FUNCTIONS ---
    const validatePositiveNumber = (value, fieldName, allowZero = true) => {
        const num = parseInt(value);
        if (value === '' || isNaN(num) || (!allowZero && num <= 0) || (allowZero && num < 0)) {
            setMessage({
                type: 'error',
                text: `${fieldName} must be a ${allowZero ? 'non-negative' : 'positive'} number!`
            });
            setTimeout(() => setMessage(null), 3000);
            return false;
        }
        return true;
    };

    const validateYear = (value) => {
        const year = parseInt(value);
        const currentYear = new Date().getFullYear();

        if (value === '' || isNaN(year) || year < 0) {
            setMessage({
                type: 'error',
                text: 'Year cannot be negative or empty!'
            });
            setTimeout(() => setMessage(null), 3000);
            return false;
        }

        if (year > currentYear + 10) {
            setMessage({
                type: 'error',
                text: `Year cannot be more than ${currentYear + 10}!`
            });
            setTimeout(() => setMessage(null), 3000);
            return false;
        }

        return true;
    };

    // Handle input changes with validation - FIXED VERSION
    const handleNumberInput = (field, value) => {
        // Only allow positive integers
        if (value === '') {
            setNewBook({ ...newBook, [field]: '' });
            return;
        }

        // Remove all non-digit characters
        const numericValue = value.replace(/\D/g, '');

        // Update state only if it's a valid positive number
        if (numericValue !== '') {
            setNewBook({ ...newBook, [field]: numericValue });
        }
    };

    const handleBookInputChange = (field, value) => {
        if (['stock', 'page_num', 'release_date'].includes(field)) {
            handleNumberInput(field, value);
        } else {
            setNewBook({ ...newBook, [field]: value });
        }
    };

    // --- FETCH FUNCTIONS ---
    const fetchStats = async () => {
        try {
            const [booksRes, usersRes, rentalsRes] = await Promise.all([
                axios.get(`${API_BASE_URL}${API_ENDPOINTS.BOOKS.LIST}`),
                axios.get(`${API_BASE_URL}${API_ENDPOINTS.USERS.ALL}`, {
                    headers: { Authorization: `Bearer ${token}` }
                }),
                axios.get(`${API_BASE_URL}${API_ENDPOINTS.RENTALS.ALL}`, {
                    headers: { Authorization: `Bearer ${token}` }
                }),
            ]);

            const activeRentals = rentalsRes.data.filter(r => !r.is_returned);
            const overdueRentals = activeRentals.filter(r => new Date(r.due_date) < new Date());

            setStats({
                totalBooks: booksRes.data.length,
                totalUsers: usersRes.data.length,
                activeRentals: activeRentals.length,
                overdueRentals: overdueRentals.length,
            });
        } catch (err) {
            console.error('Error fetching stats:', err);
        }
    };

    const fetchBooks = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.BOOKS.LIST}`);
            setBooks(response.data);
        } catch (err) {
            setMessage({ type: 'error', text: 'Failed to fetch books' });
        } finally {
            setLoading(false);
        }
    };

    const fetchAuthorsAndCategories = async () => {
        try {
            const [authorsRes, categoriesRes] = await Promise.all([
                axios.get(`${API_BASE_URL}${API_ENDPOINTS.AUTHORS.LIST}`),
                axios.get(`${API_BASE_URL}${API_ENDPOINTS.CATEGORIES.LIST}`),
            ]);
            setAuthors(authorsRes.data);
            setCategories(categoriesRes.data);
        } catch (err) {
            console.error('Error fetching authors/categories:', err);
        }
    };

    const fetchAllRentals = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.RENTALS.ALL}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setAllRentals(response.data);
        } catch (err) {
            setMessage({ type: 'error', text: 'Failed to fetch rentals' });
        } finally {
            setLoading(false);
        }
    };

    const fetchAllUsers = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.USERS.ALL}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setAllUsers(response.data);
        } catch (err) {
            setMessage({ type: 'error', text: 'Failed to fetch users' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token && currentUser?.role?.name === 'admin') {
            fetchStats();
            if (activeTab === 'books') {
                fetchBooks();
                fetchAuthorsAndCategories();
            } else if (activeTab === 'rentals') {
                fetchAllRentals();
            } else if (activeTab === 'users') {
                fetchAllUsers();
            }
        }
    }, [activeTab, token, currentUser]);

    // --- QUICK ADD AUTHOR ---
    const handleQuickAddAuthor = async (e) => {
        e.preventDefault();
        const name = prompt("Enter the name of the new Author:");
        if (!name || !name.trim()) return;

        try {
            await axios.post(`${API_BASE_URL}/authors/`, { name: name.trim() }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setMessage({ type: 'success', text: `Author "${name}" added successfully!` });
            setTimeout(() => setMessage(null), 3000);
            fetchAuthorsAndCategories();
        } catch (err) {
            console.error(err);
            setMessage({ type: 'error', text: 'Failed to add author.' });
            setTimeout(() => setMessage(null), 3000);
        }
    };

    // --- QUICK ADD CATEGORY ---
    const handleQuickAddCategory = async (e) => {
        e.preventDefault();
        const name = prompt("Enter the name of the new Category:");
        if (!name || !name.trim()) return;

        try {
            await axios.post(`${API_BASE_URL}/categories/`, { name: name.trim() }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setMessage({ type: 'success', text: `Category "${name}" added successfully!` });
            setTimeout(() => setMessage(null), 3000);
            fetchAuthorsAndCategories();
        } catch (err) {
            console.error(err);
            setMessage({ type: 'error', text: 'Failed to add category.' });
            setTimeout(() => setMessage(null), 3000);
        }
    };

    // --- ADD BOOK ---
    const handleAddBook = async (e) => {
        e.preventDefault();
        setMessage(null);

        // Validate required fields
        if (!newBook.name.trim()) {
            setMessage({ type: 'error', text: 'Book name is required!' });
            setTimeout(() => setMessage(null), 3000);
            return;
        }

        if (!newBook.author_id) {
            setMessage({ type: 'error', text: 'Please select an author!' });
            setTimeout(() => setMessage(null), 3000);
            return;
        }

        if (!newBook.categorie_id) {
            setMessage({ type: 'error', text: 'Please select a category!' });
            setTimeout(() => setMessage(null), 3000);
            return;
        }

        // Validate numeric fields
        if (!validatePositiveNumber(newBook.stock, 'Stock', true)) return;
        if (!validatePositiveNumber(newBook.page_num, 'Pages', false)) return;
        if (!validateYear(newBook.release_date)) return;

        // Additional check: ensure pages is at least 1
        if (parseInt(newBook.page_num) < 1) {
            setMessage({ type: 'error', text: 'Pages must be at least 1!' });
            setTimeout(() => setMessage(null), 3000);
            return;
        }

        if (!newBook.image) {
            setMessage({ type: 'error', text: 'Please upload a book cover image.' });
            setTimeout(() => setMessage(null), 3000);
            return;
        }

        // Validate image file
        if (!newBook.image.type.startsWith('image/')) {
            setMessage({ type: 'error', text: 'Please select a valid image file!' });
            setTimeout(() => setMessage(null), 3000);
            return;
        }

        if (newBook.image.size > 5 * 1024 * 1024) {
            setMessage({ type: 'error', text: 'Image size must be less than 5MB!' });
            setTimeout(() => setMessage(null), 3000);
            return;
        }

        setLoading(true);

        try {
            const formData = new FormData();
            formData.append('name', newBook.name.trim());
            formData.append('author_id', parseInt(newBook.author_id));
            formData.append('categorie_id', parseInt(newBook.categorie_id));
            formData.append('stock', parseInt(newBook.stock));
            formData.append('available_count', parseInt(newBook.stock));
            formData.append('page_num', parseInt(newBook.page_num));
            formData.append('release_date', parseInt(newBook.release_date));
            formData.append('description', newBook.description.trim() || '');
            formData.append('image', newBook.image);

            await axios.post(
                `${API_BASE_URL}${API_ENDPOINTS.BOOKS.CREATE}`,
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'multipart/form-data',
                    },
                }
            );

            setMessage({ type: 'success', text: 'Book added successfully!' });
            setTimeout(() => setMessage(null), 3000);

            setShowAddBook(false);
            setNewBook({
                name: '', author_id: '', categorie_id: '', stock: '',
                available_count: '', page_num: '', release_date: '', description: '', image: null,
            });
            fetchBooks();
            fetchStats();

        } catch (err) {
            console.error("Add book error:", err.response);
            const errorDetail = err.response?.data?.detail;
            const errorText = Array.isArray(errorDetail)
                ? errorDetail.map(e => `${e.loc[1]}: ${e.msg}`).join(', ')
                : (errorDetail || 'Failed to add book');

            setMessage({ type: 'error', text: errorText });
            setTimeout(() => setMessage(null), 5000);
        } finally {
            setLoading(false);
        }
    };

    // --- DELETE BOOK ---
    const handleDeleteBook = async (bookId) => {
        if (!window.confirm('Are you sure you want to delete this book?')) return;

        setLoading(true);
        try {
            await axios.delete(`${API_BASE_URL}${API_ENDPOINTS.BOOKS.DELETE(bookId)}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setMessage({ type: 'success', text: 'Book deleted successfully!' });
            setTimeout(() => setMessage(null), 3000);
            fetchBooks();
            fetchStats();
        } catch (err) {
            setMessage({
                type: 'error',
                text: err.response?.data?.detail || 'Failed to delete book',
            });
            setTimeout(() => setMessage(null), 3000);
        } finally {
            setLoading(false);
        }
    };

    if (!currentUser || currentUser.role?.name !== 'admin') {
        return <div className="admin-access-denied">Access denied. Admin privileges required.</div>;
    }

    return (
        <div className="admin-panel">
            <h1 className="admin-title">🛡️ Grand Wizard's Console</h1>

            {message && (
                <div className={`admin-message ${message.type}`}>
                    {message.text}
                </div>
            )}

            {/* Tabs */}
            <div className="admin-tabs">
                <button className={activeTab === 'dashboard' ? 'tab-active' : 'tab-inactive'} onClick={() => setActiveTab('dashboard')}>Dashboard</button>
                <button className={activeTab === 'books' ? 'tab-active' : 'tab-inactive'} onClick={() => setActiveTab('books')}>Grimoires (Books)</button>
                <button className={activeTab === 'rentals' ? 'tab-active' : 'tab-inactive'} onClick={() => setActiveTab('rentals')}>Rentals</button>
                <button className={activeTab === 'users' ? 'tab-active' : 'tab-inactive'} onClick={() => setActiveTab('users')}>Apprentices (Users)</button>
            </div>

            {/* Content Areas */}
            <div className="admin-content-card">

                {/* 1. DASHBOARD */}
                {activeTab === 'dashboard' && (
                    <>
                        <h2>Library Overview</h2>
                        <div className="stats-grid">
                            <div className="stat-card">
                                <h3>Total Books</h3>
                                <p className="stat-number">{stats.totalBooks}</p>
                            </div>
                            <div className="stat-card">
                                <h3>Total Users</h3>
                                <p className="stat-number">{stats.totalUsers}</p>
                            </div>
                            <div className="stat-card">
                                <h3>Active Rentals</h3>
                                <p className="stat-number">{stats.activeRentals}</p>
                            </div>
                            <div className="stat-card warning">
                                <h3>Overdue Rentals</h3>
                                <p className="stat-number">{stats.overdueRentals}</p>
                            </div>
                        </div>
                    </>
                )}

                {/* 2. BOOKS MANAGEMENT */}
                {activeTab === 'books' && (
                    <>
                        <div className="section-header">
                            <h2>Manage Grimoires</h2>
                            <button className="btn-add" onClick={() => setShowAddBook(!showAddBook)}>
                                {showAddBook ? 'Cancel' : '+ Add New Book'}
                            </button>
                        </div>

                        {showAddBook && (
                            <form className="add-book-form" onSubmit={handleAddBook}>
                                <h3>Add New Book</h3>
                                <div className="form-grid">
                                    <div>
                                        <label>Name</label>
                                        <input
                                            type="text"
                                            value={newBook.name}
                                            onChange={(e) => handleBookInputChange('name', e.target.value)}
                                            placeholder="Book name"
                                            required
                                        />
                                    </div>

                                    {/* AUTHOR */}
                                    <div>
                                        <label>Author</label>
                                        <div className="input-with-action">
                                            <select
                                                value={newBook.author_id}
                                                onChange={(e) => handleBookInputChange('author_id', e.target.value)}
                                                required
                                            >
                                                <option value="">Select Author</option>
                                                {authors.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                                            </select>
                                            <button
                                                type="button"
                                                className="btn-quick-add"
                                                onClick={handleQuickAddAuthor}
                                                title="Add New Author Quickly"
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>

                                    {/* CATEGORY */}
                                    <div>
                                        <label>Category</label>
                                        <div className="input-with-action">
                                            <select
                                                value={newBook.categorie_id}
                                                onChange={(e) => handleBookInputChange('categorie_id', e.target.value)}
                                                required
                                            >
                                                <option value="">Select Category</option>
                                                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                            </select>
                                            <button
                                                type="button"
                                                className="btn-quick-add"
                                                onClick={handleQuickAddCategory}
                                                title="Add New Category Quickly"
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label>Stock</label>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]*"
                                            value={newBook.stock}
                                            onChange={(e) => handleBookInputChange('stock', e.target.value)}
                                            onPaste={(e) => {
                                                const pastedText = e.clipboardData.getData('text');
                                                if (!/^\d+$/.test(pastedText)) {
                                                    e.preventDefault();
                                                }
                                            }}
                                            placeholder="0"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label>Pages</label>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]*"
                                            value={newBook.page_num}
                                            onChange={(e) => handleBookInputChange('page_num', e.target.value)}
                                            onPaste={(e) => {
                                                const pastedText = e.clipboardData.getData('text');
                                                if (!/^\d+$/.test(pastedText)) {
                                                    e.preventDefault();
                                                }
                                            }}
                                            placeholder="1"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label>Year</label>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]*"
                                            value={newBook.release_date}
                                            onChange={(e) => handleBookInputChange('release_date', e.target.value)}
                                            onPaste={(e) => {
                                                const pastedText = e.clipboardData.getData('text');
                                                if (!/^\d+$/.test(pastedText)) {
                                                    e.preventDefault();
                                                }
                                            }}
                                            placeholder="2024"
                                            required
                                        />
                                    </div>

                                    <div className="full-width">
                                        <label>Description</label>
                                        <textarea
                                            value={newBook.description}
                                            onChange={(e) => handleBookInputChange('description', e.target.value)}
                                            placeholder="Book description..."
                                            rows="3"
                                        />
                                    </div>

                                    <div className="full-width">
                                        <label>Cover Image</label>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => setNewBook({ ...newBook, image: e.target.files[0] })}
                                            required
                                        />
                                        <small style={{ color: '#888', display: 'block', marginTop: '4px' }}>
                                            Max size: 5MB. Formats: JPG, PNG, GIF, WebP
                                        </small>
                                    </div>
                                </div>
                                <button type="submit" className="btn-submit" disabled={loading}>
                                    {loading ? 'Summoning...' : 'Add Book'}
                                </button>
                            </form>
                        )}

                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr><th>ID</th><th>Name</th><th>Author</th><th>Stock</th><th>Available</th><th>Actions</th></tr>
                                </thead>
                                <tbody>
                                    {books.map(b => (
                                        <tr key={b.id}>
                                            <td>{b.id}</td>
                                            <td>{b.name}</td>
                                            <td>{b.author?.name}</td>
                                            <td>{b.stock}</td>
                                            <td>{b.available_count}</td>
                                            <td><button className="btn-delete" onClick={() => handleDeleteBook(b.id)}>Delete</button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                {/* 3. RENTALS TABLE */}
                {activeTab === 'rentals' && (
                    <div className="table-container">
                        <table>
                            <thead><tr><th>User</th><th>Book</th><th>Due Date</th><th>Status</th></tr></thead>
                            <tbody>
                                {allRentals.map(r => (
                                    <tr key={r.id}>
                                        <td>{r.user?.email}</td>
                                        <td>{r.book?.name}</td>
                                        <td>{new Date(r.due_date).toLocaleDateString()}</td>
                                        <td>{r.is_returned ? <span className="status-returned">Returned</span> : <span className="status-active">Active</span>}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* 4. USERS TABLE */}
                {activeTab === 'users' && (
                    <div className="table-container">
                        <table>
                            <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th></tr></thead>
                            <tbody>
                                {allUsers.map(u => (
                                    <tr key={u.id}>
                                        <td>{u.id}</td>
                                        <td>{u.name}</td>
                                        <td>{u.email}</td>
                                        <td>{u.role?.name}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

            </div>
        </div>
    );
};

export default AdminPanel;