import { useState } from 'react';
import Link from 'next/link';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths,
  parseISO
} from 'date-fns';

interface Post {
  id: string;
  platform: 'INSTAGRAM' | 'TIKTOK';
  caption: string;
  scheduledAt: string | null;
  status: string;
}

interface CalendarProps {
  posts: Post[];
  initialDate?: Date;
}

export default function Calendar({ posts, initialDate = new Date() }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(initialDate);
  
  // Get current month's date range
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  // Navigation functions
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const today = () => setCurrentMonth(new Date());
  
  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="font-semibold text-xl">
          {format(currentMonth, 'MMMM yyyy')}
        </h2>
        <div className="flex space-x-2">
          <button 
            onClick={today}
            className="px-3 py-1 text-sm border rounded-md hover:bg-gray-50"
          >
            Today
          </button>
          <button 
            onClick={prevMonth}
            className="p-2 rounded-full hover:bg-gray-100"
            aria-label="Previous month"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button 
            onClick={nextMonth}
            className="p-2 rounded-full hover:bg-gray-100"
            aria-label="Next month"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-7 gap-px bg-gray-200">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="bg-gray-50 p-2 text-center text-sm font-medium text-gray-500">
            {day}
          </div>
        ))}
      </div>
      
      <div className="grid grid-cols-7 gap-px bg-gray-200">
        {days.map((day, dayIdx) => {
          // Get posts for this day
          const dayPosts = posts.filter(post => 
            post.scheduledAt && isSameDay(parseISO(post.scheduledAt), day)
          );
          
          return (
            <div
              key={day.toString()}
              className={`min-h-[120px] bg-white p-2 ${
                isSameMonth(day, currentMonth) ? 'text-gray-900' : 'text-gray-400'
              } ${isSameDay(day, new Date()) ? 'bg-blue-50' : ''}`}
            >
              <time dateTime={format(day, 'yyyy-MM-dd')} className="font-semibold">
                {format(day, 'd')}
              </time>
              
              <div className="mt-2 space-y-1 max-h-[80px] overflow-y-auto">
                {dayPosts.map(post => (
                  <Link
                    key={post.id}
                    href={`/dashboard/composer?postId=${post.id}`}
                    className={`block text-xs p-1 rounded truncate ${
                      post.platform === 'INSTAGRAM' ? 'bg-pink-100 text-pink-800' : 'bg-black text-white'
                    } ${post.status === 'PUBLISHED' ? 'opacity-60' : ''}`}
                  >
                    {post.platform === 'INSTAGRAM' ? 'IG' : 'TT'} • {post.scheduledAt ? format(parseISO(post.scheduledAt), 'h:mm a') : 'Draft'}
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="p-3 border-t">
        <div className="flex items-center space-x-4 text-sm">
          <div className="flex items-center">
            <span className="w-3 h-3 bg-pink-100 rounded-full mr-1"></span>
            <span>Instagram</span>
          </div>
          <div className="flex items-center">
            <span className="w-3 h-3 bg-black rounded-full mr-1"></span>
            <span>TikTok</span>
          </div>
          <div className="flex items-center">
            <span className="w-3 h-3 border border-gray-300 rounded-full mr-1"></span>
            <span>Draft</span>
          </div>
          <div className="flex items-center">
            <span className="w-3 h-3 bg-green-100 rounded-full mr-1"></span>
            <span>Published</span>
          </div>
        </div>
      </div>
    </div>
  );
}
