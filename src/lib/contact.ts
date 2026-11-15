export const CONTACT = {
  email: "debbechwear@gmail.com",
  whatsapp: "52538504",
  phoneSecondary: "53172010",
} as const;

export const whatsappLink = () => `https://wa.me/216${CONTACT.whatsapp}`;
export const telLink = (n: string) => `tel:+216${n}`;
