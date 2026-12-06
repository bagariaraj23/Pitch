import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseSection } from "@/components/prose-page";

export const metadata: Metadata = { title: "Privacy — Uphaar" };

export default function PrivacyPage() {
  return (
    <ProsePage
      kicker="Privacy"
      title="What Uphaar keeps, and who can see it"
      lede="6 December 2026. Uphaar is a shared list for a gift. It is not a shop."
    >
      <ProseSection title="Your account">
        <p>An account holds your name, email, a password that is stored as a hash, and a handle that becomes your page address. You need to be 16 or older. Uphaar does not ask for a birth year.</p>
        <p>Signing in with Google gives Uphaar the email Google has verified and the name on that account. Uphaar checks Google’s signed token. It does not see the Google password, and it does not keep a Google access token. A new Google account chooses a page name and a password before the rest of Uphaar opens. An email that already has a password is not taken over by Google until you sign in and link it yourself. Google can be removed later, once a password is set.</p>
      </ProseSection>
      <ProseSection title="Your page">
        <p>You can add a photo, a short note, likes, things to skip, sizes, a city, and what a good gift looks like. Products you put on the shelf stay on that page. They are not a list until someone makes one.</p>
        <p>The page at your handle opens for anyone who has the link. People, the signed-in directory, shows you to people you already share a list with. It shows you to everyone else only if you turn that on. Turning it off does not hide the direct link, and it does not hide you from someone linking a list to your name.</p>
      </ProseSection>
      <ProseSection title="Birthday">
        <p>If you set a birthday, Uphaar stores the month and the day. It does not store the year, and it does not send a reminder. The date shows on your page, next to the rest of what you chose to write.</p>
      </ProseSection>
      <ProseSection title="A list">
        <p>Anyone with the list link can read it. The person the list is for sees that a gift is taken, not who claimed it. The person who made the list for them sees the name, so they can run the day. On a list you made for yourself, you do not see who claimed. A secret swap or a kitty hides the name from everyone.</p>
        <p>A claim is a reservation. It tells the list that this gift is spoken for. Uphaar does not buy the product, charge you for it, or share your account with the shop. The purchase happens on the shop, when you choose to make it.</p>
      </ProseSection>
      <ProseSection title="The pot">
        <p>A chip-in stays unpaid until Razorpay confirms the payment. Uphaar does not store a card number. On a named pot, the person receiving sees who paid and how much. On an anonymous pot, they do not, and neither does the person who made the list.</p>
      </ProseSection>
      <ProseSection title="Photos">
        <p>A profile photo and a product photo that Uphaar keeps are copies on Uphaar. Location data is stripped before they are stored. When a shop sends no picture, the product keeps the link and waits for a photo you add.</p>
      </ProseSection>
      <ProseSection title="What Uphaar does not do">
        <p>Uphaar does not sell your page, your list, or your email. Search when you link a person returns a name and a handle, not an email. There is no public catalog of products for strangers to browse.</p>
        <p>
          The rules for using the product are in the <Link href="/terms" className="underline underline-offset-4">terms</Link>.
          Common questions are in the <Link href="/faq" className="underline underline-offset-4">FAQ</Link>.
        </p>
      </ProseSection>
    </ProsePage>
  );
}
