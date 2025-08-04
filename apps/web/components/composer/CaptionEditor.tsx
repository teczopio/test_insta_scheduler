import { useState, useEffect } from 'react';

interface CaptionEditorProps {
  value: string;
  onChange: (value: string) => void;
  platform: 'INSTAGRAM' | 'TIKTOK';
}

export default function CaptionEditor({ value, onChange, platform }: CaptionEditorProps) {
  const [charCount, setCharCount] = useState(0);
  
  // Character limits by platform
  const limits = {
    INSTAGRAM: 2200,
    TIKTOK: 2200,
  };
  
  // Update character count when value changes
  useEffect(() => {
    setCharCount(value.length);
  }, [value]);
  
  // Handle hashtag suggestions
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [cursorPosition, setCursorPosition] = useState(0);
  
  // Common hashtags by platform
  const hashtagsByPlatform = {
    INSTAGRAM: ['instagood', 'photooftheday', 'fashion', 'beautiful', 'happy', 'cute', 'tbt', 'like4like', 'followme', 'picoftheday'],
    TIKTOK: ['fyp', 'foryoupage', 'viral', 'trending', 'tiktok', 'comedy', 'dance', 'duet', 'challenge', 'funny'],
  };
  
  // Handle textarea input
  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    
    // Check for hashtag input
    const curPos = e.target.selectionStart || 0;
    setCursorPosition(curPos);
    
    const textBeforeCursor = newValue.slice(0, curPos);
    const hashtagMatch = textBeforeCursor.match(/#(\w*)$/);
    
    if (hashtagMatch && hashtagMatch[1]) {
      const searchTerm = hashtagMatch[1].toLowerCase();
      const matchedTags = hashtagsByPlatform[platform]
        .filter(tag => tag.toLowerCase().startsWith(searchTerm))
        .slice(0, 5);
      
      setSuggestions(matchedTags);
      setShowSuggestions(matchedTags.length > 0);
    } else {
      setShowSuggestions(false);
    }
  };
  
  // Handle hashtag selection
  const selectHashtag = (tag: string) => {
    const textBeforeCursor = value.slice(0, cursorPosition);
    const hashtagMatch = textBeforeCursor.match(/#(\w*)$/);
    
    if (hashtagMatch) {
      const startPos = cursorPosition - hashtagMatch[1].length;
      const newValue = value.slice(0, startPos) + tag + value.slice(cursorPosition);
      onChange(newValue);
      
      // Reset suggestions
      setShowSuggestions(false);
    }
  };
  
  return (
    <div className="w-full relative">
      <textarea
        value={value}
        onChange={handleInput}
        className="w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[150px]"
        placeholder={`Write your ${platform.toLowerCase()} caption here...`}
        maxLength={limits[platform]}
      />
      
      {/* Character count */}
      <div className="text-right text-sm text-gray-500 mt-1">
        {charCount} / {limits[platform]} characters
      </div>
      
      {/* Hashtag suggestions */}
      {showSuggestions && (
        <div className="absolute bg-white border rounded-md shadow-lg p-2 z-10">
          {suggestions.map(tag => (
            <button
              key={tag}
              onClick={() => selectHashtag(tag)}
              className="block w-full text-left px-2 py-1 hover:bg-gray-100 rounded"
            >
              #{tag}
            </button>
          ))}
        </div>
      )}
      
      {/* Hashtag suggestions */}
      <div className="mt-4">
        <p className="text-sm font-medium text-gray-700 mb-2">Popular Hashtags:</p>
        <div className="flex flex-wrap gap-2">
          {hashtagsByPlatform[platform].slice(0, 8).map(tag => (
            <button
              key={tag}
              onClick={() => onChange(value + ` #${tag}`)}
              className="bg-gray-100 hover:bg-gray-200 rounded-full px-3 py-1 text-sm"
            >
              #{tag}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
