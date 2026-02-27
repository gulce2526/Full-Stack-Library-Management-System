// src/config/api.js

export const API_BASE_URL = "http://127.0.0.1:8000";

export const API_ENDPOINTS = {
    // Auth
    AUTH: {
        LOGIN: '/auth/login',
        REGISTER: '/auth/register',
        LOGIN_FORM: '/auth/login/form',
    },
    // Books (Router'da "/" olduğu için sonlarına / koyuyoruz)
    BOOKS: {
        LIST: '/books/',          // <--- Backend: @router.get("/")
        TOP_10: '/books/top-10',
        NEWEST: '/books/newest',
        DETAIL: (id) => `/books/${id}`,
        CREATE: '/books/',
        DELETE: (id) => `/books/${id}`,
    },
    // Rentals
    RENTALS: {
        CREATE: '/rentals/',
        MY_RENTALS: '/rentals/my-rentals',
        ACTIVE: '/rentals/active',
        ALL: '/rentals/all',
        RETURN: (id) => `/rentals/${id}/return`,
    },
    // Users
    USERS: {
        ME: '/users/me',
        ME_STATS: '/users/me/stats',
        UPDATE_ME: '/users/me',
        ALL: '/users/',
        DELETE: (id) => `/users/${id}`,
    },
    // Authors (Router'da "" olduğu için sonuna / KOYMUYORUZ)
    AUTHORS: {
        LIST: '/authors',       // <--- Backend: @router.get("")
        CREATE: '/authors',
        DELETE: (id) => `/authors/${id}`,
    },
    // Categories (Router'da "" olduğu için sonuna / KOYMUYORUZ)
    CATEGORIES: {
        LIST: '/categories',    // <--- Backend: @router.get("")
        CREATE: '/categories',
        DELETE: (id) => `/categories/${id}`,
    },
};