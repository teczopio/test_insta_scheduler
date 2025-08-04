export default function TermsOfServicePage() {
  return (
    <div className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Terms of Service</h1>
          <p className="mt-2 text-lg text-gray-600">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          
          <div className="mt-10 space-y-8 text-base leading-7 text-gray-700">
            <section>
              <h2 className="text-xl font-semibold text-gray-900">1. Agreement to Terms</h2>
              <p className="mt-3">
                By accessing or using Zopio Social Scheduler ("the Service"), you agree to be bound by these Terms of Service ("Terms"). 
                If you disagree with any part of the terms, you may not access the Service.
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-gray-900">2. Description of Service</h2>
              <p className="mt-3">
                Zopio Social Scheduler is a content planning and scheduling application for Instagram and TikTok. 
                The Service allows users to plan, create, schedule, and manage social media content for these platforms.
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-gray-900">3. User Accounts</h2>
              <p className="mt-3">
                To use certain features of the Service, you must register for an account. You must provide accurate and complete information and keep your account information updated. 
                You are responsible for safeguarding the password that you use to access the Service and for any activities or actions under your password.
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-gray-900">4. Subscription and Payments</h2>
              <p className="mt-3">
                Some aspects of the Service may be provided for a fee. You will be required to select a payment plan and provide accurate payment information. 
                By submitting such information, you grant us the right to provide the information to third-party payment processors to facilitate the payment.
              </p>
              <p className="mt-3">
                Subscription fees are billed in advance on a recurring basis, depending on the type of subscription plan you select. 
                You may cancel your subscription at any time, but no refunds will be provided for any unused portion of the term.
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-gray-900">5. User Content</h2>
              <p className="mt-3">
                Our Service allows you to post, link, store, share and otherwise make available certain information, text, graphics, videos, or other material ("Content"). 
                You are responsible for the Content that you post on or through the Service, including its legality, reliability, and appropriateness.
              </p>
              <p className="mt-3">
                By posting Content on or through the Service, you represent and warrant that: (i) the Content is yours (you own it) and/or you have the right to use it and the right to grant us the rights and license as provided in these Terms, and (ii) that the posting of your Content on or through the Service does not violate the privacy rights, publicity rights, copyrights, contract rights or any other rights of any person or entity.
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-gray-900">6. Intellectual Property</h2>
              <p className="mt-3">
                The Service and its original content (excluding Content provided by users), features, and functionality are and will remain the exclusive property of Zopio and its licensors. 
                The Service is protected by copyright, trademark, and other laws of both the United States and foreign countries. 
                Our trademarks and trade dress may not be used in connection with any product or service without the prior written consent of Zopio.
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-gray-900">7. Termination</h2>
              <p className="mt-3">
                We may terminate or suspend your account and bar access to the Service immediately, without prior notice or liability, under our sole discretion, for any reason whatsoever and without limitation, including but not limited to a breach of the Terms.
              </p>
              <p className="mt-3">
                If you wish to terminate your account, you may simply discontinue using the Service, or notify us that you wish to delete your account.
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-gray-900">8. Limitation of Liability</h2>
              <p className="mt-3">
                In no event shall Zopio, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from (i) your access to or use of or inability to access or use the Service; (ii) any conduct or content of any third party on the Service; (iii) any content obtained from the Service; and (iv) unauthorized access, use or alteration of your transmissions or content, whether based on warranty, contract, tort (including negligence) or any other legal theory, whether or not we have been informed of the possibility of such damage.
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-gray-900">9. Disclaimer</h2>
              <p className="mt-3">
                Your use of the Service is at your sole risk. The Service is provided on an "AS IS" and "AS AVAILABLE" basis. The Service is provided without warranties of any kind, whether express or implied, including, but not limited to, implied warranties of merchantability, fitness for a particular purpose, non-infringement or course of performance.
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-gray-900">10. Governing Law</h2>
              <p className="mt-3">
                These Terms shall be governed and construed in accordance with the laws of the United States, without regard to its conflict of law provisions.
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-gray-900">11. Changes to Terms</h2>
              <p className="mt-3">
                We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material we will provide at least 30 days' notice prior to any new terms taking effect. What constitutes a material change will be determined at our sole discretion.
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-gray-900">12. Contact Us</h2>
              <p className="mt-3">
                If you have any questions about these Terms, please contact us at:
              </p>
              <p className="mt-2">
                <strong>Email:</strong> legal@zopio.app
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
