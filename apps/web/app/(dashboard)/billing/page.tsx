import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export default async function BillingPage() {
  const session = await getServerSession();
  
  if (!session) {
    redirect('/login');
  }
  
  // Fetch user with subscription data
  const user = await prisma.user.findUnique({
    where: {
      id: session.user.id,
    },
    select: {
      id: true,
      email: true,
      stripeCustomerId: true,
      stripeSubscriptionId: true,
      stripePriceId: true,
      stripeCurrentPeriodEnd: true,
    },
  });
  
  // Check if user has an active subscription
  const hasActiveSubscription = user?.stripeSubscriptionId && user?.stripeCurrentPeriodEnd
    ? new Date(user.stripeCurrentPeriodEnd) > new Date()
    : false;
  
  // Define pricing plans
  const plans = [
    {
      name: 'Free',
      price: '$0',
      interval: 'forever',
      features: [
        'Up to 10 scheduled posts',
        'Email reminders',
        'Basic calendar view',
        'Single user account',
      ],
      limitations: [
        'No direct publishing',
        'Limited media storage (100MB)',
      ],
      stripePriceId: null,
      isCurrent: !hasActiveSubscription,
    },
    {
      name: 'Pro',
      price: '$9.99',
      interval: 'month',
      features: [
        'Unlimited scheduled posts',
        'Email, Discord & Telegram reminders',
        'Advanced calendar view',
        'Direct publishing to Instagram & TikTok',
        'Analytics dashboard',
        '1GB media storage',
      ],
      stripePriceId: process.env.STRIPE_PRICE_ID_PRO,
      isCurrent: hasActiveSubscription && user?.stripePriceId === process.env.STRIPE_PRICE_ID_PRO,
    },
    {
      name: 'Business',
      price: '$29.99',
      interval: 'month',
      features: [
        'Everything in Pro',
        'Team collaboration (up to 5 users)',
        'Content approval workflows',
        'Advanced analytics',
        'Priority support',
        '10GB media storage',
      ],
      stripePriceId: process.env.STRIPE_PRICE_ID_BUSINESS,
      isCurrent: hasActiveSubscription && user?.stripePriceId === process.env.STRIPE_PRICE_ID_BUSINESS,
    },
  ];
  
  return (
    <div className="container mx-auto">
      <h1 className="text-2xl font-bold mb-6">Subscription Plans</h1>
      
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {plans.map((plan) => (
          <div 
            key={plan.name} 
            className={`bg-white rounded-lg shadow-sm border p-6 ${
              plan.isCurrent ? 'border-blue-500 ring-2 ring-blue-500 ring-opacity-50' : ''
            }`}
          >
            {plan.isCurrent && (
              <div className="bg-blue-500 text-white text-xs font-semibold px-3 py-1 rounded-full inline-block mb-4">
                Current Plan
              </div>
            )}
            
            <h2 className="text-xl font-bold">{plan.name}</h2>
            <div className="mt-2 mb-4">
              <span className="text-3xl font-bold">{plan.price}</span>
              <span className="text-gray-500">/{plan.interval}</span>
            </div>
            
            <ul className="space-y-2 mb-6">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start">
                  <svg className="w-5 h-5 text-green-500 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>{feature}</span>
                </li>
              ))}
              
              {plan.limitations?.map((limitation) => (
                <li key={limitation} className="flex items-start text-gray-500">
                  <svg className="w-5 h-5 text-gray-400 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  <span>{limitation}</span>
                </li>
              ))}
            </ul>
            
            {plan.isCurrent ? (
              <form action="/api/billing/portal" method="POST">
                <button 
                  type="submit"
                  className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 py-2 px-4 rounded-md"
                >
                  Manage Subscription
                </button>
              </form>
            ) : (
              <form action="/api/billing/checkout" method="POST">
                <input type="hidden" name="priceId" value={plan.stripePriceId || ''} />
                <button 
                  type="submit"
                  disabled={!plan.stripePriceId}
                  className={`w-full py-2 px-4 rounded-md ${
                    plan.stripePriceId 
                      ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {plan.stripePriceId ? 'Subscribe' : 'Not Available'}
                </button>
              </form>
            )}
          </div>
        ))}
      </div>
      
      {hasActiveSubscription && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-bold mb-4">Subscription Details</h2>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-500">Status:</span>
              <span className="font-medium">Active</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Next billing date:</span>
              <span className="font-medium">
                {user?.stripeCurrentPeriodEnd
                  ? new Date(user.stripeCurrentPeriodEnd).toLocaleDateString()
                  : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Customer ID:</span>
              <span className="font-medium">{user?.stripeCustomerId || 'N/A'}</span>
            </div>
            <div className="mt-4">
              <form action="/api/billing/portal" method="POST">
                <button 
                  type="submit"
                  className="bg-gray-100 hover:bg-gray-200 text-gray-800 py-2 px-4 rounded-md"
                >
                  Manage Billing
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
      
      <div className="mt-8 bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h2 className="text-lg font-medium mb-2">Need help?</h2>
        <p className="text-gray-600 mb-4">
          If you have any questions about billing or your subscription, please contact our support team.
        </p>
        <Link 
          href="mailto:support@zopio.app" 
          className="text-blue-600 hover:text-blue-800"
        >
          support@zopio.app
        </Link>
      </div>
    </div>
  );
}
