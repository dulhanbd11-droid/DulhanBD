import React, { useState, useRef } from 'react';
import { Upload, Link as LinkIcon, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatImageUrl } from '../../utils/formatImage';
import { parseJsonResponse, isBackendApiMarkedStatic } from '../../utils/apiResponse';

interface ImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}

export default function ImageUploader({
  value,
  onChange,
  label = 'ছবি (ইউআরএল বা ফাইল আপলোড)',
  placeholder = 'ছবির ইউআরএল অথবা গুগল ড্রাইভ লিংক দিন...',
  className = '',
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawUrl = e.target.value;
    const formatted = formatImageUrl(rawUrl);
    onChange(formatted);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('অনুগ্রহ করে একটি ছবি ফাইল সিলেক্ট করুন।');
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;

            const MAX_SIZE = 1200;
            if (width > MAX_SIZE || height > MAX_SIZE) {
              if (width > height) {
                height = Math.round((height * MAX_SIZE) / width);
                width = MAX_SIZE;
              } else {
                width = Math.round((width * MAX_SIZE) / height);
                height = MAX_SIZE;
              }
            }

            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);
            const resizedDataUrl = canvas.toDataURL('image/webp', 0.85);
            resolve(resizedDataUrl);
          };
          img.onerror = reject;
          img.src = event.target?.result as string;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      if (!isBackendApiMarkedStatic()) {
        try {
          const res = await fetch('/api/upload', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({ image: dataUrl, name: file.name }),
          });

          const parsed = await parseJsonResponse<{ url?: string; fallback?: string }>(res, 'POST /api/upload');
          if (parsed.ok && parsed.data?.url) {
            onChange(parsed.data.url);
            setUploading(false);
            return;
          }
        } catch (err) {
          console.warn('Server upload failed, using optimized Data URL fallback:', err);
        }
      }

      onChange(dataUrl);
    } catch (err) {
      console.error('File processing error:', err);
      toast.error('ছবি প্রসেসিং-এ সমস্যা হয়েছে।');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {label && <label className="block text-xs font-semibold text-ink">{label}</label>}

      {value ? (
        <div className="relative group w-full max-w-xs h-36 bg-canvas rounded-lg overflow-hidden border border-border-subtle flex items-center justify-center mb-2">
          <img
            src={formatImageUrl(value)}
            alt="Preview"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-ink/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bg-surface text-ink px-3 py-1.5 rounded-md text-xs font-bold hover:bg-canvas flex items-center gap-1"
            >
              <Upload size={13} /> পরিবর্তন
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="bg-terracotta text-white p-1.5 rounded-md hover:opacity-90"
              title="মুছে ফেলুন"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted">
            <LinkIcon size={15} />
          </div>
          <input
            type="text"
            value={value}
            onChange={handleUrlChange}
            placeholder={placeholder}
            className="w-full bg-surface border border-border-subtle rounded-md pl-9 pr-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-brand"
          />
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />

        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="bg-canvas hover:bg-accent text-ink border border-border-subtle px-3.5 py-2 rounded-md font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50"
        >
          {uploading ? (
            <>
              <Loader2 size={14} className="animate-spin text-brand" />
              <span>আপলোড হচ্ছে...</span>
            </>
          ) : (
            <>
              <Upload size={14} className="text-brand" />
              <span>ডিভাইস থেকে আপলোড</span>
            </>
          )}
        </button>
      </div>
      <p className="text-[11px] text-muted">
        গুগল ড্রাইভ শেয়ার লিংক দিলে স্বয়ংক্রিয়ভাবে ডাইরেক্ট ইমেজ লিংকে রূপান্তর হবে।
      </p>
    </div>
  );
}
