import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseSection } from "@/components/prose-page";

export const metadata: Metadata = { title: "FAQ — Uphaar" };

const questions = [
  {
    title: "What is a claim?",
    body: "A claim reserves a gift so nobody else buys it. It is not an order. Uphaar does not sell the product, take the payment for it, or talk to the shop. You buy it yourself, on the shop, from the link.",
  },
  {
    title: "Who sees that I claimed it?",
    body: "The person the list is for sees Taken, not your name. The person who made the list for them sees your name, so they can run the day. On a list you made for yourself, you do not see who claimed. A secret swap or a kitty hides the name from everyone.",
  },
  {
    title: "Do my friends need an account?",
    body: "They can open a list from the link. Claiming a gift, chipping in, and keeping a page of their own need an account. The account is free.",
  },
  {
    title: "Who shows up on People?",
    body: "People you already share a list with. Someone else appears only if they turn on “Show my page to people I don’t share a list with.” A link to their page still works if you have it, and you can still find them by name when you make a list.",
  },
  {
    title: "Who sees my birthday?",
    body: "Uphaar stores the month and the day, never the year. It shows on your page. Uphaar does not send birthday reminders.",
  },
  {
    title: "Why did the photo not come through?",
    body: "Uphaar asks the shop page for its preview. When the shop sends one, the name, photo, and price fill in, and Uphaar keeps its own copy of the photo. Blinkit, Zepto, Swiggy Instamart, BigBasket, Flipkart, and Amazon usually refuse that request. The name still comes from the link. Add a photo if you have one. The link still opens the product.",
  },
  {
    title: "How old do I have to be?",
    body: "16 or older. Uphaar does not ask for a birth year.",
  },
  {
    title: "What is the fund?",
    body: "A chip-in toward one goal. It stays unpaid until Razorpay confirms it. On a named pot, the person receiving sees who paid. On an anonymous pot, they do not.",
  },
];

export default function FaqPage() {
  return (
    <ProsePage
      kicker="FAQ"
      title="The short answers"
      lede="How a list, a claim, and a page work. The rules in full are on the privacy note and the terms."
    >
      {questions.map((question) => (
        <ProseSection key={question.title} title={question.title}>
          <p>{question.body}</p>
        </ProseSection>
      ))}
      <p>
        <Link href="/privacy" className="underline underline-offset-4">Privacy</Link>
        {" · "}
        <Link href="/terms" className="underline underline-offset-4">Terms</Link>
      </p>
    </ProsePage>
  );
}
