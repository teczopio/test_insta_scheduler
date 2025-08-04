import Link from 'next/link';
import { getServerSession } from '@/lib/auth';

export default async function Home() {
  const session = await getServerSession();
  
  return (
    <main className="flex min-h-screen flex-col items-center justify-between p-6 md:p-24">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm flex">
        <p className="fixed left-0 top-0 flex w-full justify-center border-b border-gray-300 bg-gradient-to-b from-zinc-200 pb-6 pt-8 backdrop-blur-2xl dark:border-neutral-800 dark:bg-zinc-800/30 dark:from-inherit">
          Zopio Social Scheduler
        </p>
        <div className="fixed bottom-0 left-0 flex h-48 w-full items-end justify-center bg-gradient-to-t from-white via-white dark:from-black dark:via-black">
          <a
            className="pointer-events-none flex place-items-center gap-2 p-8 lg:pointer-events-auto lg:p-0"
            href="https://github.com/yourusername/zopio-social-scheduler"
            target="_blank"
            rel="noopener noreferrer"
          >
            By Your Company
          </a>
        </div>
      </div>

      <div className="relative flex place-items-center flex-col text-center">
        <h1 className="text-5xl font-bold mb-6">Zopio Social Scheduler</h1>
        <p className="text-xl mb-8">
          Plan, schedule, and manage your Instagram & TikTok content in one place
        </p>
        
        {session ? (
          <Link
            href="/dashboard/calendar"
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
          >
            Go to Dashboard
          </Link>
        ) : (
          <div className="flex gap-4">
            <Link
              href="/login"
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="bg-white hover:bg-gray-100 text-blue-600 font-bold py-3 px-6 rounded-lg border border-blue-600 transition-colors"
            >
              Register
            </Link>
          </div>
        )}
      </div>

      <div className="mb-32 grid text-center lg:max-w-5xl lg:w-full lg:mb-0 lg:grid-cols-3 lg:text-left">
        <div className="group rounded-lg border border-transparent px-5 py-4">
          <h2 className="mb-3 text-2xl font-semibold">
            Plan Content
          </h2>
          <p className="m-0 max-w-[30ch] text-sm opacity-50">
            Create and organize your social media content calendar.
          </p>
        </div>

        <div className="group rounded-lg border border-transparent px-5 py-4">
          <h2 className="mb-3 text-2xl font-semibold">
            Schedule Posts
          </h2>
          <p className="m-0 max-w-[30ch] text-sm opacity-50">
            Set up automatic reminders for your Instagram and TikTok posts.
          </p>
        </div>

        <div className="group rounded-lg border border-transparent px-5 py-4">
          <h2 className="mb-3 text-2xl font-semibold">
            Get Reminders
          </h2>
          <p className="m-0 max-w-[30ch] text-sm opacity-50">
            Receive email, Discord, or Telegram notifications when it's time to post.
          </p>
        </div>
      </div>
    </main>
  );
}
