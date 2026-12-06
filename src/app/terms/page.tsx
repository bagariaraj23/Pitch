import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseSection } from "@/components/prose-page";

export const metadata: Metadata = { title: "Terms — Uphaar" };

export default function TermsPage() {
  return (
    <ProsePage
      kicker="Terms"
      title="The rules for using Uphaar"
      lede="6 December 2026. Creating an account means you agree to these rules."
    >
      <ProseSection title="What Uphaar is">
        <p>Uphaar lets you share what you want, and lets someone reserve a gift so it is not bought twice. Uphaar is not a shop, not a courier, and not a party to the purchase.</p>
      </ProseSection>
      <ProseSection title="Age">
        <p>You have to be 16 or older. Uphaar does not collect a birth year. The confirmation at signup is the check.</p>
      </ProseSection>
      <ProseSection title="Your page and your lists">
        <p>You are responsible for what you put on a page or a list: the words, the photo, and the links. A list link is enough for someone to read that list. Your handle is enough for someone to open your page. People you share a list with can see your page from People. Everyone else sees it there only if you opt in.</p>
      </ProseSection>
      <ProseSection title="A claim">
        <p>Claiming a gift reserves it on the list. It does not place an order, move money to a shop, or promise that the item is in stock. You buy it on the shop, at the shop’s price, on the shop’s terms. If the shop blocks a preview, you can still type the name, add a photo, and keep the link.</p>
      </ProseSection>
      <ProseSection title="A chip-in">
        <p>Money toward a fund is a contribution, not a product purchase. It counts only after Razorpay confirms it. Uphaar does not store your card.</p>
      </ProseSection>
      <ProseSection title="Closing a list">
        <p>The person who made the list can close it. A closed list stays readable and stops taking new claims and new chip-ins.</p>
      </ProseSection>
      <ProseSection title="These rules">
        <p>
          How data is shown is described in the <Link href="/privacy" className="underline underline-offset-4">privacy note</Link>.
          Short answers are in the <Link href="/faq" className="underline underline-offset-4">FAQ</Link>.
          These rules can change. The date at the top is the version you are reading. Continuing to use Uphaar after a change means you accept the new version.
        </p>
      </ProseSection>
    </ProsePage>
  );
}
