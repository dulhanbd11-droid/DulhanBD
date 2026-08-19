import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatImageUrl } from '../utils/formatImage';

interface Banner {
  image: string;
  link?: string;
  title?: string;
}

interface TopBannerSliderProps {
  banners?: Banner[];
}

export default function TopBannerSlider({ banners = [] }: TopBannerSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Filter out banners that don't have valid images
  const validBanners = banners.filter(b => b && b.image && b.image.trim() !== '');

  useEffect(() => {
    if (validBanners.length <= 1 || isPaused) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % validBanners.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [validBanners.length, isPaused]);

  if (validBanners.length === 0) {
    return null;
  }

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + validBanners.length) % validBanners.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % validBanners.length);
  };

  const currentBanner = validBanners[currentIndex];

  const bannerContent = (
    <div className="relative w-full overflow-hidden group bg-gray-900 border-none rounded-none">
      {/* Banner Image Slider Container */}
      <div className="relative w-full aspect-[16/7] sm:aspect-[21/8] md:aspect-[2.8/1] lg:aspect-[3.2/1] overflow-hidden">
        {validBanners.map((banner, index) => {
          const isActive = index === currentIndex;
          return (
            <div
              key={index}
              className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${
                isActive ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <img
                src={formatImageUrl(banner.image)}
                alt={banner.title || `DulhanBD Banner ${index + 1}`}
                className="w-full h-full object-cover object-center"
                loading={index === 0 ? 'eager' : 'lazy'}
              />
              
              {/* Optional Title Overlay */}
              {banner.title && (
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end p-4 sm:p-8">
                  <span className="text-white font-black text-sm sm:text-2xl md:text-3xl drop-shadow-md">
                    {banner.title}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Navigation Arrows (Show only if > 1 banner) */}
      {validBanners.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 bg-black/40 hover:bg-black/70 text-white p-2 sm:p-3 rounded-full backdrop-blur-sm transition-all opacity-80 group-hover:opacity-100 hover:scale-110"
            aria-label="Previous Slide"
          >
            <ChevronLeft size={20} className="sm:w-6 sm:h-6" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 bg-black/40 hover:bg-black/70 text-white p-2 sm:p-3 rounded-full backdrop-blur-sm transition-all opacity-80 group-hover:opacity-100 hover:scale-110"
            aria-label="Next Slide"
          >
            <ChevronRight size={20} className="sm:w-6 sm:h-6" />
          </button>

          {/* Dots Indicator */}
          <div className="absolute bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/30 backdrop-blur-md px-3 py-1.5 rounded-full">
            {validBanners.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentIndex(idx);
                }}
                className={`transition-all rounded-full ${
                  idx === currentIndex
                    ? 'w-6 h-2 bg-brand shadow-sm'
                    : 'w-2 h-2 bg-white/60 hover:bg-white'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );

  return (
    <div
      className="w-full p-0 m-0 overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      {currentBanner.link ? (
        currentBanner.link.startsWith('http') ? (
          <a href={currentBanner.link} target="_blank" rel="noopener noreferrer" className="block cursor-pointer">
            {bannerContent}
          </a>
        ) : (
          <Link to={currentBanner.link} className="block cursor-pointer">
            {bannerContent}
          </Link>
        )
      ) : (
        bannerContent
      )}
    </div>
  );
}
