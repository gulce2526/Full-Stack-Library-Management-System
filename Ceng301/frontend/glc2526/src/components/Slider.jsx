// src/components/Slider.jsx
import React from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { useNavigate } from 'react-router-dom';
import 'swiper/css';
import 'swiper/css/effect-coverflow';
import 'swiper/css/pagination';
import 'swiper/css/navigation';
import { EffectCoverflow, Pagination, Navigation, Autoplay, Mousewheel } from 'swiper/modules';

import './Slider.css';
import BookCard from './BookCard';

const Slider = ({ featuredBooks }) => {
    const navigate = useNavigate();

    if (featuredBooks.length === 0) return null;

    return (
        <div className="netflix-slider-container">
            <h2 className="slider-heading">🔥 Top 10 Books</h2>

            <Swiper
                effect={'coverflow'}
                grabCursor={true}
                centeredSlides={true}
                slidesPerView={'auto'}
                loop={true}
                loopedSlides={4}
                mousewheel={true}
                autoplay={{
                    delay: 3000,
                    disableOnInteraction: false,
                }}
                coverflowEffect={{
                    rotate: 15,
                    stretch: 0,
                    depth: 200,
                    modifier: 1,
                    slideShadows: true,
                }}
                pagination={{ clickable: true }}
                navigation={true}
                modules={[EffectCoverflow, Pagination, Navigation, Autoplay, Mousewheel]}
                className="mySwiper"
            >
                {featuredBooks.map(book => (
                    <SwiperSlide key={book.id}>
                        <div onClick={() => navigate(`/book/${book.id}`)} style={{ cursor: 'pointer' }}>
                            <BookCard book={book} />
                        </div>
                    </SwiperSlide>
                ))}
            </Swiper>
        </div>
    );
};

export default Slider;