/** Site-wide settings. Change the name here and it updates everywhere. */
export const site = {
  name: "RadBoard",
  tagline: "Radiography board exam CBT practice",
  description:
    "Practise past radiography board exam questions in a real computer-based test: timed papers, a question navigator, flag-for-review, instant scoring and an explanation for every answer.",
  /** Score (percent) shown as the target on results. A practice target, not an official pass mark. */
  targetScore: 50,
  /** One-off payment that unlocks the CBT in this browser. Amount is in naira, as Bachs expects. */
  price: { amount: "2000.00", currency: "NGN", label: "₦2,000" },
} as const;
