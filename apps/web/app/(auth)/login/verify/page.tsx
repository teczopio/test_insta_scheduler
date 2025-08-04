'use client';

import Link from 'next/link';

export default function VerifyPage() {
  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-gray-50">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h1 className="text-center text-3xl font-extrabold text-gray-900">Zopio</h1>
        <h2 className="mt-6 text-center text-2xl font-bold text-gray-900">
          Check your email
        </h2>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <div className="text-center">
            <svg
              className="mx-auto h-12 w-12 text-green-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
            <p className="mt-4 text-lg text-gray-700">
              We've sent a magic link to your email address.
            </p>
            <p className="mt-2 text-sm text-gray-500">
              Click the link in the email to sign in to your account.
            </p>
            <p className="mt-6 text-sm text-gray-500">
              Didn't receive an email?{' '}
              <Link href="/login" className="font-medium text-blue-600 hover:text-blue-500">
                Try again
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
