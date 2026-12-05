export const LEGAL_UPDATED = "24 November 2026";
export type LegalDoc = { title: string; intro: string; sections: [string, string][] };

export const LEGAL: Record<string, LegalDoc> = {
  privacy: {
    title: "Privacy Policy",
    intro: "LaunchProof (operated by Joydip Dey, team NexaForge) is a pre-launch product validation and early-access marketplace. This policy explains what we collect, why, and your choices.",
    sections: [
      ["Information we collect", "Account details (name, email, role, company name for founders); content you post (listings, photos, ratings, comments, reports); order details (delivery address, phone number, quantity, amount); payment status and reference numbers returned by our payment partner; and basic technical data (IP address, browser type) used for security and rate limiting. LaunchProof does not process payments, so we never see or store any card, UPI or bank details."],
      ["How we use it", "To create and secure your account, show listings, process pre-bookings, let founders fulfil orders, review reports, prevent fraud, send service notifications and improve the platform."],
      ["Who sees what", "Founders see the name, phone number and delivery address of buyers who pre-book their products, only to fulfil the order. Other users see your name (and company for founders) next to ratings, comments and listings. Admins can view orders and reports to run the platform and resolve disputes."],
      ["Service providers", "We use Supabase (database, authentication, file storage), Groq (AI used to safety-check listings and to answer chat questions) and our hosting provider. Listing text, and the questions you type into the AI assistant, are sent to the AI provider to produce a result. These providers process data on our behalf under their own terms. We do not sell personal data."],
      ["Retention", "We keep data while your account is active and for as long as needed for orders, disputes, accounting and legal duties. You can ask us to correct or delete your data; some records (for example paid orders) may need to be kept."],
      ["Your rights", "You may request access, correction or deletion of your personal data, or withdraw consent, by contacting us. We will respond within a reasonable time as required by applicable Indian law, including the Digital Personal Data Protection Act, 2023."],
      ["Security", "Access rules are enforced in the database, secrets are kept on the server, connections are encrypted and administrator actions are logged. No system is perfectly secure, so please use a strong, unique password."],
      ["Children", "LaunchProof is not intended for people under 18."],
      ["Changes", "We may update this policy and will post the new date at the top of this page."],
      ["Contact", "Joydip Dey, LaunchProof. Use the contact email shown on the website or in your order confirmation."],
    ],
  },
  cookies: {
    title: "Cookie Policy",
    intro: "Cookies are small files stored on your device. LaunchProof uses only the cookies it needs to work. We do not use advertising or third-party tracking cookies.",
    sections: [
      ["Essential cookies", "Supabase authentication cookies (names beginning with \"sb-\") keep you signed in securely. These are required for the dashboard, orders and payments."],
      ["Preference cookies", "lp_lang remembers your chosen language (English, Bengali or Hindi) for one year. lp_cookie_ok remembers that you have seen this notice."],
      ["Administrator cookie", "lp_admin is an HttpOnly, signed cookie used only after a correct admin key is entered, and expires after two hours."],
      ["Managing cookies", "You can delete cookies in your browser settings. Blocking essential cookies will stop login and checkout from working."],
    ],
  },
  terms: {
    title: "Terms & Conditions",
    intro: "By using LaunchProof you agree to these terms. If you do not agree, please do not use the website.",
    sections: [
      ["Using LaunchProof", "You must give accurate information, be 18 or older, and keep your login private. You are responsible for all activity under your account."],
      ["Founders", "Founders are solely responsible for their products, including legal licences (for example FSSAI for food), safe ingredients, accurate descriptions, packaging, delivery and refunds. Founders must not list drugs or narcotics, tobacco or smoking products, alcohol, weapons or ammunition, adult content, counterfeit or stolen goods, or any illegal, unsafe or deceptive item. Every listing is checked by AI and may be removed by the admin at any time."],
      ["Buyers and reviewers", "A pre-booking is a commitment to buy an early-stage product. Ratings, comments and reports must be honest. False reports may lead to termination of your account."],
      ["Delivery and delivery charges", "Founders set their location, free-delivery distance, maximum distance and delivery charge. The distance used for pricing is calculated from locations shared by the buyer and seller or entered by the buyer, and is approximate."],
      ["Payments", "LaunchProof does not take or process any payment. A pre-booking is a request to buy an early-stage product. The buyer and the founder agree how the price (shown in Indian rupees) is paid, normally directly to the founder when the order is delivered. LaunchProof is not a party to that payment and is not responsible for it."],
      ["Cancellations and disputes", "A buyer may cancel a pre-booking until the founder starts packing. A founder may decline an order they cannot fulfil. Any refund of money paid directly to a founder is the founder's responsibility. Reports and disputes are reviewed by the admin."],
      ["Reports, warnings and termination", "After delivery, buyers can confirm receipt or report a wrong, damaged or unsafe product. The admin reviews reports and may warn users, remove listings, or terminate founders who sell wrong or harmful products and buyers who file fake reports."],
      ["AI features", "AI results (safety checks, business advice, site guide) can be wrong. Business advice is general information and not legal, tax or financial advice."],
      ["Liability", "LaunchProof provides the marketplace and tools only. To the extent allowed by law, we are not liable for product quality, delivery, or losses between users."],
      ["Intellectual property", "The LaunchProof name, design and code are owned by Joydip Dey. Copyright © 2026 Joydip Dey. All rights reserved. You keep ownership of content you post and allow us to display it on the platform."],
      ["Governing law", "These terms are governed by the laws of India."],
      ["Note", "This document is a starting template and not legal advice. Have a qualified lawyer review it before commercial launch."],
    ],
  },
};
