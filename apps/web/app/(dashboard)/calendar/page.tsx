import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { redirect } from 'next/navigation';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, parseISO } from 'date-fns';
import Link from 'next/link';

export default async function CalendarPage() {
  const session = await getServerSession();
  
  if (!session) {
    redirect('/login');
  }
  
  // Get current month's date range
  const today = new Date();
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  // Fetch user's posts for the current month
  const posts = await prisma.post.findMany({
    where: {
      userId: session.user.id,
      scheduledAt: {
        gte: monthStart,
        lte: monthEnd,
      },
    },
    orderBy: {
      scheduledAt: 'asc',
    },
  });
  
  return (
    <div className="container mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Content Calendar</h1>
        <Link
          href="/dashboard/composer"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
        >
          Create New Post
        </Link>
      </div>
      
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="font-semibold text-xl">
            {format(today, 'MMMM yyyy')}
          </h2>
          <div className="flex space-x-2">
            <button className="p-2 rounded-full hover:bg-gray-100">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button className="p-2 rounded-full hover:bg-gray-100">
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
              post.scheduledAt && isSameDay(parseISO(post.scheduledAt.toISOString()), day)
            );
            
            return (
              <div
                key={day.toString()}
                className={`min-h-[120px] bg-white p-2 ${
                  isSameMonth(day, today) ? 'text-gray-900' : 'text-gray-400'
                } ${isSameDay(day, today) ? 'bg-blue-50' : ''}`}
              >
                <time dateTime={format(day, 'yyyy-MM-dd')} className="font-semibold">
                  {format(day, 'd')}
                </time>
                
                <div className="mt-2 space-y-1">
                  {dayPosts.map(post => (
                    <Link
                      key={post.id}
                      href={`/dashboard/composer?postId=${post.id}`}
                      className={`block text-xs p-1 rounded truncate ${
                        post.platform === 'INSTAGRAM' ? 'bg-pink-100 text-pink-800' : 'bg-black text-white'
                      }`}
                    >
                      {post.platform === 'INSTAGRAM' ? 'IG' : 'TT'} • {post.scheduledAt ? format(parseISO(post.scheduledAt.toISOString()), 'h:mm a') : 'Draft'}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">Upcoming Posts</h2>
        <div className="space-y-4">
          {posts.length > 0 ? (
            posts.map(post => (
              <div key={post.id} className="bg-white p-4 rounded-lg shadow flex items-center">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  post.platform === 'INSTAGRAM' ? 'bg-pink-100 text-pink-800' : 'bg-black text-white'
                }`}>
                  {post.platform === 'INSTAGRAM' ? 'IG' : 'TT'}
                </div>
                <div className="ml-4 flex-1">
                  <p className="font-medium">{post.caption.substring(0, 50)}...</p>
                  <p className="text-sm text-gray-500">
                    {post.scheduledAt ? format(parseISO(post.scheduledAt.toISOString()), 'MMM d, yyyy • h:mm a') : 'Draft'}
                  </p>
                </div>
                <Link
                  href={`/dashboard/composer?postId=${post.id}`}
                  className="text-blue-600 hover:text-blue-800"
                >
                  Edit
                </Link>
              </div>
            ))
          ) : (
            <p className="text-gray-500">No upcoming posts scheduled.</p>
          )}
        </div>
      </div>
    </div>
  );
}
