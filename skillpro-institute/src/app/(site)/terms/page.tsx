import { getSettings } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;
export const metadata = pageMetadata({ title: "Terms of use", description: "Terms for using the Skill Pro Institute of Technology website.", path: "/terms" });

export default async function Terms() {
  const s = await getSettings();
  return (
    <div className="wrap py-12 sm:py-16">
      <h1>Terms of use</h1>
      <div className="prose-sp mt-8">
        <p>By using this website you agree to these terms. {s.instituteName} may update them from time to time.</p>
        <h3>Course information and fees</h3>
        <p>We try to keep course details and fees accurate. Online course fees may be promotional and can change, so the fee confirmed by the institute when you enrol is the one that applies. Course availability, batch dates and delivery mode may change.</p>
        <h3>Enquiries</h3>
        <p>Sending an enquiry does not reserve a seat or create an enrolment. An enrolment is complete only when confirmed by the institute.</p>
        <h3>Content</h3>
        <p>Text, course outlines and images on this website belong to the institute or its licensors. Please do not copy them without permission.</p>
        <h3>Contact</h3>
        <p>Questions about these terms: {s.email ? <a href={`mailto:${s.email}`}>{s.email}</a> : "please contact the institute"}.</p>
      </div>
    </div>
  );
}
