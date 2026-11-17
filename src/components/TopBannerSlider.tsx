import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatImageUrl } from '../utils/formatImage';

interface SlideItem {
  image: string;
  link?: string;
}

interface TopBannerSliderProps {
  slides?: SlideItem[];
}

export default function TopBannerSlider({ slides = [] }: TopBannerSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const validSlides = slides.filter((b) => b && b.image && b.image.trim() !== '');

  useEffect(() => {
    if (validSlides.length <= 1 || isPaused) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % validSlides.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [validSlides.length, isPaused]);

  useEffect(() => {
    if (currentIndex >= validSlides.length && validSlides.length > 0) {
      setCurrentIndex(0);
    }
  }, [validSlides.length, currentIndex]);

  if (validSlides.length === 0) {
    return null;
  }

  const handlePrev = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setCurrentIndex((prev) => (prev - 1 + validSlides.length) % validSlides.length);
  };

  const handleNext = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setCurrentIndex((prev) => (prev + 1) % validSlides.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current !== null) {
      const diff = e.changedTouches[0].clientX - touchStartX.current;
      if (Math.abs(diff) > 40) {
        if (diff > 0) handlePrev();
        else handleNext();
      }
      touchStartX.current = null;
    }
    setIsPaused(false);
  };

  const currentSlide = validSlides[currentIndex] || validSlides[0];

  const sliderBody = (
    <div className="relative w-full h-[200px] sm:h-[300px] md:h-[380px] lg:h-[440px] overflow-hidden bg-surface">
      {validSlides.map((slide, index) => {
        const isActive = index === currentIndex;
        return (
          <div
            key={index}
            className={`absolute inset-0 w-full h-full transition-opacity duration-500 ease-out ${
              isActive ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <img
              src={formatImageUrl(slide.image)}
              alt={`Dulhan BD Campaign Banner ${index + 1}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
              loading={index === 0 ? 'eager' : 'lazy'}
            />
          </div>
        );
      })}

      {validSlides.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous slide"
            className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-md bg-surface/90 hover:bg-surface text-ink border border-border-subtle items-center justify-center transition-opacity opacity-0 group-hover:opacity-100"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next slide"
            className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-md bg-surface/90 hover:bg-surface text-ink border border-border-subtle items-center justify-center transition-opacity opacity-0 group-hover:opacity-100"
          >
            <ChevronRight size={20} />
          </button>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-ink/40 px-2.5 py-1 rounded-sm">
            {validSlides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentIndex(idx);
                }}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 rounded-sm transition-all ${
                  idx === currentIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );

  return (
    <section
      className="w-full overflow-hidden group select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {currentSlide.link ? (
        currentSlide.link.startsWith('http') ? (
          <a href={currentSlide.link} target="_blank" rel="noopener noreferrer" className="block">
            {sliderBody}
          </a>
        ) : (
          <Link to={currentSlide.link} className="block">
            {sliderBody}
          </Link>
        )
      ) : (
        sliderBody
      )}
    </section>
  );
}
