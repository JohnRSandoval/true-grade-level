import { OutclassContact } from "@/components/outclass/marketing/OutclassContact";
import { AnalyticsPreferences } from "@/components/OutclassAnalytics";
import { outclassMetadata } from "@/lib/outclass/marketing";
import "../marketing-legal.css";

export const metadata = outclassMetadata({
  title: "Privacy Policy",
  description: "How Outclass handles account information, learning activity, AI feedback, and your privacy choices.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <main className="oc-marketing-legal">
      <h1>Privacy Policy</h1>
      <p>How Outclass handles information during early access.</p>
      <section>
        <h2>Your account and progress</h2>
        <p>Outclass uses your email to sign you in. Your profile can include a display name, school stage, and learning preferences. We save diagnostic answers, results, and lesson activity such as completed stages and grades. If you report an item, we save the report and any notes you include. We use this information to save progress, suggest what to practice next, and review reported items.</p>
        <p>Vercel hosts Outclass. Supabase handles authentication and stores account and learning records.</p>
        <p>When you save a learning path, we keep your chosen skill, weekly time budget and start date with your account.</p>
      </section>
      <section>
        <h2>AI prompts and feedback</h2>
        <p>When AI features are enabled, Outclass can send skill context to our AI provider to generate questions or bridge lessons. It can also send independent learners’ written submissions with the prompt and rubric for feedback. Outclass scores Studio submissions from guardian-managed learners locally. Keep names, contact details, and other private information out of lesson responses. Outclass does not sell student data.</p>
        <p>When you choose to send a question to Ask Otto on the web or in the iOS app, Outclass shares your recent chat, current activity and learning strengths with our AI provider to generate a reply. The conversation is kept in the open sheet and clears when you close it.</p>
        <p>On the web, independent learners in high school and above can also dictate a question or listen to an AI-generated voice. When you choose to transcribe, we send the recording to our AI provider. Review and edit the text before sending your question. Listening sends the selected reply to generate audio. Outclass does not save the recordings or audio to your account.</p>
        <p>You can attach up to five photos to a chat message. Only photos you confirm and send with that message go to the AI provider. Follow-ups use recent conversation text, which can include details from earlier photos. Saving a study plan from chat stores the selected goal and pace in your learning path.</p>
        <p>You can choose photos before creating an account. When you select Build my lesson, we keep an encrypted draft in this browser with a separate key that expires after one hour. Opening the draft in the study tool or discarding it clears it from temporary storage. A new batch replaces the previous one.</p>
        <p>Independent learners in high school and above can choose to share up to five cropped photos of their homework, a returned test or their own work. Remove names, faces and other identifying details. After you confirm, our AI provider processes the selected photos, optional note and skill title to give feedback or build lessons by subject. Outclass does not save these images, lessons or reviews to your account. The provider may retain content for safety monitoring. Photo study is unavailable on managed profiles.</p>
      </section>
      <section>
        <h2>Cookies and email preferences</h2>
        <p>Outclass uses cookies to keep you signed in. It can keep referral or campaign details in your browsing session and save them at signup. We use email for account messages such as confirmation, password recovery, and guardian approval. For questions about email preferences, use the contact below.</p>
        <h2 id="analytics">Optional analytics</h2>
        <p>Adults can allow Google Analytics cookies to help us understand visits, referrals and how people use features such as checks, lessons and chat. Google receives a browser identifier, device information, page categories and actions. We exclude answers, grades, private links, photos, chat content, account identifiers and managed learner activity. We disable advertising features. You can change your choice on this browser here.</p>
        <AnalyticsPreferences />
      </section>
      <section>
        <h2>Learners under 13</h2>
        <p>When guardian enrollment is available, a parent or guardian must approve access before an under-13 learner can use protected learning features. The guardian’s email is used for account sign-in and approval. Managed profiles use the learner’s first name or nickname, school stage, and age range, and store their learning progress and any item reports they submit. Parents and guardians can contact Outclass to review or request removal of their child’s information or withdraw approval.</p>
      </section>
      <section>
        <h2>Sharing your map</h2>
        <p>Public map publishing is limited to eligible independent learner profiles. If you create a public map link, anyone with the link can see the snapshot of your subject estimates and progress along with your current Showcase Badges. Your account email stays out of the public map. You can turn the link off in Map or Profile.</p>
      </section>
      <section>
        <h2>Privacy and deletion requests</h2>
        <p>On the web and iOS, you can permanently delete your account from Profile or your guardian account screen. Deletion also removes the learning records and managed learner profiles associated with that account.</p>
        <p>Contact Outclass about reviewing, correcting, or deleting your account information. Parents and guardians should use the email associated with their guardian account. Keep passwords and assessment answers out of the request.</p>
        <p><OutclassContact /></p>
      </section>
    </main>
  );
}
