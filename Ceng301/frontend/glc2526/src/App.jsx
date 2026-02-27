// src/App.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Routes, Route, useNavigate } from 'react-router-dom';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import BookDetail from './pages/BookDetail';
import Home from './pages/Home';
import AdminPanel from './pages/AdminPanel';
import Profile from './pages/Profile';
import './App.css';
import { API_BASE_URL, API_ENDPOINTS } from './config/api';

function App() {
  const navigate = useNavigate();

  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [currentUser, setCurrentUser] = useState(null);
  const [categories, setCategories] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState({ id: null, name: "Home" });
  const [selectedAuthor, setSelectedAuthor] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        console.log("Fetching categories and authors");
        const categoriesResponse = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.CATEGORIES.LIST}`);
        const authorsResponse = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.AUTHORS.LIST}`);

        console.log("Categories received:", categoriesResponse.data);
        console.log("Authors received:", authorsResponse.data);

        const allCategories = [
          { id: null, name: "All" },
          ...categoriesResponse.data
        ];

        setCategories(allCategories);
        setAuthors(authorsResponse.data);
      } catch (err) {
        console.error("Error fetching initial data:", err);
      }
    };
    fetchInitialData();
  }, []);

  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        setCurrentUser(null);
        return;
      }

      try {
        console.log('Fetching current user');
        const response = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.USERS.ME}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        console.log('User data received:', response.data);
        setCurrentUser(response.data);
      } catch (err) {
        console.error('Failed to fetch user:', err);

        if (err.response && err.response.status === 401) {
          console.log('Token invalid, clearing');
          localStorage.removeItem('token');
          setToken(null);
          setCurrentUser(null);
        }
      }
    };

    fetchUser();
  }, [token]);

  const handleHomeClick = () => {
    console.log("Home clicked");
    setSelectedCategory({ id: null, name: "Home" });
    setSelectedAuthor(null);
    setSearchQuery("");
    navigate("/");
  };

  const handleSearch = (query) => {
    console.log("Search:", query);
    setSearchQuery(query);
    setSelectedCategory({ id: null, name: "Search" });
    setSelectedAuthor(null);
    navigate("/");
  };

  const handleLogout = () => {
    console.log('Logging out');
    localStorage.removeItem('token');
    setToken(null);
    setCurrentUser(null);
    navigate('/');
  };

  const handleCategorySelect = (cat) => {
    console.log("Category selected:", cat);
    setSelectedCategory(cat);
    setSelectedAuthor(null);
    setSearchQuery("");
    navigate("/");
  };

  const handleAuthorSelect = (auth) => {
    console.log("Author selected:", auth);
    setSelectedAuthor(auth);
    setSelectedCategory({ id: null, name: "Author" });
    setSearchQuery("");
    navigate("/");
  };

  return (
    <div className="app-container">
      <Header
        toggleSidebar={toggleSidebar}
        token={token}
        currentUser={currentUser}
        handleLogout={handleLogout}
        onLogoClick={handleHomeClick}
        setToken={setToken}
        setSearchQuery={handleSearch}
      />

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        categories={categories}
        authors={authors}
        onHomeClick={handleHomeClick}
        onCategorySelect={handleCategorySelect}
        onAuthorSelect={handleAuthorSelect}
      />

      <main className="main-content">
        <Routes>
          <Route
            path="/"
            element={
              <Home
                selectedCategory={selectedCategory}
                selectedAuthor={selectedAuthor}
                searchQuery={searchQuery}
              />
            }
          />
          <Route
            path="/admin"
            element={
              <AdminPanel
                currentUser={currentUser}
                token={token}
              />
            }
          />
          <Route
            path="/profile"
            element={
              <Profile
                currentUser={currentUser}
                token={token}
              />
            }
          />
          <Route
            path="/book/:id"
            element={
              <BookDetail
                currentUser={currentUser}
                token={token}
              />
            }
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;