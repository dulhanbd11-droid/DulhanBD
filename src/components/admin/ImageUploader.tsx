import React, { useState, useRef } from 'react';
import { Upload, Link as LinkIcon, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { formatImageUrl } from '../../utils/formatImage';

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
  className = ''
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

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('অনুগ্রহ করে একটি ছবি ফাইল সিলেক্ট করুন।');
      return;
    }

    setUploading(true);

    try {
      // Read file and compress using canvas
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;

            // Resize if too large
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
            
            // Output WebP or JPEG
            const resizedDataUrl = canvas.toDataURL('image/webp', 0.85);
            resolve(resizedDataUrl);
          };
          img.onerror = reject;
          img.src = event.target?.result as string;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      // Attempt server upload first, fallback to compressed data URL
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: dataUrl, name: file.name })
        });
        
        if (res.ok) {
          const json = await res.json();
          if (json.url) {
            onChange(json.url);
            setUploading(false);
            return;
          }
        }
      } catch (err) {
        console.warn('Server upload failed, using optimized Data URL fallback:', err);
      }

      // Fallback
      onChange(dataUrl);

    } catch (err) {
      console.error('File processing error:', err);
      alert('ছবি প্রসেসিং এ সমস্যা হয়েছে।');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {label && <label className="block text-sm font-bold text-gray-700">{label}</label>}

      {/* Preview Box */}
      {value ? (
        <div className="relative group w-full max-w-xs h-40 bg-gray-100 rounded-2xl overflow-hidden border border-gray-200 shadow-sm flex items-center justify-center mb-2">
          <img
            src={formatImageUrl(value)}
            alt="Preview"
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bg-white/90 text-gray-900 px-3 py-1.5 rounded-lg text-xs font-bold shadow hover:bg-white flex items-center gap-1"
            >
              <Upload size={14} /> পরিবর্তন
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="bg-red-500 text-white p-1.5 rounded-lg shadow hover:bg-red-600"
              title="মুছে ফেলুন"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      ) : null}

      {/* Input Options: URL + File Button */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
            <LinkIcon size={16} />
          </div>
          <input
            type="text"
            value={value}
            onChange={handleUrlChange}
            placeholder={placeholder}
            className="w-full bg-white border border-gray-300 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 focus:border-brand transition-all"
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
          className="bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50"
        >
          {uploading ? (
            <>
              <Loader2 size={16} className="animate-spin text-brand" />
              <span>আপলোড হচ্ছে...</span>
            </>
          ) : (
            <>
              <Upload size={16} className="text-brand" />
              <span>ডিভাইস থেকে আপলোড</span>
            </>
          )}
        </button>
      </div>
      <p className="text-[11px] text-gray-500">
        💡 আপনি সরাসরি গুগল ড্রাইভ লিঙ্ক/ছবি ইউআরএল দিতে পারেন অথবা আপনার ফোন/কম্পিউটার থেকে ছবি আপলোড করতে পারেন।
      </p>
    </div>
  );
}
