import { getSettings } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;
export const metadata = pageMetadata({ title: "Privacy policy", description: "How Skill Pro Institute of Technology collects, uses and protects the details you share through this website.", path: "/privacy-policy" });

export default async function Privacy() {
  const s = await getSettings();
  const contact = s.retentionContact || s.email;
  return (
    <div className="wrap py-12 sm:py-16">
      <h1>Privacy policy</h1>
      <div className="prose-sp mt-8">
        <p>This policy explains what {s.instituteName} does with the information you give us through this website.</p>
        <h3>What we collect</h3>
        <p>When you send an enquiry we collect your name, phone number, preferred contact method and course of interest, plus your email address and message if you choose to provide them, and a record that you agreed to this policy. We do not ask for payment details on this website.</p>
        <h3>How we use it</h3>
        <p>We use these details only to respond to your enquiry about our courses. We do not sell your information. We do not use it for advertising profiling.</p>
        <h3>Who can see it</h3>
        <p>Enquiries are stored in a secured database and are visible only to authorised institute staff. Our hosting and database providers process the data on our behalf.</p>
        <h3>How long we keep it</h3>
        <p>We keep enquiry details only for as long as needed to respond to you and to follow up on your admission interest, and then delete or anonymise them.</p>
        <h3>Your choices</h3>
        <p>You can ask us to show, correct or delete the details you submitted at any time by writing to {contact ? <a href={`mailto:${contact}`}>{contact}</a> : "the institute"}.</p>
        <h3>Cookies and analytics</h3>
        <p>This website does not use advertising cookies. If we later add analytics, it will be privacy-conscious and this policy will be updated first.</p>
      </div>
    </div>
  );
}
